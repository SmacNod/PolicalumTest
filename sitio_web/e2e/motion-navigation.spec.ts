import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1440, height: 900 } });

test('volver a Inicio recupera su posición sin dejar la vista oculta', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('.home-premium-hero h1').waitFor();
  await page.evaluate(() => window.scrollTo({ top: 350, behavior: 'instant' }));
  const position = await page.evaluate(() => window.scrollY);
  expect(position).toBeGreaterThan(300);
  await page.locator('.hero-material-action').click();
  await expect(page).toHaveURL(/\/materiales$/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.goBack();
  await expect(page.locator('.home-premium-hero h1')).toBeVisible();
  await expect.poll(async () => Math.abs(await page.evaluate(() => window.scrollY) - position)).toBeLessThan(8);
  expect(errors).toEqual([]);
});

test('el último cambio rápido de Cuadros y Lista conserva su estado', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/materiales');
  const cuadros = page.getByRole('button', { name: 'Cuadros', exact: true });
  const lista = page.getByRole('button', { name: 'Lista', exact: true });
  await expect(cuadros).toHaveAttribute('aria-pressed', 'true');
  const remainsGrid = await lista.evaluate(async button => {
    const start = document.startViewTransition;
    const finished: Promise<void>[] = [];
    if (start) {
      document.startViewTransition = (...args: Parameters<typeof start>) => {
        const transition = start.apply(document, args);
        finished.push(transition.finished);
        return transition;
      };
    }
    try {
      (button as HTMLButtonElement).click();
      (button.previousElementSibling as HTMLButtonElement).click();
      await Promise.allSettled(finished);
      return !document.querySelector('.product-grid')?.classList.contains('lista');
    } finally {
      if (start) document.startViewTransition = start;
    }
  });
  expect(remainsGrid).toBe(true);
  await lista.click();
  await expect(lista).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.product-grid')).toHaveClass(/\blista\b/);
  expect(errors).toEqual([]);
});

test('navegar varias veces y cambiar la preferencia limpia el movimiento anterior', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  const main = page.locator('#contenido');
  const root = page.locator('html');
  await expect(page.locator('.home-premium-hero')).toHaveAttribute('data-hero-motion', '');

  for (const path of ['/materiales', '/servicios', '/contacto', '/']) {
    await page.locator(`.header a[href="${path}"]`).first().click();
    await expect(root).toHaveAttribute('data-motion-route', path);
    await expect(main.locator('h1').first()).toBeVisible();
    const triggers = Number(await main.getAttribute('data-motion-triggers'));
    expect(triggers).toBeLessThan(80);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(main).toHaveAttribute('data-motion-triggers', '0');
  await expect(page.locator('.home-premium-hero')).not.toHaveAttribute('data-hero-motion', '');
  await expect(main.locator('h1')).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('.home-premium-hero')).toHaveAttribute('data-hero-motion', '');
  expect(errors).toEqual([]);
});
