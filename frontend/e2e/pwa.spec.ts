import { expect, test } from '@playwright/test';
import { mockBackend } from './helpers/auth';

test.beforeEach(async ({ page }) => {
  await mockBackend(page);
});

test('registers PWA assets, reopens offline and never caches API responses', async ({ page, context }) => {
  await page.goto('/login');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload({ waitUntil: 'networkidle' });

  const manifest = await page.request.get('/manifest.webmanifest');
  const worker = await page.request.get('/sw.js');
  expect(manifest.ok()).toBe(true);
  expect(worker.ok()).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();

  const cachedPrivateUrls = await page.evaluate(async () => {
    const urls = [];
    for (const cacheName of await caches.keys()) {
      const requests = await (await caches.open(cacheName)).keys();
      urls.push(...requests.map((request) => request.url).filter((url) => {
        const path = new URL(url).pathname;
        return path.startsWith('/api/') || path.startsWith('/sse');
      }));
    }
    return urls;
  });
  expect(cachedPrivateUrls).toEqual([]);
});
