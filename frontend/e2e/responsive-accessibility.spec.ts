import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { loginAs, mockBackend } from './helpers/auth';

test.beforeEach(async ({ page }) => {
  await mockBackend(page);
});

test('login has no critical accessibility violations', async ({ page }) => {
  await page.goto('/login');
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((item) => item.impact === 'critical' || item.impact === 'serious')).toEqual([]);
});

test('authenticated shell and notifications have no critical violations', async ({ page }) => {
  const eventUrls: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/canal-web/eventos')) eventUrls.push(request.url());
  });
  await loginAs(page, 'ROLE_ADMIN');
  await page.goto('/modules/notificaciones');
  await expect(page.getByRole('heading', { name: 'Notificaciones' })).toBeVisible();

  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((item) => item.impact === 'critical' || item.impact === 'serious')).toEqual([]);
  expect(eventUrls.some((url) => url.includes('access_token'))).toBe(false);
});

test('login and POS do not create global horizontal overflow', async ({ page }) => {
  await page.goto('/login');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(2);

  await loginAs(page, 'ROLE_ADMIN');
  await page.goto('/ventas/pos');
  await expect(page.locator('#pos-inicio')).toBeVisible();
  expect(await page.evaluate(() => Math.max(
    document.documentElement.scrollWidth - document.documentElement.clientWidth,
    document.body.scrollWidth - document.documentElement.clientWidth,
  ))).toBeLessThanOrEqual(2);
});
