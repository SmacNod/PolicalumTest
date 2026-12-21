import { expect, test } from '@playwright/test';

for (const variant of [
  { name: 'móvil oscuro', width: 390, height: 844, mode: 'noche', motion: 'reduce' },
  { name: 'escritorio claro', width: 1440, height: 900, mode: 'dia', motion: 'no-preference' },
] as const) {
  test('recorrido de Materiales a revisión de cotización · ' + variant.name, async ({ page }) => {
    await page.setViewportSize({ width: variant.width, height: variant.height });
    await page.emulateMedia({ reducedMotion: variant.motion });
    await page.addInitScript(mode => localStorage.setItem('policalum-tema', mode), variant.mode);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));

    await page.goto('/cuenta');
    await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
    const fields = {
      nombre: 'Cliente', apellidos: 'Prueba', email: 'cliente@example.test',
      password: 'Clave1234', 'confirm-password': 'Clave1234', telefono: '999999999',
    };
    for (const [key, value] of Object.entries(fields)) await page.locator('#alta-' + key).fill(value);
    await page.getByRole('button', { name: 'Crear cuenta', exact: true }).last().click();
    await expect(page.getByText('Sesión activa')).toBeVisible();

    await page.goto('/');
    await page.locator('.hero-material-action').click();
    await expect(page).toHaveURL(/\/materiales$/);
    await expect(page.locator('.categorias-catalogo a[aria-current="true"]')).toHaveText('Todas');
    if (variant.width < 768) {
      const opener = page.getByRole('button', { name: /Filtrar materiales/ });
      await opener.click();
      const dialog = page.getByRole('dialog', { name: 'Filtrar materiales' });
      await expect(dialog).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(opener).toBeFocused();
    }
    await page.locator('.categorias-catalogo').getByRole('link', { name: 'Policarbonato sólido' }).click();
    await expect(page.locator('.categorias-catalogo a[aria-current="true"]')).toHaveText('Policarbonato sólido');
    await page.getByRole('link', { name: /Explorar producto/ }).first().click();
    await expect(page.locator('.product-config')).toBeVisible();
    const bronze = page.getByRole('button', { name: 'Bronce', exact: true });
    await bronze.click();
    await expect(bronze).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Agregar al carrito', exact: true }).click();
    await page.getByRole('link', { name: 'Continuar a cotización' }).click();

    await expect(page).toHaveURL(/\/cotizar$/);
    await expect(page.locator('.quote-steps [aria-current="step"]')).toContainText('Datos');
    await page.locator('#quote-documento').fill('12345678');
    await page.locator('#quote-distrito').selectOption('Trujillo');
    await page.getByRole('button', { name: 'Calcular cotización' }).click();
    await expect(page.locator('.quote-steps [aria-current="step"]')).toContainText('Revisión');
    await expect(page.getByRole('button', { name: 'Enviar cotización' })).toBeVisible();
    await page.getByRole('button', { name: 'Volver a datos' }).click();
    await expect(page.locator('#quote-documento')).toHaveValue('12345678');
    await expect(page.locator('html')).toHaveAttribute('data-tema', variant.mode);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });
}
