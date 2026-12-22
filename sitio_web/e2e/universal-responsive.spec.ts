import { expect, test } from '@playwright/test';

const rutas = [
  '/', '/proceso', '/materiales', '/catalogo/mock-alv-06', '/carrito', '/cotizar',
  '/servicios', '/aplicaciones', '/aplicaciones/cubiertas', '/portafolio', '/contacto',
  '/reclamaciones', '/cuenta', '/privacidad', '/terminos', '/envios', '/nosotros',
  '/blog', '/garantia', '/faq', '/cookies', '/seguridad', '/cambios', '/seguimiento',
  '/500', '/no-existe',
];

const rutasConParallax = [
  '/', '/materiales', '/catalogo', '/servicios', '/portafolio', '/calculadora',
  '/proceso', '/aplicaciones', '/aplicaciones/cubiertas', '/nosotros', '/contacto', '/faq',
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
  for (const [width, height] of [[390, 844], [844, 390], [1440, 900]]) {
    test(`full-viewport parallax keeps the image behind the content at ${width} × ${height}`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width, height });
      for (const ruta of rutasConParallax) {
        await page.goto(ruta, { waitUntil: 'networkidle' });
        const hero = page.locator('[data-viewport-hero]');
        const media = hero.locator(':scope > .viewport-hero-media');
        await expect(hero, ruta).toHaveAttribute('data-hero-motion', '');
        const metricas = () => hero.evaluate((element) => {
          const rect = element.getBoundingClientRect();
          const cover = element.querySelector('.viewport-hero-media')!.getBoundingClientRect();
          const dock = document.querySelector('.mobile-dock')!.getBoundingClientRect().height;
          return {
            left: rect.left,
            right: rect.right,
            top: rect.top,
            bottom: rect.bottom,
            viewport: document.documentElement.clientWidth,
            visibleBottom: window.innerHeight - dock,
            coverGap: Math.max(cover.top - rect.top, rect.bottom - cover.bottom),
          };
        });
        const before = await metricas();
        expect(Math.abs(before.left), ruta).toBeLessThanOrEqual(1);
        expect(Math.abs(before.right - before.viewport), ruta).toBeLessThanOrEqual(1);
        expect(before.bottom, ruta).toBeGreaterThanOrEqual(before.visibleBottom - 1);
        expect(before.coverGap, ruta).toBeLessThanOrEqual(1);
        const transform = await media.evaluate((image) => getComputedStyle(image).transform);
        await page.evaluate(() => window.scrollTo({ top: innerHeight * .52, behavior: 'instant' }));
        await expect(media, ruta).not.toHaveCSS('transform', transform);
        expect((await metricas()).coverGap, ruta).toBeLessThanOrEqual(1);
      }
    });
  }

  test('reduced motion keeps the full-viewport image still and the cursor does not scroll the page', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errores: string[] = [];
    page.on('pageerror', (error) => errores.push(error.message));
    await page.goto('/proceso', { waitUntil: 'networkidle' });
    const hero = page.locator('[data-viewport-hero]');
    const image = hero.locator('.viewport-hero-media');
    await expect(image).toHaveCSS('transform', 'none');
    await page.mouse.move(720, 885);
    await expect.poll(() => page.evaluate(() => new Promise<number>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve(window.scrollY)))))).toBe(0);
    await page.getByRole('link', { name: 'Ver etapas', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Etapas del montaje' })).toBeInViewport();
    await expect(image).toHaveCSS('transform', 'none');
    expect(errores).toEqual([]);
  });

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

  for (const [width, height] of [[320, 568], [390, 844], [767, 850], [844, 390]]) {
    test(`Materiales: fixed filter panel at ${width} × ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto('/materiales', { waitUntil: 'networkidle' });
      const toggle = page.locator('.mobile-filter-actions button');
      await expect(toggle).toBeVisible();
      await toggle.evaluate((button) => {
        button.scrollIntoView({ block: 'center', behavior: 'instant' });
        button.addEventListener('click', () => button.setAttribute('data-scroll-before-open', String(window.scrollY)), {
          capture: true,
          once: true,
        });
      });
      await toggle.click();
      const scroll = Number(await toggle.getAttribute('data-scroll-before-open'));
      expect(scroll).toBeGreaterThan(0);

      const panel = page.getByRole('dialog', { name: 'Filtrar materiales' });
      const cerrar = panel.getByRole('button', { name: 'Cerrar filtros', exact: true });
      await expect(cerrar).toBeFocused();
      await expect.poll(() => panel.evaluate((element) => Math.abs(element.getBoundingClientRect().x)), { timeout: 1000 }).toBeLessThan(0.5);
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      await expect(page.locator('html')).toHaveCSS('overflow-y', 'hidden');
      const box = (await panel.boundingBox())!;
      expect(Math.abs(box.x)).toBeLessThanOrEqual(.5);
      expect(Math.abs(box.y)).toBeLessThanOrEqual(.5);
      expect(box.width).toBeLessThan(width);
      expect(box.height).toBe(height);
      await expect(panel.getByRole('button', { name: /Ver \d+ resultado/ })).toBeInViewport();

      await page.mouse.move(width - 4, height / 2);
      await page.mouse.wheel(0, 550);
      const opciones = panel.locator('.catalog-filter-options');
      if (height < 600) {
        const optionsBox = (await opciones.boundingBox())!;
        await page.mouse.move(optionsBox.x + optionsBox.width / 2, optionsBox.y + optionsBox.height / 2);
        await page.mouse.wheel(0, 200);
        await expect.poll(() => opciones.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
      }
      const stock = panel.getByRole('checkbox', { name: 'Solo con stock' });
      await stock.check();
      await expect(stock).toBeChecked();
      await expect(opciones).toHaveCSS('overscroll-behavior-y', 'contain');
      expect(await page.evaluate(() => window.scrollY)).toBe(scroll);

      await page.keyboard.press('Escape');
      await expect(toggle).toBeFocused();
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await expect(page.locator('html')).not.toHaveCSS('overflow-y', 'hidden');
      expect(await page.evaluate(() => window.scrollY)).toBe(scroll);

      await toggle.click();
      await page.mouse.click(width - 4, height / 2);
      await expect(panel).not.toBeVisible();

      await toggle.click();
      await page.setViewportSize({ width: 1024, height: 800 });
      await expect(panel).not.toBeVisible();
      await expect(page.getByRole('complementary', { name: 'Filtros de materiales' })).toBeVisible();
      await expect(page.locator('html')).not.toHaveCSS('overflow-y', 'hidden');
    });
  }

  for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) {
    test(`process shows all illustrated stages without triggering a model at ${width} × ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto('/proceso');
      await expect(page.getByRole('heading', { name: 'Cómo se construye una cubierta' })).toBeVisible();
      const etapas = page.getByRole('region', { name: 'Etapas del montaje' }).getByRole('listitem');
      await expect(etapas).toHaveCount(4);
      const imagenes = etapas.getByRole('img');
      await expect(imagenes).toHaveCount(4);
      for (const imagen of await imagenes.all()) {
        await imagen.scrollIntoViewIfNeeded();
        await expect.poll(() => imagen.evaluate((item: HTMLImageElement) =>
          item.complete && item.naturalWidth > 0)).toBe(true);
      }
      const titulos = await etapas.getByRole('heading').allTextContents();
      await etapas.last().scrollIntoViewIfNeeded();
      await expect(etapas.last().getByRole('heading')).toBeInViewport();
      expect(await etapas.getByRole('heading').allTextContents()).toEqual(titulos);
      await expect(page.locator('#proceso-canvas')).toHaveCount(0);
    });
  }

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

  test('catalog groups published variants and adds the selected SKU', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/materiales');
    const tarjeta = page.locator('.catalogo-tarjeta').filter({ has: page.getByRole('heading', { name: 'Policarbonato sólido', exact: true }) });
    await expect(tarjeta).toHaveCount(1);
    await expect(tarjeta).toContainText('2 modelos');
    await expect(tarjeta).toContainText('3 colores');
    await tarjeta.getByRole('link', { name: 'Explorar producto: Policarbonato sólido' }).click();
    const foto = page.locator('.product-gallery-stage img');
    const precio = page.locator('.product-commercial .price');
    await expect(precio).toContainText('265');
    const original = await foto.getAttribute('src');
    await page.getByRole('button', { name: 'Ver foto 2', exact: true }).click();
    await expect(foto).not.toHaveAttribute('src', original!);
    await page.getByRole('button', { name: 'Bronce', exact: true }).click();
    await expect(page.getByText('SKU MOCK-SOL-06')).toBeVisible();
    await expect(precio).toContainText('319');
    await expect(foto).toHaveAttribute('src', /material-solid-large/);
    const espesor = page.getByRole('group', { name: 'Espesor', exact: true });
    await expect(espesor).toContainText('6 mm');
    await expect(espesor).not.toContainText('4 mm');
    await page.locator('#product-quantity').fill('2');
    await page.getByRole('button', { name: 'Agregar al carrito', exact: true }).click();
    const lineas = await page.evaluate(() => JSON.parse(localStorage.getItem('policalum-carrito') || '[]'));
    expect(lineas).toEqual([expect.objectContaining({ productoId: 'mock-sol-06', cantidad: 2, precio: 319 })]);
    await page.getByRole('button', { name: 'Difusor', exact: true }).click();
    await expect(page.getByText('SKU MOCK-SOL-OPAL')).toBeVisible();
    await expect(page.getByText('Sin stock · consultar reposición')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Producto no disponible', exact: true })).toBeDisabled();
    await page.goto('/materiales');
    await page.getByRole('searchbox', { name: 'Buscar materiales' }).fill('MOCK-SOL-06');
    await page.getByRole('search').getByRole('button', { name: 'Buscar', exact: true }).click();
    await expect(page).toHaveURL(/q=MOCK-SOL-06/);
    await expect(page.locator('.catalogo-tarjeta')).toHaveCount(1);
    await expect(tarjeta.getByRole('link')).toHaveAttribute('href', /\/catalogo\/mock-sol-06$/);
    await expect(tarjeta).toContainText('3 colores');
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
    const heroBounds = await page.locator('.hero-live-card').boundingBox();
    const dockBounds = await page.locator('.dock').boundingBox();
    const launcherBounds = await page.locator('.launcher-wrap').boundingBox();
    const whatsappBounds = await page.locator('.whatsapp-wrap').boundingBox();
    const whatsappDisplay = await page.locator('.whatsapp-wrap').evaluate((element) => getComputedStyle(element).display);
    const clearOfDock = !!heroBounds && !!dockBounds && heroBounds.y + heroBounds.height <= dockBounds.y;
    const clearOfLauncher = !!heroBounds && !!launcherBounds && (heroBounds.x + heroBounds.width <= launcherBounds.x || launcherBounds.x + launcherBounds.width <= heroBounds.x);
    const clearOfWhatsapp = !!heroBounds && !!whatsappBounds && (heroBounds.x + heroBounds.width <= whatsappBounds.x || whatsappBounds.x + whatsappBounds.width <= heroBounds.x || heroBounds.y + heroBounds.height <= whatsappBounds.y || whatsappBounds.y + whatsappBounds.height <= heroBounds.y);
    const whatsappAboveDock = !!whatsappBounds && !!dockBounds && whatsappBounds.y + whatsappBounds.height <= dockBounds.y;
    expect(whatsappDisplay).toBe('block');
    expect(clearOfDock).toBeTruthy();
    expect(clearOfLauncher).toBeTruthy();
    expect(clearOfWhatsapp).toBeTruthy();
    expect(whatsappAboveDock).toBeTruthy();
  });

  test('mobile services keep equally sized and centered actions', async ({ page }) => {
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/servicios');
      const actions = page.locator('.services-hero-actions > a');
      await expect(actions).toHaveCount(2);
      const boxes = await actions.evaluateAll(items => items.map(element => element.getBoundingClientRect().toJSON()));
      for (const box of boxes) {
        expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThanOrEqual(1);
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
      expect(boxes[0].width).toBeCloseTo(boxes[1].width);
    }
  });

  test('desktop product detail keeps floating contacts clear of the purchase controls', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/catalogo/mock-alv-06', { waitUntil: 'networkidle' });
    await page.locator('.buy').scrollIntoViewIfNeeded();
    const whatsappDisplay = await page.locator('.whatsapp-wrap').evaluate((element) => getComputedStyle(element).display);
    const buy = await page.locator('.buy .btn-primary').boundingBox();
    const whatsapp = await page.locator('.whatsapp-wrap').boundingBox();
    expect(whatsappDisplay).toBe('block');
    expect(buy && whatsapp ? buy.x + buy.width <= whatsapp.x || whatsapp.x + whatsapp.width <= buy.x || buy.y + buy.height <= whatsapp.y || whatsapp.y + whatsapp.height <= buy.y : false).toBeTruthy();
  });

  test('project gallery dialog fits touch and desktop screens with the original Pali assets available', async ({ page }) => {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
      await page.goto('/portafolio', { waitUntil: 'networkidle' });
      const fixtureAvailable = await page.locator('app-portafolio').evaluate((element) => {
        const component = (window as any).ng?.getComponent(element);
        if (!component) return false;
        component.obras.set([{
          id: 'fixture-visual-local',
          titulo: 'Vista de control visual',
          descripcion: 'Contenido sintético usado solo para validar la galería del proyecto.',
          imagenUrl: '/images/premium-2027/hero-architectural-small.webp',
          orden: 1,
        }]);
        return true;
      });
      expect(fixtureAvailable).toBeTruthy();
      const project = page.getByRole('button', { name: /^Abrir proyecto / }).first();
      await expect(project).toBeVisible();
      await project.click();
      const dialog = page.getByRole('dialog', { name: 'Ficha del proyecto' });
      await expect(dialog).toBeVisible();
      const bounds = await dialog.boundingBox();
      expect(bounds && bounds.x >= -0.5 && bounds.y >= -0.5 && bounds.width <= width + 1).toBeTruthy();
      await page.keyboard.press('Escape');
      await expect(dialog).not.toBeVisible();
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/contacto', { waitUntil: 'networkidle' });
    const pali = await page.locator('.launcher-mascota').evaluate((element: HTMLImageElement) => ({
      loaded: element.complete && element.naturalWidth > 0,
      source: new URL(element.currentSrc).pathname,
    }));
    expect(pali).toEqual({ loaded: true, source: '/mascota/pali-ayuda.webp' });
  });

  test('about page values keep their visual hierarchy across both themes and viewport classes', async ({ page }) => {
    test.setTimeout(90_000);
    for (const [width, height] of [[390, 844], [1440, 900]]) {
      await page.setViewportSize({ width, height });
      for (const theme of ['dia', 'noche']) {
        await page.addInitScript((mode) => localStorage.setItem('policalum-tema', mode), theme);
        await page.goto('/nosotros', { waitUntil: 'domcontentloaded' });
        await expect(page.locator('.value-grid article')).toHaveCount(3);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow).toBeLessThanOrEqual(1);
        await page.locator('.value-grid').screenshot({ path: `evidencias/ui-responsive/nosotros-${theme}-${width}.png` });
      }
    }
  });
});
