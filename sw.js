const prefix = 'pocket-index-' + self.registration.scope + '-';
const version = prefix + '1';
const assets = [
  './index.html', './style.css', './app.js', './routines.mjs', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './touch.png'
].map(path => new URL(path, self.registration.scope).href);
const home = assets[0];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(assets)));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== version) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate') {
    event.respondWith(caches.open(version).then(cache => cache.match(home)).then(cached => cached ?? fetch(request)));
  } else if (assets.includes(request.url)) {
    event.respondWith(caches.open(version).then(cache => cache.match(request)).then(cached => cached ?? fetch(request)));
  }
});
