import { expect, test } from '@playwright/test';
import { loginAs, mockBackend } from './helpers/auth';

test.beforeEach(async ({ page }) => {
  await mockBackend(page);
});

test('multifuncional can reach operational modules', async ({ page }) => {
  await loginAs(page, 'ROLE_MULTIFUNCIONAL');
  await page.goto('/modules/notificaciones');

  await expect(page.getByRole('heading', { name: 'Notificaciones' })).toBeVisible({ timeout: 15_000 });
  if (page.viewportSize()!.width <= 1024) {
    await expect(page.getByRole('button', { name: 'Abrir menú principal' })).toBeVisible();
  } else {
    await expect(page.locator('.app-sidebar')).toBeVisible();
  }
  const pos = page.locator('.app-sidebar a[href="/ventas/pos"]');
  if (page.viewportSize()!.width <= 1024) {
    await page.getByRole('button', { name: 'Abrir menú principal' }).click();
  }
  await expect(pos).toBeVisible();
});

test('multifuncional is denied an admin-only route', async ({ page }) => {
  await loginAs(page, 'ROLE_MULTIFUNCIONAL');
  await page.goto('/modules/finanzas');

  await expect(page.getByRole('heading', { name: 'No puedes entrar a esta sección' })).toBeVisible();
  await expect(page).toHaveURL(/\/error\/permisos/);
});

test('admin can reach an admin-only route', async ({ page }) => {
  await loginAs(page, 'ROLE_ADMIN');
  await page.goto('/modules/finanzas');

  await expect(page).toHaveURL(/\/modules\/finanzas/);
  await expect(page.locator('.app-content')).toBeVisible();
});

test('multifuncional con permiso de ventas alcanza Facturación SUNAT', async ({ page }) => {
  await loginAs(page, 'ROLE_MULTIFUNCIONAL');
  await page.goto('/modules/facturacion-electronica');
  await expect(page.getByRole('heading', { level: 1, name: 'Facturación electrónica SUNAT' }))
    .toBeVisible({ timeout: 15_000 });
  await expect(page).toHaveURL(/\/modules\/facturacion-electronica$/);
});
