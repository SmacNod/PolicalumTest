import { expect, test } from '@playwright/test';

for (const mode of ['dia', 'noche']) {
  test('guía ilustrada de cuatro capas en móvil · ' + mode, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(theme => localStorage.setItem('policalum-tema', theme), mode);
    const scripts3d: string[] = [];
    page.on('request', request => {
      if (request.resourceType() === 'script' && /\/three(?:[_./-]|\?)/i.test(request.url())) {
        scripts3d.push(request.url());
      }
    });
    await page.goto('/proceso');
    await page.getByRole('link', { name: 'Ver etapas' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-tema', mode);
    const steps = page.getByRole('group', { name: 'Etapas ilustradas' });
    const diagram = page.locator('svg.proceso-esquema');
    await expect(diagram).toBeVisible();
    expect((await diagram.boundingBox())?.height).toBeGreaterThan(160);
    const layers = ['.esquema-soporte', '.esquema-paneles', '.esquema-perfiles', '.esquema-fijaciones'];
    for (const [index, layer] of layers.entries()) {
      const button = steps.getByRole('button').nth(index);
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await expect(diagram.locator(layer)).toHaveClass(/esquema-activo/);
      if (index < layers.length - 1) await expect(diagram.locator(layers[index + 1])).toHaveCount(0);
    }
    await steps.getByRole('button').first().click();
    await expect(diagram.locator('.esquema-fijaciones')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Explorar modelo 3D' })).toHaveCount(0);
    await expect(page.locator('#proceso-canvas')).toHaveCount(0);
    expect(scripts3d).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  });
}

test('el despiece comparte su etapa con la ilustración y devuelve el foco al cerrar', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/proceso');
  const entry = page.getByRole('button', { name: 'Explorar modelo 3D' });
  await entry.click();
  const model = page.getByRole('region', { name: 'Capas de la cubierta' });
  await expect(model.locator('canvas')).toBeVisible();
  await expect(model.locator('.proceso-carga')).toHaveCount(0);
  await expect(model.getByRole('heading')).toBeFocused();
  await model.getByRole('button', { name: '3. Perfiles de unión y cierre' }).click();
  await expect(model.locator('.proceso-visor-estado')).toContainText('03 / 04');
  const explode = model.getByRole('button', { name: 'Separar capas' });
  await explode.click();
  await expect(explode).toHaveAttribute('aria-pressed', 'true');
  await model.getByRole('button', { name: 'Girar a la derecha' }).click();
  await model.getByRole('button', { name: 'Cálida' }).click();
  await model.getByRole('button', { name: 'Vista inicial' }).click();
  await expect(explode).toHaveAttribute('aria-pressed', 'false');
  await expect(model.getByRole('button', { name: 'Día', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await model.getByRole('button', { name: 'Cerrar visor 3D' }).click();
  await expect(entry).toBeFocused();
  await expect(page.locator('svg.proceso-esquema .esquema-perfiles')).toHaveClass(/esquema-activo/);
});

test('sin WebGL el visor cede el foco a la guía', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type.startsWith('webgl') ? null : Reflect.apply(getContext, this, [type, ...args]);
    };
  });
  await page.goto('/proceso');
  await page.getByRole('button', { name: 'Explorar modelo 3D' }).click();
  await expect(page.locator('.proceso-aviso')).toContainText('El visor 3D no está disponible');
  await expect(page.locator('#proceso-canvas')).toHaveCount(0);
  await expect(page.locator('#proceso-etapas')).toBeFocused();
  await expect(page.locator('svg.proceso-esquema')).toBeVisible();
});
