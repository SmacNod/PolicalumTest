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

test('authenticated shell owns its viewport and keeps navigation fixed to the edge', async ({ page }) => {
  await loginAs(page, 'ROLE_ADMIN');
  await page.goto('/modules/turnos-caja');
  await expect(page.locator('.caja-pagina')).toBeVisible();

  const metrics = await page.evaluate(() => {
    const shell = document.querySelector('.app-shell') as HTMLElement;
    const sidebar = document.querySelector('.app-sidebar') as HTMLElement;
    const nav = sidebar.querySelector('.sidebar-scroll') as HTMLElement;
    const footer = sidebar.querySelector('.sidebar-footer') as HTMLElement;
    const main = document.querySelector('.app-main') as HTMLElement;
    const content = document.querySelector('.app-content') as HTMLElement;
    return {
      viewport: innerWidth,
      shellHeight: shell.getBoundingClientRect().height,
      viewportHeight: innerHeight,
      sidebarHeight: sidebar.getBoundingClientRect().height,
      sidebarBottom: sidebar.getBoundingClientRect().bottom,
      sidebarWidth: sidebar.getBoundingClientRect().width,
      navOverflow: getComputedStyle(nav).overflowY,
      contentOverflow: getComputedStyle(content).overflowY,
      mainWidth: main.getBoundingClientRect().width,
      footerBottom: footer.getBoundingClientRect().bottom,
      horizontalOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });

  expect(metrics.horizontalOverflow).toBeLessThanOrEqual(2);
  expect(metrics.shellHeight).toBe(metrics.viewportHeight);
  expect(metrics.sidebarHeight).toBe(metrics.viewportHeight);
  expect(metrics.sidebarBottom).toBe(metrics.viewportHeight);
  expect(metrics.footerBottom).toBeLessThanOrEqual(metrics.viewportHeight);
  expect(metrics.navOverflow).toBe('auto');
  expect(metrics.contentOverflow).toBe('auto');
  if (metrics.viewport > 1024) {
    expect(metrics.sidebarWidth).toBe(260);
    expect(metrics.mainWidth).toBe(metrics.viewport - 260);
  } else {
    expect(metrics.mainWidth).toBe(metrics.viewport);
  }
});

test('collapsed sidebar keeps high-contrast rail icons and a dark footer', async ({ page }) => {
  test.skip(page.viewportSize()!.width <= 1024, 'El rail contraído solo existe en escritorio.');
  await loginAs(page, 'ROLE_ADMIN');
  await page.goto('/modules/turnos-caja');
  await page.locator('.sidebar-menu-trigger').click();

  const contrast = await page.evaluate(() => {
    const sidebar = document.querySelector('.app-sidebar') as HTMLElement;
    const icon = sidebar.querySelector('.nav-link app-icon') as HTMLElement;
    const footer = sidebar.querySelector('.sidebar-footer') as HTMLElement;
    const install = sidebar.querySelector('.install-button') as HTMLElement | null;
    return {
      icon: getComputedStyle(icon).color,
      footer: getComputedStyle(footer).backgroundColor,
      install: install ? getComputedStyle(install).backgroundColor : null,
    };
  });

  expect(contrast.icon).not.toBe('rgb(146, 159, 178)');
  expect(contrast.footer).toBe('rgb(16, 24, 39)');
  if (contrast.install) {
    expect(contrast.install).not.toBe('rgb(255, 255, 255)');
  }
});
