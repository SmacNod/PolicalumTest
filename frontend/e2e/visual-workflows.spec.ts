import { expect, test } from '@playwright/test';
import { loginAs, mockBackend } from './helpers/auth';

test.use({ serviceWorkers: 'block' });

for (const tema of ['light', 'dark'] as const) {
  test('las vistas internas cambian de contexto y conservan su ancho · ' + tema, async ({ page }, testInfo) => {
    testInfo.setTimeout(120_000);
    await mockBackend(page);
    await loginAs(page, 'ROLE_ADMIN');
    await page.addInitScript(value => localStorage.setItem('erp-theme', value), tema);
    if (page.viewportSize()!.width < 600) await page.setViewportSize({ width: 320, height: 700 });
    const rutas = [
      { path: '/modules/stock', tab: 'Transferencias', vista: 'transferencias', texto: /entre almacenes/ },
      { path: '/modules/kardex', tab: 'Valorización', vista: 'valorizacion', texto: /costos registrados/ },
      { path: '/modules/finanzas', tab: 'Cuentas', vista: 'cuentas', texto: /cuentas disponibles/ },
      { path: '/modules/rrhh', tab: 'Asistencias', vista: 'asistencias', texto: /marcaciones/ },
      { path: '/modules/gestor-web', tab: 'Horario de atención', vista: 'horario', texto: /días y horas/ },
    ];
    for (const ruta of rutas) {
      await page.goto(ruta.path);
      const tab = page.getByRole('tab', { name: ruta.tab, exact: true });
      await tab.click();
      await expect(tab).toHaveAttribute('aria-selected', 'true');
      await expect(page.locator(`app-tabs[data-view="${ruta.vista}"] .erp-tab-context`)).toContainText(ruta.texto);
      const ancho = await page.locator('main.app-content').evaluate(el => el.scrollWidth - el.clientWidth);
      expect(ancho, ruta.path).toBeLessThanOrEqual(1);
    }

    await page.goto('/modules/reportes/stock');
    const detalle = page.locator('[data-report-area="inventario"]');
    await expect(detalle.getByRole('heading', { name: 'Reporte de Stock e Inventario' })).toBeVisible({ timeout: 15_000 });
    await expect(detalle.locator('.bi-area')).toContainText('Inventario y Logística');
  });
}

test('el acceso puede desplazarse en un móvil de poca altura', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await mockBackend(page);
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  const ingreso = page.getByRole('button', { name: 'Ingresar al sistema' });
  await expect(ingreso).not.toBeInViewport();
  await page.mouse.move(160, 300);
  await page.mouse.wheel(0, 360);
  await expect(ingreso).toBeInViewport();
});

test('el acceso conserva el formulario ante una caída y espera un nuevo envío', async ({ page }) => {
  await mockBackend(page);
  let intentos = 0;
  await page.route('**/api/v1/auth/login', async route => {
    intentos++;
    if (intentos === 1) {
      await route.fulfill({ status: 503, json: { message: 'No disponible' } });
      return;
    }
    await route.fulfill({ json: {
      token: 'e2e-only-token',
      usuarioId: 'e2e-admin',
      nombre: 'Admin E2E',
      email: 'admin@example.test',
      rol: 'ROLE_ADMIN',
    } });
  });
  await page.goto('/login');
  const ayuda = page.getByRole('button', { name: '¿Problemas para ingresar?' });
  await ayuda.click();
  await expect(page.getByRole('dialog', { name: 'Ayuda para ingresar' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(ayuda).toBeFocused();
  const correo = page.getByLabel('Correo electrónico');
  await correo.fill('admin@example.test');
  await page.locator('#password').fill('clave-prueba');
  const ingresar = page.getByRole('button', { name: 'Ingresar al sistema' });
  await ingresar.click();
  await expect(page.getByRole('alert')).toContainText('No pudimos conectar');
  await expect(page.getByRole('progressbar')).toHaveCount(0);
  await page.evaluate(() => {
    window.dispatchEvent(new Event('offline'));
    window.dispatchEvent(new Event('online'));
  });
  await expect(correo).toHaveValue('admin@example.test');
  expect(intentos).toBe(1);
  await ingresar.click();
  await expect(page).toHaveURL(/\/elegir-sede$/);
  expect(intentos).toBe(2);
});

test('Dashboard permite consultar importes del gráfico desde una pantalla de 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await mockBackend(page);
  await loginAs(page, 'ROLE_ADMIN');
  await page.route(/\/api\/v1\/reportes\/ventas\/resumen(?:\?|$)/, route => route.fulfill({
    json: {
      total: 400,
      cantidad: 2,
      periodos: [
        { desde: '2026-12-20', neto: 125 },
        { desde: '2026-12-21', neto: 275 },
      ],
    },
  }));

  await page.goto('/inicio');
  const period = page.getByLabel('Consultar periodo');
  const amount = page.locator('output[for="periodo-lectura"]');
  await expect(period).toHaveValue('1', { timeout: 20_000 });
  await expect(amount).toContainText('275');
  await period.selectOption('0');
  await expect(amount).toContainText('125');
  await page.getByRole('button', { name: 'Barras' }).click();
  await expect(page.getByRole('img', { name: 'Gráfico de barras de ventas' }).locator('.chart-bar.chart-seleccion')).toHaveCount(1);
  await expect(amount).toContainText('125');
  const assistant = page.getByRole('button', { name: 'Abrir asistente del ERP' });
  await expect(assistant).toBeInViewport({ ratio: 1 });
  const chartFits = await page.locator('.chart-frame').evaluate(frame => {
    const chart = frame.querySelector('svg')!.getBoundingClientRect();
    return chart.bottom <= frame.getBoundingClientRect().bottom + 1;
  });
  expect(chartFits).toBe(true);
});

for (const theme of ['light', 'dark'] as const) {
  test('Stock, Cotizaciones y POS conservan sus controles · ' + theme, async ({ page }) => {
    await mockBackend(page);
    await loginAs(page, 'ROLE_ADMIN');
    await page.addInitScript(value => localStorage.setItem('erp-theme', value), theme);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));

    await page.goto('/modules/stock');
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const tabs = page.getByRole('tablist', { name: 'Vistas de stock' });
    if (page.viewportSize()!.width <= 575) {
      const transfers = tabs.getByRole('tab', { name: 'Transferencias' });
      const listBox = (await tabs.boundingBox())!;
      const tabBox = (await transfers.boundingBox())!;
      expect(tabBox.x + tabBox.width).toBeLessThanOrEqual(listBox.x + listBox.width + 1);
    }
    const consolidated = tabs.getByRole('tab', { name: 'Consolidado' });
    await consolidated.focus();
    await page.keyboard.press('ArrowRight');
    const lowStock = tabs.getByRole('tab', { name: 'Bajo mínimo' });
    await expect(lowStock).toBeFocused();
    await expect(lowStock).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Home');
    await expect(consolidated).toHaveAttribute('aria-selected', 'true');
    const adjust = page.getByRole('button', { name: 'Ajustar stock' });
    await adjust.click();
    await expect(page.getByRole('dialog', { name: 'Ajuste de stock' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(adjust).toBeFocused();

    await page.goto('/modules/cotizaciones');
    const create = page.getByRole('button', { name: 'Nueva cotización' }).first();
    await create.click();
    const quote = page.getByRole('dialog', { name: 'Nueva cotización' });
    await expect(quote.getByLabel('Progreso del formulario').locator('[aria-current="step"]')).toBeVisible();
    await quote.getByRole('button', { name: 'Cancelar' }).click();
    await expect(quote).toBeHidden();
    await expect(create).toBeFocused();

    await page.goto('/ventas/pos');
    await expect(page.getByRole('heading', { name: 'Punto de venta' })).toBeVisible();
    const search = page.getByRole('searchbox', { name: /Buscar productos o servicios/ });
    await page.keyboard.press('F2');
    await expect(search).toBeFocused();
    await search.fill('Policarbonato');
    const services = page.getByRole('tab', { name: /Servicios/ });
    await services.click();
    await expect(services).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('.finalizar-compra')).toBeDisabled();
    if (page.viewportSize()!.width <= 768) {
      const cart = page.locator('.ticket-mini');
      const assistant = page.getByRole('button', { name: 'Abrir asistente del ERP' });
      await expect(cart).toBeVisible();
      await expect(assistant).toBeVisible();
      await expect(page.locator('.launcher-dock')).toBeHidden();
      await assistant.click();
      const dialog = page.getByRole('dialog', { name: 'Asistente del ERP' });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('button', { name: 'Cerrar asistente' })).toBeFocused();
      await expect(dialog.getByRole('heading', { name: 'Hola, soy Pali' })).toBeInViewport();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(assistant).toBeFocused();
    }
    const pos = page.locator('#pos-inicio');
    expect(await pos.evaluate(el => getComputedStyle(el).backgroundColor))
      .toBe(await pos.evaluate(el => {
        const sample = document.createElement('div');
        sample.style.backgroundColor = 'var(--color-bg)';
        el.append(sample);
        const color = getComputedStyle(sample).backgroundColor;
        sample.remove();
        return color;
      }));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });
}
