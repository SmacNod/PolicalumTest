import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const rutas = ['/cuenta', '/calculadora', '/proceso'];

for (const viewport of [
  { name: 'mobile', width: 320, height: 760 },
  { name: 'desktop', width: 1440, height: 1000 },
]) {
  test.describe(viewport.name, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
    });

    for (const tema of ['dia', 'noche']) {
      test(`${tema}: no critical serious accessibility violations`, async ({ page }) => {
        await page.addInitScript((modo) => {
          localStorage.setItem('policalum-tema', modo);
        }, tema);
        for (const ruta of rutas) {
          await page.goto(ruta);
          await page.locator('h1').waitFor();
          await page.waitForTimeout(600);
          const resultados = await new AxeBuilder({ page }).analyze();
          const bloqueantes = resultados.violations.filter(
            (violacion) => violacion.impact === 'critical' || violacion.impact === 'serious',
          );
          expect(bloqueantes, `${ruta} ${tema} ${viewport.name}`).toEqual([]);
        }
      });
    }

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

    test('application numbers change the home stage without navigating', async ({ page }) => {
      await page.goto('/');
      const url = page.url();
      const tabs = page.locator('.application-tab');
      await tabs.nth(2).click();
      await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true');
      await expect(page.locator('.application-controls')).toContainText('03 / 04');
      await expect(page.locator('.application-caption h3')).toContainText('Perfiles de unión');
      await expect(page).toHaveURL(url);
    });

    test('repeated SPA navigation cleans motion and preserves route content', async ({ page }) => {
      const errores: string[] = [];
      page.on('pageerror', (error) => errores.push(error.message));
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
      await page.locator('#checkout-documento').fill('12345678');
      await page.getByRole('button', { name: /Continuar al entrega/i }).click();
      await expect(page.getByRole('heading', { name: 'Entrega' })).toBeVisible();
      await page.getByRole('button', { name: /Continuar al pago/i }).click();
      await expect(page.getByRole('heading', { name: /Pago completo/ })).toBeVisible();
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
  });
}
