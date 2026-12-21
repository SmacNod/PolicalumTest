import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const publicRoutes = [
  '/envios', '/blog', '/garantia', '/faq', '/cookies', '/seguridad', '/cambios',
  '/aplicaciones/cubiertas', '/aplicaciones/cierres', '/aplicaciones/iluminacion',
];

for (const viewport of [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'desktop', width: 1440, height: 900 },
]) {
  test.describe(viewport.name + ' themed secondary pages', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
    });

    for (const theme of ['dia', 'noche']) {
      test(theme + ': secondary pages keep readable surfaces and usable layouts', async ({ page }) => {
        await page.addInitScript((mode) => localStorage.setItem('policalum-tema', mode), theme);
        for (const route of publicRoutes) {
          await page.goto(route);
          await expect(page.locator('h1')).toBeVisible();
          await expect(page.locator('.editorial-policy, .journal-experience, .faq-hero, .application-detail-hero').first()).toBeVisible();
          const overflow = await page.evaluate(() =>
            document.documentElement.scrollWidth - document.documentElement.clientWidth);
          expect(overflow, route + ' ' + theme + ' ' + viewport.name).toBeLessThanOrEqual(1);

          const lightSurfaces = await page.locator(
            '.editorial-policy-content, .editorial-policy-contact, .journal-content, .journal-empty, .faq-directory, .faq-filter-row, .faq-empty, .application-components, .application-next',
          ).evaluateAll((elements) => elements.filter((element) => {
            const style = getComputedStyle(element);
            return style.display !== 'none' &&
              style.backgroundColor === 'rgb(255, 255, 255)' &&
              document.documentElement.getAttribute('data-tema') === 'noche';
          }).map((element) => element.className));
          expect(lightSurfaces, route + ' ' + theme + ' ' + viewport.name).toEqual([]);

          await page.waitForTimeout(650);
          const result = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
          expect(result.violations, route + ' ' + theme + ' ' + viewport.name).toEqual([]);
        }
      });
    }
  });
}
