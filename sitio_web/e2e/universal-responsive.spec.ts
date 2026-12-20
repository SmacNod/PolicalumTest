import { expect, test } from '@playwright/test';

const rutas = [
  '/', '/proceso', '/materiales', '/catalogo/mock-alv-06', '/carrito', '/cotizar',
  '/servicios', '/aplicaciones', '/aplicaciones/cubiertas', '/portafolio', '/contacto',
  '/reclamaciones', '/cuenta', '/privacidad', '/terminos', '/envios', '/nosotros',
  '/blog', '/garantia', '/faq', '/cookies', '/seguridad', '/cambios', '/seguimiento',
  '/500', '/no-existe',
];

const resoluciones = [
  { nombre: 'wear-160', ancho: 160, alto: 280 },
  { nombre: 'wear-240', ancho: 240, alto: 320 },
  { nombre: 'wear-280', ancho: 280, alto: 360 },
  { nombre: 'xs-320', ancho: 320, alto: 760 },
  { nombre: 'mobile-360', ancho: 360, alto: 800 },
  { nombre: 'mobile-375', ancho: 375, alto: 812 },
  { nombre: 'mobile-390', ancho: 390, alto: 844 },
  { nombre: 'mobile-414', ancho: 414, alto: 896 },
  { nombre: 'mobile-430', ancho: 430, alto: 932 },
  { nombre: 'tablet-600', ancho: 600, alto: 900 },
  { nombre: 'tablet-768', ancho: 768, alto: 1024 },
  { nombre: 'tablet-820', ancho: 820, alto: 1180 },
  { nombre: 'laptop-1024', ancho: 1024, alto: 768 },
  { nombre: 'tablet-1180', ancho: 1180, alto: 820 },
  { nombre: 'desktop-1280', ancho: 1280, alto: 800 },
  { nombre: 'desktop-1366', ancho: 1366, alto: 768 },
  { nombre: 'desktop-1440', ancho: 1440, alto: 1000 },
  { nombre: 'desktop-1600', ancho: 1600, alto: 900 },
  { nombre: 'wide-1920', ancho: 1920, alto: 1080 },
  { nombre: 'wide-2560', ancho: 2560, alto: 1440 },
  { nombre: 'ultrawide-3440', ancho: 3440, alto: 1440 },
  { nombre: '4k-3840', ancho: 3840, alto: 2160 },
  { nombre: '8k-5120', ancho: 5120, alto: 2880 },
];

test.describe('universally responsive public site', () => {
  for (const viewport of resoluciones) {
    test(`${viewport.nombre}: every route has no global overflow or hidden essential content`, async ({ page }) => {
      test.setTimeout(240_000);
      await page.setViewportSize({ width: viewport.ancho, height: viewport.alto });
      await page.addInitScript(() => localStorage.setItem('policalum-tema', 'dia'));
      for (const ruta of rutas) {
        await page.goto(ruta, { waitUntil: 'domcontentloaded' });
        await page.locator('#contenido').waitFor();
        await page.locator('h1').first().waitFor({ state: 'attached' });
        await page.waitForTimeout(80);
        await expect(page.locator('#contenido')).not.toHaveCSS('opacity', '0');
        const metrics = await page.evaluate(() => {
          const root = document.documentElement;
          return {
            overflow: root.scrollWidth - root.clientWidth,
            mode: root.dataset['experience'],
            offenders: [...document.querySelectorAll<HTMLElement>('body *')].filter((item) => {
              const rect = item.getBoundingClientRect();
              return rect.right > root.clientWidth + 1 || rect.left < -1;
            }).slice(0, 5).map((item) => ({
              tag: item.tagName,
              clase: String(item.className),
              ancho: Math.round(item.getBoundingClientRect().width),
              derecha: Math.round(item.getBoundingClientRect().right),
            })),
            h1Visible: !![...document.querySelectorAll('h1')].find((item) => {
              const style = getComputedStyle(item);
              const rect = item.getBoundingClientRect();
              return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
            }),
            h1State: [...document.querySelectorAll('h1')].slice(0, 2).map((item) => {
              const style = getComputedStyle(item);
              const rect = item.getBoundingClientRect();
              return { display: style.display, visibility: style.visibility, opacity: style.opacity, width: rect.width, height: rect.height, color: style.color };
            }),
          };
        });
        expect.soft(metrics.overflow, `${ruta} at ${viewport.ancho}px ${JSON.stringify(metrics.offenders)}`).toBeLessThanOrEqual(1);
        expect.soft(metrics.h1Visible, `${ruta} at ${viewport.ancho}px has a visible h1 ${JSON.stringify(metrics.h1State)}`).toBeTruthy();
        if (viewport.ancho <= 280) expect.soft(metrics.mode).toBe('wearable');
        else if (viewport.ancho >= 1920 && viewport.ancho / viewport.alto > 1.7) expect.soft(metrics.mode).toBe('tv');
        else if (viewport.ancho >= 1920) expect.soft(metrics.mode).toBe('wide');
      }
    });
  }

  test('compact and touch experiences expose safe essential actions', async ({ page }) => {
    await page.setViewportSize({ width: 160, height: 280 });
    await page.goto('/');
    await expect(page.locator('.wearable-actions')).toBeVisible();
    await expect(page.getByRole('link', { name: /Contacto/ }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Cotizar/ }).first()).toBeVisible();
    const actionSizes = await page.locator('.wearable-actions a').evaluateAll((items) =>
      items.map((item) => {
        const rect = item.getBoundingClientRect();
        return [rect.width, rect.height];
      }));
    expect(actionSizes.every(([width, height]) => width >= 44 && height >= 44)).toBeTruthy();
  });

  test('PWA manifest and service worker expose installable universal metadata', async ({ request }) => {
    const manifest = await (await request.get('/manifest.webmanifest')).json();
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(manifest.icons.map((item: { sizes: string }) => item.sizes)).toEqual(
      expect.arrayContaining(['72x72', '96x96', '192x192', '384x384', '512x512']));
  });

  test('catalog filters become a touch drawer on compact screens', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/materiales');
    const toggle = page.getByRole('button', { name: /Filtrar materiales/ });
    await expect(toggle).toBeVisible();
    await expect(page.locator('.filtros')).not.toBeVisible();
    await toggle.click();
    await expect(page.locator('.filtros')).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await page.getByRole('button', { name: 'Cerrar filtros', exact: true }).click();
    await expect(page.locator('.filtros')).not.toBeVisible();
  });

  test('process uses a lightweight vertical assembly on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/proceso');
    await expect(page.locator('.build-story')).toHaveAttribute('data-render-mode', 'css');
    await expect(page.locator('.build-pin')).toHaveCSS('position', 'relative');
    await expect(page.locator('.process-static-model')).toBeVisible();
    await expect(page.locator('#proceso-canvas')).not.toBeVisible();
  });

  for (const viewport of [
    { nombre: 'móvil horizontal', ancho: 844, alto: 390, touch: true },
    { nombre: 'tablet horizontal', ancho: 1180, alto: 640, touch: true },
    { nombre: 'zoom 200%', ancho: 720, alto: 500, touch: false },
  ]) {
    test(`${viewport.nombre}: navigation and routes keep usable geometry`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.ancho, height: viewport.alto });
      for (const ruta of ['/', '/materiales', '/proceso', '/contacto', '/faq', '/cuenta']) {
        await page.goto(ruta);
        await page.locator('h1').first().waitFor({ state: 'attached' });
        const overflow = await page.evaluate(() =>
          document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${ruta} ${viewport.nombre}`).toBeLessThanOrEqual(1);
        if (viewport.ancho < 768) {
          await expect(page.getByRole('button', { name: 'Abrir menú' })).toBeVisible();
          await page.getByRole('button', { name: 'Abrir menú' }).click();
          await expect(page.locator('#mobileMenu a[href="/contacto"]').first()).toBeVisible();
          await page.getByRole('button', { name: 'Abrir menú' }).click();
        }
      }
    });
  }

  test('keyboard focus remains visible in remote-like and touch compact modes', async ({ page }) => {
    await page.setViewportSize({ width: 2560, height: 1440 });
    await page.goto('/');
    await page.keyboard.press('Tab');
    const foco = await page.evaluate(() => ({
      visible: !!document.activeElement && getComputedStyle(document.activeElement).outlineStyle !== 'none',
      role: (document.activeElement as HTMLElement | null)?.tagName,
    }));
    expect(foco.visible).toBeTruthy();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.locator('.home-premium-hero h1').waitFor();
    const dock = page.locator('.mobile-dock');
    await expect(dock).toBeVisible();
    const sizes = await dock.locator('a').evaluateAll((items) =>
      items.map((item) => Math.round(item.getBoundingClientRect().height)));
    expect(sizes.every((height) => height >= 44)).toBeTruthy();
  });

  test('mobile product keeps price and purchase action immediately available', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/catalogo/mock-alv-06');
    await expect(page.locator('.product-commercial .price')).toBeVisible();
    await expect(page.locator('.product-availability')).toBeVisible();
    const cta = page.locator('.product-sticky-cta');
    await expect(cta).toBeVisible();
    const bottom = await cta.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const ancestors = [];
      let parent = element.parentElement;
      while (parent && ancestors.length < 6) {
        const parentStyle = getComputedStyle(parent);
        ancestors.push({ tag: parent.tagName, className: parent.className, transform: parentStyle.transform, filter: parentStyle.filter, contain: parentStyle.contain });
        parent = parent.parentElement;
      }
      return { top: rect.top, bottom: rect.bottom, viewport: window.innerHeight, position: style.position, display: style.display, transform: style.transform, ancestors };
    });
    expect(bottom.top).toBeGreaterThan(0);
    expect(bottom.bottom).toBeLessThanOrEqual(bottom.viewport);
  });

  test('home mobile keeps material cards, CTAs and footer in coherent columns', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const ctas = await page.locator('.home-premium-hero .hero-actions > *').evaluateAll((items) =>
      items.map((item) => item.getBoundingClientRect().width));
    expect(ctas.length).toBeGreaterThanOrEqual(2);
    expect(Math.max(...ctas) - Math.min(...ctas)).toBeLessThanOrEqual(2);
    const familyColumns = await page.locator('.premium-family-grid').evaluate((element) =>
      getComputedStyle(element).gridTemplateColumns.split(' ').length);
    expect(familyColumns).toBe(1);
    const stockButton = page.locator('.section-head.compact > .btn');
    const stockBox = await stockButton.boundingBox();
    const sectionBox = await page.locator('.section-head.compact').boundingBox();
    expect(stockBox && sectionBox ? stockBox.width <= sectionBox.width + 1 : true).toBeTruthy();
    const footerColumns = await page.locator('.footer-grid').evaluate((element) =>
      getComputedStyle(element).gridTemplateColumns.split(' ').length);
    expect(footerColumns).toBe(2);
  });
});
