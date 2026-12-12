import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const outputDir = join(process.cwd(), '..', '..', 'docs', 'qa', 'ui-redesign');

interface Viewport {
  name: string;
  width: number;
  height: number;
  scale: number;
}

const viewports: Viewport[] = [
  { name: 'mobile', width: 390, height: 844, scale: 2 },
  { name: 'mobile-landscape', width: 844, height: 390, scale: 2 },
  { name: 'tablet', width: 768, height: 1024, scale: 2 },
  { name: 'tablet-landscape', width: 1024, height: 768, scale: 2 },
];

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

  expect(overflow).toBeLessThanOrEqual(1);
}

test.beforeAll(() => {
  mkdirSync(outputDir, { recursive: true });
});

for (const viewport of viewports) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: viewport.scale });

    test('captura bienvenida y activación', async ({ page }) => {
      const pageErrors: string[] = [];
      page.on('pageerror', (error) => pageErrors.push(error.message));
      await page.emulateMedia({ reducedMotion: 'reduce' });

      await page.goto('/welcome');
      await expect(page).toHaveURL(/\/welcome$/);
      await expect(page.getByRole('heading', { name: 'Sirenis Radio' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'COMENZAR' })).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await page.screenshot({ path: join(outputDir, `welcome-${viewport.name}.png`), fullPage: true });

      await page.getByRole('button', { name: 'COMENZAR' }).click();
      await expect(page).toHaveURL(/\/activation$/);
      await expect(page.locator('app-welcome')).toBeHidden();
      await expect(page.locator('#activation-code')).toBeVisible();
      await expect(page.getByRole('button', { name: 'ACTIVAR DISPOSITIVO' })).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await page.screenshot({ path: join(outputDir, `activation-${viewport.name}.png`), fullPage: true });

      expect(pageErrors).toEqual([]);
    });
  });
}
