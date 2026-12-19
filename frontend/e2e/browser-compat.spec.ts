import { expect, test } from '@playwright/test';
import { loginAs, mockBackend } from './helpers/auth';

test('login and authenticated shell stay usable across browser engines', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  expect(await page.evaluate(() => (
    document.documentElement.scrollWidth - document.documentElement.clientWidth
  ))).toBeLessThanOrEqual(2);

  await loginAs(page, 'ROLE_ADMIN');
  await page.goto('/modules/notificaciones');
  await expect(page.getByRole('heading', { name: 'Notificaciones' })).toBeVisible();
  expect(await page.evaluate(() => Math.max(
    document.documentElement.scrollWidth - document.documentElement.clientWidth,
    document.body.scrollWidth - document.documentElement.clientWidth,
  ))).toBeLessThanOrEqual(2);
});

test('POS remains operable across browser engines', async ({ page }) => {
  await mockBackend(page);
  await loginAs(page, 'ROLE_ADMIN');
  await page.goto('/ventas/pos');
  await expect(page.locator('#pos-inicio')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Finalizar compra' })).toBeVisible();
  expect(await page.evaluate(() => Math.max(
    document.documentElement.scrollWidth - document.documentElement.clientWidth,
    document.body.scrollWidth - document.documentElement.clientWidth,
  ))).toBeLessThanOrEqual(2);
});

test('special display modes do not expose sensitive dashboard values or routes', async ({ page }) => {
  await mockBackend(page);
  await page.route('https://policalumtest.onrender.com/api/v1/sesiones/continuidad/**', async (route) => {
    if (route.request().url().endsWith('/emitir')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'a'.repeat(43), expiraEnSegundos: 60 }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        token: 'redeemed-access',
        refreshToken: 'redeemed-refresh',
        usuarioId: 'e2e-admin',
        nombre: 'Admin E2E',
        email: 'admin@local.test',
        rol: 'ROLE_ADMIN',
        totpConfigurado: false,
        sedeId: 'sede-e2e',
        sedeNombre: 'Sede E2E',
      }),
    });
  });
  await loginAs(page, 'ROLE_ADMIN');
  await page.addInitScript(() => localStorage.setItem('policalum_experience_mode', 'tv'));
  await page.goto('/inicio');

  await expect(page.locator('html')).toHaveAttribute('data-experience', 'tv');
  for (const sensitive of await page.locator('.tv-sensitive, .monto-sensitive').all()) {
    expect(await sensitive.evaluate((element) => ({
      display: getComputedStyle(element).display,
      attribute: document.documentElement.dataset['experience'],
      classes: element.className,
    }))).toMatchObject({ display: 'none', attribute: 'tv' });
    await expect(sensitive).toBeHidden();
  }

  await page.goto('/modules/finanzas');
  await expect(page).toHaveURL(/\/inicio$/);
  const reset = page.getByRole('button', { name: 'Volver al modo estándar' });
  await expect(reset).toBeVisible();

  await page.getByRole('button', { name: 'Continuar en teléfono' }).click();
  await expect(page.getByRole('img', { name: 'QR de continuidad temporal' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();

  await page.goto(`/continuidad#${'a'.repeat(43)}`);
  await expect(page).toHaveURL(/\/elegir-sede$/);
  expect(await page.evaluate(() => localStorage.getItem('auth_token'))).toBe('redeemed-access');
  expect(await page.evaluate(() => location.hash)).toBe('');
});
