self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open('policalum-shell-v5');
    await cache.addAll(['/', '/manifest.webmanifest', '/policalum-192.png', '/policalum-512.png']);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name !== 'policalum-shell-v5').map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // El servidor de desarrollo sirve módulos que cambian entre compilaciones.
  if (['localhost', '127.0.0.1'].includes(url.hostname)) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/sse') || url.pathname.includes('/auth/')) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        const cache = await caches.open('policalum-shell-v5');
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
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open('policalum-shell-v5');
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        const cached = await caches.match(request);
        if (cached) return cached;
        return Response.error();
      }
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
  if (datos.type === 'SKIP_WAITING') {
    event.waitUntil(self.skipWaiting());
    return;
  }
  if (datos.tipo !== 'mostrar') return;
  event.waitUntil(mostrar(datos.title, datos.body, datos.url));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const ruta = rutaNotificacion(event.notification.data?.url);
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

function mostrar(_titulo, _cuerpo, url) {
  return self.registration.showNotification('POLICALUM ERP: nuevo aviso', {
    body: 'Hay un aviso nuevo. Abre POLICALUM para revisar los detalles autorizados.',
    tag: 'policalum-' + Date.now(),
    icon: '/policalum-512.png',
    badge: '/policalum-192.png',
    data: { url: rutaNotificacion(url) },
    silent: false,
    vibrate: [180, 80, 180],
  });
}

function rutaNotificacion(valor) {
  if (typeof valor !== 'string' || !valor.startsWith('/')) return '/modules/notificaciones';
  const destino = new URL(valor, self.location.origin);
  return destino.origin === self.location.origin ? `${destino.pathname}${destino.search}${destino.hash}` : '/modules/notificaciones';
}
