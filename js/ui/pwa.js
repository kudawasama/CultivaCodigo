/*
 * CultivaCódigo — Registro del Service Worker (PWA / offline).
 * Solo se registra en https o localhost (no en file://).
 */
(function () {
  'use strict';

  if (!('serviceWorker' in navigator)) return;
  const seguro = location.protocol === 'https:'
    || location.hostname === 'localhost'
    || location.hostname === '127.0.0.1';
  if (!seguro) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Sin service worker la app sigue funcionando (modo normal).
    });
  });
})();
