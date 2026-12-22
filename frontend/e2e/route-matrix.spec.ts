import { expect, test } from '@playwright/test';
import { loginAs, mockBackend } from './helpers/auth';

test.use({ serviceWorkers: 'block' });

const OPERATIONAL_ROUTES = [
  '/inicio',
  '/asistente',
  '/asistencias',
  '/cuenta/perfil',
  '/modules/notificaciones',
  '/modules/ventas',
  '/ventas/pos',
  '/modules/preformas',
  '/modules/cotizaciones',
  '/modules/devoluciones',
  '/modules/reembolsos',
  '/modules/turnos-caja',
  '/modules/clientes',
  '/modules/mensajes-web',
  '/modules/portafolio-web',
  '/modules/productos',
  '/modules/servicios',
  '/modules/categorias',
  '/modules/catalogo-fracciones',
  '/modules/almacenes',
  '/modules/stock',
  '/modules/kardex',
  '/modules/despachos',
  '/modules/movilidades',
  '/modules/compras',
  '/modules/proveedores',
  '/modules/reportes',
  '/modules/facturacion-electronica',
];

const ADMIN_ROUTES = [
  '/modules/gestor-web',
  '/modules/finanzas',
  '/modules/cuentas-por-pagar',
  '/modules/rrhh',
  '/modules/auditoria',
  '/modules/configuracion',
  '/modules/sedes',
  '/modules/users',
  '/modules/roles',
];

test.beforeEach(async ({ page }) => {
  await mockBackend(page);
});

test('admin loads every operational and administrative route', async ({ page }, testInfo) => {
  testInfo.setTimeout(240_000);
  await loginAs(page, 'ROLE_ADMIN');
  const dark = testInfo.project.name.includes('mobile');
  await page.addInitScript(value => localStorage.setItem('erp-theme', value), dark ? 'dark' : 'light');

  for (const route of [...OPERATIONAL_ROUTES, ...ADMIN_ROUTES]) {
    await page.goto(route, { waitUntil: 'domcontentloaded' });
    await expect(page, `La ruta ${route} debe conservarse`).toHaveURL(new RegExp(`${route}$`), { timeout: 15_000 });
    const shell = page.locator('[data-app-shell]');
    await expect(shell).toHaveAttribute('data-module', route.split('/').at(-1)!);
    const accent = await shell.evaluate(el => getComputedStyle(el).getPropertyValue('--workspace-accent').trim());
    expect(accent, `La ruta ${route} aplica la paleta de su área`).toMatch(/^#[0-9a-f]{6}$/i);
    await expect(page.locator('html')).toHaveAttribute('data-theme', dark ? 'dark' : 'light');
    expect(await page.locator('main.app-content').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await expect(page.locator('body'), `La ruta ${route} no debe terminar en 500`).not.toContainText('Error del servidor');
    const capture = await page.screenshot({ fullPage: false });
    await testInfo.attach(`vista-${route.replace(/[^a-z0-9]+/gi, '-')}`, {
      body: capture,
      contentType: 'image/png',
    });
  }
});

test('multifuncional is denied every administrative route', async ({ page }, testInfo) => {
  testInfo.setTimeout(120_000);
  await loginAs(page, 'ROLE_MULTIFUNCIONAL');

  for (const route of ADMIN_ROUTES) {
    await page.goto(route, { waitUntil: 'domcontentloaded' });
    await expect(page, `La ruta ${route} debe redirigir a permisos`).toHaveURL(/\/error\/permisos/);
  }
});
