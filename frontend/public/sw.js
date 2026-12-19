self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open('policalum-shell-v2');
    await cache.addAll(['/', '/manifest.webmanifest', '/POLICALUM.png']);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name !== 'policalum-shell-v2').map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        const cache = await caches.open('policalum-shell-v2');
        await cache.put('/', response.clone());
        return response;
      } catch {
        const cached = await caches.match('/');
        return cached || new Response('Sin conexión. Vuelve a abrir POLICALUM cuando recuperes internet.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      }
    })());
    return;
  }

  if (['style', 'script', 'image', 'font'].includes(request.destination)) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) {
        const cache = await caches.open('policalum-shell-v2');
        await cache.put(request, response.clone());
      }
      return response;
    })());
  }
});

self.addEventListener('push', (event) => {
  let datos = { title: 'POLICALUM', body: 'Tienes un aviso nuevo.', url: '/modules/notificaciones' };
  try {
    datos = { ...datos, ...(event.data ? event.data.json() : {}) };
  } catch (error) {
    datos.body = event.data ? event.data.text() : datos.body;
  }
  event.waitUntil(mostrar(datos.title, datos.body, datos.url));
});

self.addEventListener('message', (event) => {
  const datos = event.data || {};
  if (datos.tipo !== 'mostrar') return;
  event.waitUntil(mostrar(datos.title, datos.body, datos.url));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const ruta = event.notification.data && event.notification.data.url ? event.notification.data.url : '/modules/notificaciones';
  const destino = new URL(ruta, self.location.origin).href;
  event.waitUntil((async () => {
    const abiertas = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const ventana of abiertas) {
      await ventana.focus();
      ventana.postMessage({ tipo: 'abrir', url: ruta });
      return;
    }
    await clients.openWindow(destino);
  })());
});

function mostrar(titulo, cuerpo, url) {
  return self.registration.showNotification(titulo || 'POLICALUM', {
    body: cuerpo || 'Tienes un aviso nuevo.',
    tag: 'policalum-' + Date.now(),
    icon: '/POLICALUM.png',
    badge: '/POLICALUM.png',
    data: { url: url || '/modules/notificaciones' },
    silent: false,
    vibrate: [180, 80, 180],
  });
}
