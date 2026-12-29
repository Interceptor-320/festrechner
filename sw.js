'use strict';
// Bump VERSION whenever any file in the app shell changes.
const VERSION = '1';
const PREFIX = 'wenns-festrechner:' + self.registration.scope + ':';
const CACHE = PREFIX + VERSION;
const SHELL = ['./', './index.html', './pwa.js', './manifest.webmanifest', './apple-touch-icon.png', './icon-192.png', './icon-512.png'];
const urlFor = path => new URL(path, self.registration.scope).href;
self.addEventListener('install', event => {
  // Activation waits for the previous version to close; no reload during an order.
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL.map(urlFor))));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
    if (request.mode === 'navigate') {
      const target = new URL(request.url);
      if (target.pathname === new URL(self.registration.scope).pathname ||
          target.pathname === new URL('./index.html', self.registration.scope).pathname) {
        return await cache.match(urlFor('./index.html')) || fetch(request);
      }
    }
    return fetch(request);
  })());
});
self.addEventListener('message', event => {
  if (!event.data || event.data.type !== 'CHECK_OFFLINE' || !event.ports[0]) return;
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const results = await Promise.all(SHELL.map(path => cache.match(urlFor(path))));
    event.ports[0].postMessage({ready: results.every(Boolean)});
  })());
});
