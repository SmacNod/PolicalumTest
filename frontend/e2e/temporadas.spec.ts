import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { loginAs, mockBackend } from './helpers/auth';

test('muestra la vista previa del acceso sin sesión y con el servicio caído', async ({ page }) => {
  await mockBackend(page);
  await page.route('**/api/v1/public/temporadas?erp=true', route => route.fulfill({ status: 503 }));
  await page.goto('/login?vista-temporada=navidad');
  const previa = page.getByLabel('Vista previa de Navidad');
  await expect(previa).toBeVisible({ timeout: 20000 });
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await previa.getByRole('link', { name: 'Salir de la vista previa' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(previa).toHaveCount(0);
});

test('Temporadas guarda un borrador antes de publicar desde el ERP', async ({ page }) => {
  const calendario = JSON.parse(readFileSync(join(__dirname, 'helpers/temporadas-fixture.json'), 'utf8'));
  calendario.tramos = [{ evento: calendario.eventos[0], inicio: '2027-12-01', fin: '2027-12-26' }];
  await mockBackend(page);
  await loginAs(page, 'ROLE_ADMIN');
  await page.route('**/api/v1/cms/temporadas?*', route => route.fulfill({ json: calendario }));
  await page.route('**/api/v1/cms/temporadas/borradores', route => {
    calendario.eventos = route.request().postDataJSON();
    calendario.borrador = 2;
    return route.fulfill({ json: { version: 2 } });
  });
  await page.route('**/api/v1/cms/temporadas/publicaciones/2', route => {
    calendario.borrador = 0;
    calendario.publicacion = 3;
    return route.fulfill({ json: { version: 3 } });
  });
  await page.goto('/modules/gestor-web/temporadas');
  await expect(page.getByRole('heading', { name: 'Temporadas', exact: true })).toBeVisible({ timeout: 20000 });
  await page.getByLabel('Anuncio', { exact: true }).fill('Navidad en Policalum');
  await page.getByLabel('Dispositivo').selectOption('PWA');
  await expect(page.getByLabel('Vista previa')).toContainText('Navidad en Policalum');
  await page.getByLabel('Regla', { exact: true }).selectOption('DIA_SEMANA');
  await page.getByLabel('Día', { exact: true }).selectOption('FRIDAY');
  await page.getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Borrador 2 guardado.' })).toBeVisible();
  await page.getByRole('button', { name: 'Revisar publicación' }).click();
  await page.getByRole('button', { name: 'Publicar revisión' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Versión 3 publicada.' })).toBeVisible();
  expect(calendario.eventos[0].desde).toBe('10-1-FRIDAY');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});
