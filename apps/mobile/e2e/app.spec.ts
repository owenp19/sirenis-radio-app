import { expect, test } from '@playwright/test';

test('la bienvenida conduce a la activación del dispositivo', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('/');

  await expect(page).toHaveURL(/\/welcome$/);
  await expect(page.getByRole('heading', { name: 'Sirenis Radio' })).toBeVisible();
  await expect(page.getByText('Comunicación que nos conecta')).toBeVisible();
  await expect(page.getByRole('button', { name: 'COMENZAR' })).toBeVisible();

  await page.getByRole('button', { name: 'COMENZAR' }).click();

  await expect(page).toHaveURL(/\/activation$/);
  await expect(page.getByRole('heading', { name: 'Activar mi radio' })).toBeVisible();
  await expect(page.locator('#activation-code')).toBeVisible();
  await expect(page.getByRole('button', { name: 'ACTIVAR DISPOSITIVO' })).toBeVisible();

  expect(pageErrors).toEqual([]);
});
