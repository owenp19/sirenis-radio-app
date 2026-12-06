import type { Browser, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

test.describe.configure({ mode: 'serial' });
test.setTimeout(120_000);

const ROOM = `sala-e2e-${Date.now()}`;
const E2EE_KEY = 'clave-e2ee-sirenis-radio-validacion-2026';

function statusBadge(page: Page, label: string) {
  return page.locator('.status-row').filter({ hasText: label }).locator('.badge');
}

async function connectParticipant(browser: Browser, identity: string, room: string, e2eeKey = '') {
  const context = await browser.newContext({ permissions: ['microphone'] });
  const page = await context.newPage();
  const consoleErrors: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${err.message}`));

  await page.goto('/dev/livekit-poc');
  await page.locator('#identity-input').fill(identity);
  await page.locator('#room-input').fill(room);
  if (e2eeKey) {
    await page.locator('#e2ee-key-input').fill(e2eeKey);
  }
  await page.locator('button.btn-primary').click();
  await expect(statusBadge(page, 'Estado:')).toHaveText('Conectado', { timeout: 20_000 });

  return { context, page, consoleErrors };
}

async function waitForRemoteAudio(page: Page): Promise<void> {
  await page.waitForFunction(
    () => {
      const audios = Array.from(document.querySelectorAll('audio')) as HTMLAudioElement[];
      return audios.some((audio) => {
        const stream = audio.srcObject;
        return stream instanceof MediaStream && stream.getAudioTracks().length > 0;
      });
    },
    null,
    { timeout: 20_000 },
  );
}

/** Devuelve el pico RMS (0..1) del audio remoto reproducido en la página. */
async function measureRemoteAudioPeak(page: Page, durationMs: number): Promise<number> {
  return page.evaluate(async (ms) => {
    const audios = Array.from(document.querySelectorAll('audio')) as HTMLAudioElement[];
    const audio = audios.find((element) => {
      const stream = element.srcObject;
      return stream instanceof MediaStream && stream.getAudioTracks().length > 0;
    });

    if (!audio) {
      return -1;
    }

    const context = new AudioContext();
    await context.resume();
    const source = context.createMediaStreamSource(audio.srcObject as MediaStream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);

    const buffer = new Float32Array(analyser.fftSize);
    let peak = 0;
    const startedAt = performance.now();

    while (performance.now() - startedAt < ms) {
      analyser.getFloatTimeDomainData(buffer);
      let sum = 0;
      for (const value of buffer) {
        sum += value * value;
      }
      peak = Math.max(peak, Math.sqrt(sum / buffer.length));
      await new Promise((resolve) => setTimeout(resolve, 40));
    }

    await context.close();
    return peak;
  }, durationMs);
}

async function pressPtt(page: Page): Promise<void> {
  const button = page.locator('#ptt-button');
  const box = await button.boundingBox();
  if (!box) {
    throw new Error('El botón PTT no tiene caja visible.');
  }
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(statusBadge(page, 'Micrófono:')).toHaveText('Activo');
}

async function releasePtt(page: Page): Promise<void> {
  await page.mouse.up();
  await expect(statusBadge(page, 'Micrófono:')).toHaveText('Inactivo');
}

test('dos participantes publican y reciben audio real con PTT', async ({ browser }) => {
  const a = await connectParticipant(browser, 'e2e-device-a', ROOM);
  const b = await connectParticipant(browser, 'e2e-device-b', ROOM);

  await expect(a.page.locator('.participant-item')).toHaveCount(1, { timeout: 20_000 });
  await expect(b.page.locator('.participant-item')).toHaveCount(1, { timeout: 20_000 });

  await pressPtt(a.page);
  await waitForRemoteAudio(b.page);
  const speakingPeak = await measureRemoteAudioPeak(b.page, 1_500);
  expect(speakingPeak).toBeGreaterThan(0.01);

  await releasePtt(a.page);
  await a.page.waitForTimeout(800);
  const idlePeak = await measureRemoteAudioPeak(b.page, 1_000);
  expect(idlePeak).toBeLessThan(0.01);

  // Desconexión y reconexión manual
  await a.page.locator('.toolbar-btn').click();
  await expect(statusBadge(a.page, 'Estado:')).toHaveText('Desconectado');
  await expect(b.page.locator('.participant-item')).toHaveCount(0, { timeout: 20_000 });

  await a.page.locator('button.btn-primary').click();
  await expect(statusBadge(a.page, 'Estado:')).toHaveText('Conectado', { timeout: 20_000 });
  await expect(b.page.locator('.participant-item')).toHaveCount(1, { timeout: 20_000 });

  // PTT cancela la transmisión si el gesto se pierde (pointercancel)
  await pressPtt(a.page);
  await a.page.locator('#ptt-button').dispatchEvent('pointercancel');
  await expect(statusBadge(a.page, 'Micrófono:')).toHaveText('Inactivo');
  await a.page.mouse.up();

  expect(a.consoleErrors).toEqual([]);
  expect(b.consoleErrors).toEqual([]);

  await a.context.close();
  await b.context.close();
});

test('E2EE con la misma clave cifra y descifra el audio entre participantes', async ({ browser }) => {
  const a = await connectParticipant(browser, 'e2ee-device-a', `${ROOM}-e2ee`, E2EE_KEY);
  const b = await connectParticipant(browser, 'e2ee-device-b', `${ROOM}-e2ee`, E2EE_KEY);

  await expect(statusBadge(a.page, 'E2EE:')).toHaveText('Activo');
  await expect(statusBadge(b.page, 'E2EE:')).toHaveText('Activo');
  await expect(b.page.locator('.participant-item')).toHaveCount(1, { timeout: 20_000 });

  await pressPtt(a.page);
  await waitForRemoteAudio(b.page);
  const decryptedPeak = await measureRemoteAudioPeak(b.page, 2_000);
  expect(decryptedPeak).toBeGreaterThan(0.01);
  await releasePtt(a.page);

  expect(a.consoleErrors.filter((entry) => /cifrado|encrypt|decrypt/i.test(entry))).toEqual([]);
  expect(b.consoleErrors.filter((entry) => /cifrado|encrypt|decrypt/i.test(entry))).toEqual([]);

  await a.context.close();
  await b.context.close();
});

test('E2EE con claves distintas impide descifrar el audio remoto', async ({ browser }) => {
  const a = await connectParticipant(browser, 'wrongkey-device-a', `${ROOM}-wrongkey`, E2EE_KEY);
  const b = await connectParticipant(browser, 'wrongkey-device-b', `${ROOM}-wrongkey`, `${E2EE_KEY}-distinta`);

  await expect(statusBadge(a.page, 'E2EE:')).toHaveText('Activo');
  await expect(statusBadge(b.page, 'E2EE:')).toHaveText('Activo');

  await pressPtt(a.page);
  await waitForRemoteAudio(b.page);
  const blockedPeak = await measureRemoteAudioPeak(b.page, 2_000);
  expect(blockedPeak).toBeLessThan(0.01);
  await releasePtt(a.page);

  expect(b.consoleErrors.some((entry) => /cifrado|decrypt|encrypt/i.test(entry))).toBe(true);

  await a.context.close();
  await b.context.close();
});
