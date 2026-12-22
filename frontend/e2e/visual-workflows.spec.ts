import { expect, test } from '@playwright/test';
import { loginAs, mockBackend } from './helpers/auth';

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
