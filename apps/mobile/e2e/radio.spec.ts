import type { Browser, BrowserContext, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import type { ChannelSummary } from '../src/app/core/models/device-session.model';

test.describe.configure({ mode: 'serial' });
test.setTimeout(180_000);

const CHANNEL: ChannelSummary = {
  id: 'canal-e2e',
  name: 'Recepción',
  code: 'dept-recepcion',
  description: 'Canal del departamento de Recepción',
};

const E2EE_KEY = 'clave-e2ee-radio-e2e-sirenis';
const MOBILE_VIEWPORT = { width: 390, height: 844 };
const TABLET_VIEWPORT = { width: 820, height: 1180 };

const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization,content-type,x-dev-key',
  'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS',
};

interface LiveKitConfig {
  apiKey: string;
  apiSecret: string;
  url: string;
}

interface ActorOptions {
  name: string;
  identity: string;
  viewport?: { width: number; height: number };
}

interface Actor {
  context: BrowserContext;
  page: Page;
  errors: string[];
  leaseRequests: string[];
  setFailing: (value: boolean) => void;
}

interface LeaseState {
  holder: string | null;
}

function loadLiveKitConfig(): LiveKitConfig | null {
  const values: Record<string, string> = {};

  try {
    const raw = readFileSync(resolve(process.cwd(), '..', 'api', '.env'), 'utf8');

    for (const line of raw.split(/\r?\n/)) {
      const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line);

      if (match) {
        values[match[1]] = match[2].replace(/^["']|["']$/g, '').trim();
      }
    }
  } catch {
    return null;
  }

  const apiKey = values['LIVEKIT_API_KEY'] ?? '';
  const apiSecret = values['LIVEKIT_API_SECRET'] ?? '';
  const url = values['LIVEKIT_URL'] ?? 'ws://127.0.0.1:7880';

  if (apiKey === '' || apiSecret === '') {
    return null;
  }

  return { apiKey, apiSecret, url };
}

const liveKitConfig = loadLiveKitConfig();

function signLiveKitToken(config: LiveKitConfig, identity: string, name: string): string {
  const now = Math.floor(Date.now() / 1000);
  const encode = (value: unknown): string => Buffer.from(JSON.stringify(value)).toString('base64url');

  const header = encode({ alg: 'HS256', typ: 'JWT' });
  const payload = encode({
    iss: config.apiKey,
    sub: identity,
    name,
    nbf: now - 5,
    iat: now,
    exp: now + 300,
    video: {
      roomJoin: true,
      room: CHANNEL.id,
      canPublish: true,
      canSubscribe: true,
      canPublishData: false,
      canPublishSources: ['microphone'],
    },
  });
  const signature = createHmac('sha256', config.apiSecret).update(`${header}.${payload}`).digest('base64url');

  return `${header}.${payload}.${signature}`;
}

function jsonResponse(body: unknown, status = 200) {
  return {
    status,
    headers: { ...CORS_HEADERS, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  };
}

async function openRadio(
  browser: Browser,
  options: ActorOptions,
  leaseState: LeaseState,
  tokenShouldFail = false,
): Promise<Actor> {
  const context = await browser.newContext({
    viewport: options.viewport ?? MOBILE_VIEWPORT,
    permissions: ['microphone'],
  });
  const page = await context.newPage();
  const errors: string[] = [];
  const leaseRequests: string[] = [];
  let failing = tokenShouldFail;

  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));

  const user = {
    id: `user-${options.identity}`,
    name: options.name,
    employee_code: 'EMP-00001',
    role: 'employee',
    is_active: true,
    department: { id: 'dept-1', name: 'Recepción', code: 'RECEPCION' },
  };
  const device = {
    id: `device-${options.identity}`,
    platform: 'android',
    name: 'Sirenis Radio Android',
    is_active: true,
    last_seen_at: null,
    revoked_at: null,
  };

  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;

    if (request.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: CORS_HEADERS });

      return;
    }

    if (path === '/api/v1/device-activation') {
      await route.fulfill(
        jsonResponse({
          message: 'Dispositivo activado correctamente.',
          token: `token-${options.identity}`,
          token_type: 'Bearer',
          user,
          device,
          channels: [CHANNEL],
        }),
      );

      return;
    }

    if (path === '/api/v1/me') {
      await route.fulfill(jsonResponse({ data: { user, device, channels: [CHANNEL] } }));

      return;
    }

    if (path === `/api/v1/channels/${CHANNEL.id}/livekit-token`) {
      if (failing) {
        await route.fulfill(jsonResponse({ message: 'Servidor de voz no disponible.' }, 503));

        return;
      }

      await route.fulfill(
        jsonResponse({
          token: liveKitConfig ? signLiveKitToken(liveKitConfig, options.identity, options.name) : '',
          url: liveKitConfig?.url ?? 'ws://127.0.0.1:7880',
          channel: CHANNEL,
          identity: options.identity,
          e2ee_key: E2EE_KEY,
          expires_in: 300,
        }),
      );

      return;
    }

    if (path === `/api/v1/channels/${CHANNEL.id}/transmission`) {
      const holderName = options.name;

      if (request.method() === 'POST') {
        leaseRequests.push('POST');

        if (leaseState.holder !== null && leaseState.holder !== holderName) {
          await route.fulfill(
            jsonResponse(
              {
                message: `${leaseState.holder} está hablando en este canal.`,
                holder: { name: leaseState.holder, expires_at: null },
              },
              409,
            ),
          );

          return;
        }

        leaseState.holder = holderName;
        await route.fulfill(
          jsonResponse({
            message: 'Turno de transmisión concedido.',
            lease: { holder: holderName, expires_at: new Date(Date.now() + 20_000).toISOString() },
          }),
        );

        return;
      }

      if (request.method() === 'DELETE') {
        leaseRequests.push('DELETE');

        if (leaseState.holder === holderName) {
          leaseState.holder = null;
        }

        await route.fulfill(jsonResponse({ message: 'Turno de transmisión liberado.' }));

        return;
      }
    }

    await route.fulfill(jsonResponse({ message: 'No disponible en la prueba.' }, 404));
  });

  await page.goto('/activation');
  await page.locator('#activation-code').fill('ABCD-EFGH-JKMN');
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/radio$/, { timeout: 20_000 });

  return {
    context,
    page,
    errors,
    leaseRequests,
    setFailing: (value: boolean) => {
      failing = value;
    },
  };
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

/**
 * Espera a que el audio remoto sea audible. La pista ya está suscrita mientras
 * el micrófono remoto está silenciado, por lo que el primer instante tras el
 * PTT puede seguir en silencio hasta que LiveKit propaga el "unmute".
 */
async function waitForAudibleRemote(page: Page, timeoutMs = 12_000): Promise<number> {
  const startedAt = Date.now();
  let peak = 0;

  while (Date.now() - startedAt < timeoutMs) {
    peak = await measureRemoteAudioPeak(page, 700);

    if (peak > 0.01) {
      return peak;
    }
  }

  return peak;
}

/** Espera a que el audio remoto vuelva a silencio tras liberar el PTT. */
async function waitForSilentRemote(page: Page, timeoutMs = 12_000): Promise<number> {
  const startedAt = Date.now();
  let peak = 1;

  while (Date.now() - startedAt < timeoutMs) {
    peak = await measureRemoteAudioPeak(page, 500);

    if (peak < 0.01) {
      return peak;
    }
  }

  return peak;
}

async function holdPtt(page: Page): Promise<void> {
  const button = page.locator('#ptt-button');
  const box = await button.boundingBox();

  if (!box) {
    throw new Error('El botón PTT no tiene caja visible.');
  }

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(page.locator('#transmission-status')).toContainText('TRANSMITIENDO', { timeout: 10_000 });
}

async function releasePtt(page: Page): Promise<void> {
  await page.mouse.up();
  await expect(page.locator('#transmission-status')).toContainText('MANTENER PARA HABLAR');
}

test('PTT real: presionar transmite audio cifrado y soltar lo corta', async ({ browser }) => {
  test.skip(!liveKitConfig, 'Se requieren LIVEKIT_API_KEY/API_SECRET locales y livekit-server activo.');

  const leaseState: LeaseState = { holder: null };
  const ana = await openRadio(browser, { name: 'Ana Torres', identity: 'user-ana.device-1' }, leaseState);
  const luis = await openRadio(browser, { name: 'Luis Pérez', identity: 'user-luis.device-2' }, leaseState);

  await expect(ana.page.locator('#radio-connection')).toContainText('En línea', { timeout: 20_000 });
  await expect(luis.page.locator('#radio-connection')).toContainText('En línea', { timeout: 20_000 });
  await expect(ana.page.locator('.radio-person')).toHaveCount(2, { timeout: 20_000 });
  await expect(luis.page.locator('.radio-person')).toHaveCount(2, { timeout: 20_000 });
  await expect(luis.page.locator('.radio-person').filter({ hasText: 'Ana Torres' })).toHaveCount(1);
  await expect(ana.page.locator('.secure-chip')).toHaveClass(/is-on/);

  await holdPtt(ana.page);
  await waitForRemoteAudio(luis.page);
  const speakingPeak = await waitForAudibleRemote(luis.page);
  expect(speakingPeak).toBeGreaterThan(0.01);
  await expect(luis.page.locator('#radio-speaking')).toContainText('Ana Torres está hablando');

  await releasePtt(ana.page);
  expect(ana.leaseRequests).toContain('DELETE');
  const idlePeak = await waitForSilentRemote(luis.page);
  expect(idlePeak).toBeLessThan(0.01);

  // Un gesto perdido (pointercancel) también corta la transmisión.
  await holdPtt(ana.page);
  const releasesBeforeCancel = ana.leaseRequests.filter((entry) => entry === 'DELETE').length;

  await ana.page.locator('#ptt-button').dispatchEvent('pointercancel');
  await expect(ana.page.locator('#transmission-status')).toContainText('MANTENER PARA HABLAR');
  await expect
    .poll(() => ana.leaseRequests.filter((entry) => entry === 'DELETE').length)
    .toBeGreaterThan(releasesBeforeCancel);
  await ana.page.mouse.up();

  expect(ana.errors).toEqual([]);
  expect(luis.errors).toEqual([]);

  await ana.context.close();
  await luis.context.close();
});

test('turno ocupado: avisa quién habla y no activa el micrófono', async ({ browser }) => {
  test.skip(!liveKitConfig, 'Se requieren LIVEKIT_API_KEY/API_SECRET locales y livekit-server activo.');

  const leaseState: LeaseState = { holder: 'Luis Pérez' };
  const ana = await openRadio(browser, { name: 'Ana Torres', identity: 'user-ana.device-1' }, leaseState);

  await expect(ana.page.locator('#radio-connection')).toContainText('En línea', { timeout: 20_000 });

  await ana.page.locator('#ptt-button').dispatchEvent('pointerdown', { pointerType: 'touch', pointerId: 1 });
  await expect(ana.page.locator('#radio-speaking')).toContainText('Luis Pérez está hablando', {
    timeout: 10_000,
  });
  await expect(ana.page.locator('#transmission-status')).toContainText('MANTENER PARA HABLAR');

  await ana.page.locator('#ptt-button').dispatchEvent('pointerup', { pointerType: 'touch', pointerId: 1 });

  await ana.context.close();
});

test('estado de conexión: error visible, PTT bloqueado y reintento exitoso', async ({ browser }) => {
  test.skip(!liveKitConfig, 'Se requieren LIVEKIT_API_KEY/API_SECRET locales y livekit-server activo.');

  const leaseState: LeaseState = { holder: null };
  const actor = await openRadio(browser, { name: 'Ana Torres', identity: 'user-ana.device-1' }, leaseState, true);

  await expect(actor.page.locator('#radio-connection')).toContainText('Sin conexión', {
    timeout: 20_000,
  });
  await expect(actor.page.locator('#ptt-button')).toBeDisabled();
  await expect(actor.page.locator('.stage-status')).toContainText('Servidor de voz no disponible.');

  actor.setFailing(false);
  await actor.page.locator('.retry-action').click();
  await expect(actor.page.locator('#radio-connection')).toContainText('En línea', { timeout: 20_000 });
  await expect(actor.page.locator('#ptt-button')).toBeEnabled();

  await actor.context.close();
});

test('diseño móvil y tablet: sin desbordes y con todos los controles visibles', async ({ browser }) => {
  test.skip(!liveKitConfig, 'Se requieren LIVEKIT_API_KEY/API_SECRET locales y livekit-server activo.');

  for (const viewport of [MOBILE_VIEWPORT, TABLET_VIEWPORT]) {
    const leaseState: LeaseState = { holder: null };
    const actor = await openRadio(browser, { name: 'Ana Torres', identity: 'user-ana.device-1', viewport }, leaseState);

    await expect(actor.page.locator('#radio-connection')).toContainText('En línea', { timeout: 20_000 });

    const metrics = await actor.page.evaluate(() => {
      const button = document.querySelector('#ptt-button')?.getBoundingClientRect();

      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        ptt: button ? { top: button.top, left: button.left, right: button.right, bottom: button.bottom } : null,
      };
    });

    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth + 1);

    const ptt = metrics.ptt;

    if (ptt === null) {
      throw new Error('El botón PTT no tiene caja visible.');
    }

    expect(ptt.left).toBeGreaterThanOrEqual(0);
    expect(ptt.right).toBeLessThanOrEqual(metrics.innerWidth + 1);
    expect(ptt.top).toBeGreaterThanOrEqual(0);
    expect(ptt.bottom).toBeLessThanOrEqual(viewport.height + 1);

    await expect(actor.page.locator('.identity-name')).toContainText('Ana Torres');
    await expect(actor.page.locator('.channel-name')).toContainText('Recepción');
    await expect(actor.page.locator('#ptt-button')).toBeEnabled();
    await expect(actor.page.locator('.radio-foot')).toBeVisible();

    await actor.context.close();
  }
});
