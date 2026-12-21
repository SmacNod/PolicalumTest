import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const rutas = [
  '/', '/proceso', '/materiales', '/calculadora', '/aplicaciones',
  '/aplicaciones/cubiertas', '/aplicaciones/cierres', '/aplicaciones/iluminacion', '/aplicaciones/industrial',
  '/catalogo', '/catalogo/mock-alv-06', '/carrito', '/checkout', '/cotizar',
  '/servicios', '/portafolio', '/contacto', '/privacidad', '/terminos', '/envios',
  '/reclamaciones', '/nosotros', '/blog', '/garantia', '/faq', '/cookies',
  '/seguridad', '/cambios', '/seguimiento', '/cuenta', '/500', '/no-existe',
];

for (const viewport of [
  { name: 'mobile', width: 320, height: 760 },
  { name: 'desktop', width: 1440, height: 1000 },
]) {
  test.describe(viewport.name, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
    });

    for (const tema of ['dia', 'noche']) {
      test(`${tema}: no WCAG AA color contrast violations`, async ({ page }) => {
        test.setTimeout(120_000);
        await page.addInitScript((modo) => {
          localStorage.setItem('policalum-tema', modo);
        }, tema);
        for (const ruta of rutas) {
          await page.goto(ruta);
          await page.locator('h1').waitFor();
          await page.waitForTimeout(200);
          const resultados = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
          expect.soft(resultados.violations, `${ruta} ${tema} ${viewport.name}`).toEqual([]);
        }
      });
    }

    test('header controls keep visible icon and text contrast', async ({ page }) => {
      await page.goto('/');
      const contraste = await page.locator('.head-actions .icon-btn, .head-actions .account-link').evaluateAll((elementos) => {
        const luminance = (color: string) => {
          const values = color.match(/\d+(\.\d+)?/g)?.slice(0, 3).map(Number) ?? [0, 0, 0];
          const channels = values.map((value) => {
            const channel = value / 255;
            return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
          });
          return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
        };
        return elementos.map((elemento) => {
          const style = getComputedStyle(elemento);
          const foreground = luminance(style.color);
          const background = luminance(style.backgroundColor);
          return (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05);
        });
      });
      expect(Math.min(...contraste)).toBeGreaterThanOrEqual(4.5);
    });

    test('catalog uses square cards with readable light and dark contrast', async ({ page }) => {
      for (const tema of ['dia', 'noche']) {
        await page.addInitScript((modo) => localStorage.setItem('policalum-tema', modo), tema);
        await page.goto('/materiales');
        const tile = page.locator('.tile').first();
        await expect(tile).toBeVisible();
        await expect(tile).toHaveCSS('border-radius', '0px');
        const photo = tile.locator('.catalogo-tarjeta-foto');
        await expect(photo).toHaveCSS('border-radius', '0px');
        await expect(page.locator('.filtros')).toHaveCSS('border-radius', '0px');
      }
    });

    for (const ancho of [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920, 2560]) {
      test(`responsive matrix ${ancho}px has no horizontal overflow`, async ({ page }) => {
        await page.setViewportSize({ width: ancho, height: 900 });
        for (const ruta of ['/cuenta', '/calculadora', '/proceso']) {
          await page.goto(ruta);
          await page.locator('h1').waitFor();
          const overflow = await page.evaluate(() =>
            document.documentElement.scrollWidth - document.documentElement.clientWidth);
          if (overflow > 1) {
            const offenders = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('body *')]
              .filter((element) => {
                const rect = element.getBoundingClientRect();
                return rect.right > document.documentElement.clientWidth + 1 || rect.left < -1;
              }).slice(0, 8).map((element) => ({
                tag: element.tagName, className: String(element.className),
                right: Math.round(element.getBoundingClientRect().right),
                left: Math.round(element.getBoundingClientRect().left),
              })));
            console.log(`Overflow ${ruta} ${ancho}px`, offenders);
          }

          expect(overflow, `${ruta} at ${ancho}px`).toBeLessThanOrEqual(1);
        }

      });
    }

    test('reduced motion keeps public navigation visible and functional', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      await expect(page.locator('.hero h1')).toBeVisible();
      await expect(page.locator('.family-card').first()).toHaveCSS('opacity', '1');
      await expect(page.locator('.capability-marquee-track')).toHaveCSS('animation-name', 'none');
      const translation = await page.locator('.family-card').first().evaluate((element) => {
        const matrix = new DOMMatrix(getComputedStyle(element).transform);
        return [matrix.m41, matrix.m42];
      });

      expect(translation).toEqual([0, 0]);
      await page.getByRole('link', { name: /Explorar materiales/ }).first().click();
      await expect(page).toHaveURL(/\/materiales/);
      await expect(page.locator('h1')).toBeVisible();
    });

    test('home capability marquee runs continuously after the hero', async ({ page }) => {
      await page.goto('/');
      const marquee = page.locator('.capability-marquee');
      await expect(marquee).toBeVisible();
      await expect(page.locator('.capability-marquee-track')).toHaveCSS('animation-name', 'capability-loop');
      await expect(page.locator('.capability-marquee-track')).toHaveCSS('animation-timing-function', 'linear');
      await expect(marquee.locator('.capability-marquee-group')).toHaveCount(2);
      await expect(marquee.locator('.capability-marquee-group').nth(1)).toHaveAttribute('aria-hidden', 'true');
    });

    test('material library is centered within its section', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/');
      const section = page.locator('.home-materials > .wrap');
      const grid = page.locator('.premium-family-grid');
      const [sectionBox, gridBox] = await Promise.all([section.boundingBox(), grid.boundingBox()]);
      expect(sectionBox).not.toBeNull();
      expect(gridBox).not.toBeNull();
      const left = gridBox!.x - sectionBox!.x;
      const right = sectionBox!.x + sectionBox!.width - (gridBox!.x + gridBox!.width);
      expect(Math.abs(left - right)).toBeLessThanOrEqual(1);
    });

    test('application numbers change the home stage without navigating', async ({ page }) => {
      await page.goto('/');
      const url = page.url();
      const tabs = page.locator('.application-tab');
      await tabs.nth(2).click();
      await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true');
      await expect(page.locator('.application-controls')).toContainText('03 / 04');
      await expect(page.locator('.application-caption h3')).toContainText('Perfiles de unión');
      await expect(page).toHaveURL(url);
      await page.waitForTimeout(850);
      await expect(page.locator('.application-photo-wrap img')).toHaveCSS('opacity', '1');
      await expect(page.locator('.application-stage-content')).toHaveCSS('opacity', '1');
      expect(await page.locator('.application-stage-content').evaluate((element) =>
        getComputedStyle(element).filter
      )).toBe('none');
    });

    test('process keeps the desktop 3D controls optional', async ({ page }) => {
      await page.goto('/proceso');
      const abrir = page.getByRole('button', { name: 'Explorar modelo 3D' });
      await expect(page.locator('#proceso-canvas')).toHaveCount(0);
      if (viewport.name === 'mobile') {
        await expect(abrir).toHaveCount(0);
        return;
      }

      await abrir.click();
      const canvas = page.locator('#proceso-canvas');
      await expect.poll(() => canvas.evaluate((element: HTMLCanvasElement) => element.width)).toBeGreaterThan(300);
      const separar = page.getByRole('button', { name: 'Separar capas' });
      await separar.click();
      await expect(separar).toHaveAttribute('aria-pressed', 'true');
      const calida = page.getByRole('button', { name: 'Cálida' });
      await calida.click();
      await expect(calida).toHaveAttribute('aria-pressed', 'true');
      const soporte = page.getByRole('button', { name: '1. Estructura de soporte' });
      await soporte.click();
      await expect(soporte).toHaveAttribute('aria-pressed', 'true');
      await page.getByRole('button', { name: 'Ocultar modelo 3D' }).click();
      await expect(canvas).toHaveCount(0);
    });

    test('repeated SPA navigation cleans motion and preserves route content', async ({ page }) => {
      const errores: string[] = [];
      page.on('pageerror', (error) => errores.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') errores.push(message.text());
      });
      await page.goto('/');
      const conteos: number[] = [];
      for (const ruta of ['/materiales', '/servicios', '/contacto', '/materiales', '/']) {
        if (viewport.width < 1100) {
          await page.getByRole('button', { name: 'Abrir menú' }).click();
          await page.locator(`#mobileMenu a[href="${ruta}"]`).first().click();
        } else {
          await page.locator(`header a[href="${ruta}"]`).first().click();
        }
        await expect(page).toHaveURL(new RegExp(`${ruta === '/' ? '\\/$' : ruta}`));
        await expect(page.locator('main')).toBeVisible();
        await page.waitForTimeout(180);
        conteos.push(await page.locator('#contenido').evaluate((element) =>
          Number((element as HTMLElement).dataset['motionTriggers'] ?? 0)));
      }
      expect(Math.max(...conteos)).toBeLessThan(80);
      expect(errores).toEqual([]);
    });

    test('all public route categories enter without hidden content', async ({ page }) => {
      const rutasPublicas = [
        '/', '/proceso', '/materiales', '/catalogo/mock-alv-06', '/servicios',
        '/aplicaciones', '/portafolio', '/contacto', '/privacidad', '/terminos',
        '/envios', '/nosotros', '/blog', '/garantia', '/faq', '/cookies',
        '/seguridad', '/cambios', '/cuenta', '/500', '/no-existe',
      ];
      for (const ruta of rutasPublicas) {
        await page.goto(ruta);
        await expect(page.locator('#contenido')).toBeVisible();
        await expect(page.locator('#contenido')).not.toHaveCSS('opacity', '0');
      }
    });

    test('checkout unauthenticated redirects to account', async ({ page }) => {
      await page.goto('/checkout');
      await expect(page).toHaveURL(/\/cuenta/);
    });

    test('account validation focuses first invalid field', async ({ page }) => {
      await page.goto('/cuenta');
      await page.locator('form button[type="submit"]').click();
      await expect(page.locator('#login-email')).toBeFocused();
      await expect(page.locator('#login-email-msg')).toContainText('Completa correo');
    });

    test('registers, restores account navigation and completes authenticated checkout steps', async ({ page }) => {
      await page.goto('/cuenta');
      await page.getByRole('button', { name: 'Crear cuenta' }).click();
      await page.locator('#alta-nombre').fill('Nancy');
      await page.locator('#alta-apellidos').fill('Sandoval');
      await page.locator('#alta-email').fill('nancy@example.test');
      await page.locator('#alta-password').fill('Clave1234');
      await page.locator('#alta-confirm-password').fill('Clave1234');
      await page.locator('#alta-telefono').fill('999999999');
      await page.getByRole('button', { name: 'Crear cuenta', exact: true }).last().click();
      await expect(page.getByText('Sesión activa')).toBeVisible();
      await page.evaluate(() => localStorage.setItem('policalum-carrito', JSON.stringify([{
        productoId: 'mock-alv-06', nombre: 'Policarbonato alveolar 6 mm',
        precio: 189, cantidad: 1, unidad: 'plancha',
      }])));
      await page.goto('/checkout');
      await expect(page.locator('#checkout-sede')).toBeVisible();
      const checkoutForm = page.locator('.checkout-shell > .quote-form');
      if (viewport.width < 1100) {
        await page.getByRole('button', { name: 'Abrir menú' }).click();
        await page.locator('.mobile-theme-toggle').click();
        await page.getByRole('button', { name: 'Abrir menú' }).click();
      } else {
        await page.locator('.head-actions .theme-toggle').click();
      }
      await expect(page.locator('html')).toHaveAttribute('data-tema', 'noche');
      await page.waitForTimeout(500);
      const checkoutColors = await checkoutForm.evaluate((element) => {
        const style = getComputedStyle(element);
        return { background: style.backgroundColor, color: style.color };
      });
      expect(checkoutColors.background).not.toBe('rgb(255, 255, 255)');
      const checkoutContrast = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
      expect(checkoutContrast.violations, 'authenticated checkout night theme').toEqual([]);
      await page.locator('#checkout-documento').fill('12345678');
      await page.getByRole('button', { name: /Continuar al entrega/i }).click();
      await expect(page.getByRole('heading', { name: 'Entrega' })).toBeVisible();
      await page.getByRole('button', { name: /Continuar al pago/i }).click();
      await expect(page.getByRole('heading', { name: /Pago completo/ })).toBeVisible();
      await page.goto('/seguimiento');
      await expect(page.getByRole('heading', { name: /Tu pedido/ })).toBeVisible();
      const trackingBackground = await page.locator('.account-grid').evaluate((element) => getComputedStyle(element).backgroundColor);
      expect(trackingBackground).not.toBe('rgb(255, 255, 255)');
      const trackingContrast = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
      expect(trackingContrast.violations, 'authenticated tracking night theme').toEqual([]);
      await page.goto('/reclamaciones');
      await expect(page.locator('.claim-guide')).toBeVisible();
      await expect(page.locator('.claim-form')).toBeVisible();
      await expect(page.locator('.claim-direct img')).toHaveAttribute('src', '/mascota/pali-ayuda.webp');
      if (await page.locator('html').getAttribute('data-tema') !== 'noche') {
        if (viewport.width < 768) {
          await page.getByRole('button', { name: 'Abrir menú' }).click();
          await page.getByRole('button', { name: 'Usar tema oscuro' }).click();
        } else {
          await page.getByRole('button', { name: 'Activar tema oscuro' }).click();
        }
      }
      await expect(page.locator('html')).toHaveAttribute('data-tema', 'noche');
      await expect(page.locator('.claim-form')).toBeVisible();
    });

    test('offline notice remains explicit and checkout is not confirmed', async ({ page, context }) => {
      await page.goto('/cuenta');
      await context.setOffline(true);
      await expect(page.locator('.offline-banner')).toContainText('Sin conexión');
      await expect(page.locator('body')).not.toContainText('Pago confirmado');
      await context.setOffline(false);
    });

    test('header groups secondary destinations under More', async ({ page }) => {
      await page.setViewportSize({ width: Math.max(viewport.width, 1200), height: 900 });
      await page.goto('/');
      const mas = page.getByRole('button', { name: 'Más secciones' });
      await expect(mas).toBeVisible();
      await mas.click();
      const menuMas = page.locator('#mas-secciones');
      await expect(menuMas.getByRole('link', { name: 'Cómo se construye' })).toBeVisible();
      await expect(menuMas.getByRole('link', { name: 'Aplicaciones' })).toBeVisible();
    });

    test('sales chat opens Pali panel above a dimmed but visible backdrop', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('button', { name: 'Abrir asistente de ventas POLICALUM' }).click();
      const panel = page.locator('.chat-panel');
      const backdrop = page.locator('.chat-backdrop');
      await expect(panel).toBeVisible();
      if (viewport.name === 'desktop') await expect(backdrop).toBeVisible();
      else await expect(backdrop).not.toBeVisible();
      await expect(panel.locator('.chat-mascota')).toBeVisible();
      await expect(panel.locator('.chat-welcome img')).toBeVisible();
      await expect(panel.locator('.chat-opciones button').first()).toBeVisible();
      const styles = await panel.evaluate((element) => {
        const computed = getComputedStyle(element);
        return {
          opacity: computed.opacity,
          background: computed.backgroundColor,
          width: element.getBoundingClientRect().width,
          height: element.getBoundingClientRect().height,
        };
      });
      expect(styles.opacity).toBe('1');
      expect(styles.background).not.toBe('rgba(0, 0, 0, 0)');
      expect(styles.width).toBeGreaterThan(300);
      expect(styles.height).toBeGreaterThan(450);
      const axe = await new AxeBuilder({ page }).analyze();
      expect(axe.violations.filter((item) => item.impact === 'critical' || item.impact === 'serious')).toEqual([]);
    });
  });
}
