/*
 * CultivaCódigo — Service Worker (PWA / offline).
 * - Precarga el shell de la app.
 * - Navegación: red primero (para recibir versiones nuevas) con respaldo en caché.
 * - Estáticos: caché primero con actualización en segundo plano.
 * - La API (/api/) nunca se cachea.
 */
const VERSION = 'cultivacodigo-v10';
const RECURSOS = [
  './',
  './index.html',
  './css/tokens.css',
  './css/base.css',
  './css/layout.css',
  './css/components.css',
  './css/views.css',
  './css/responsive.css',
  './js/core/interpreter.js',
  './js/core/storage.js',
  './js/core/revisor.js',
  './js/core/backup.js',
  './js/core/api.js',
  './js/game/levels.js',
  './js/game/farm.js',
  './js/game/progression.js',
  './js/game/worlds.js',
  './js/game/world.js',
  './js/ui/highlight.js',
  './js/ui/editor.js',
  './js/ui/granja.js',
  './js/ui/sonido.js',
  './js/ui/mapa.js',
  './js/ui/insignias.js',
  './js/ui/auth.js',
  './js/ui/datos.js',
  './js/ui/pwa.js',
  './js/ui/app.js',
  './manifest.webmanifest',
  './icons/favicon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(RECURSOS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((c) => c !== VERSION).map((c) => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

async function redPrimeroNavegacion(request) {
  try {
    const respuesta = await fetch(request);
    const cache = await caches.open(VERSION);
    cache.put('./index.html', respuesta.clone());
    return respuesta;
  } catch (error) {
    const cache = await caches.open(VERSION);
    return (await cache.match('./index.html')) || (await cache.match('./')) || Response.error();
  }
}

function cachePrimeroConRed(request) {
  return caches.match(request, { ignoreSearch: true }).then((guardada) => {
    const desdeRed = fetch(request).then((respuesta) => {
      if (respuesta && respuesta.ok && respuesta.type === 'basic') {
        caches.open(VERSION).then((cache) => cache.put(request, respuesta.clone()));
      }
      return respuesta;
    }).catch(() => guardada || Response.error());
    return guardada || desdeRed;
  });
}

self.addEventListener('fetch', (evento) => {
  const { request } = evento;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/api/')) return;

  if (request.mode === 'navigate') {
    evento.respondWith(redPrimeroNavegacion(request));
    return;
  }
  evento.respondWith(cachePrimeroConRed(request));
});
