const scope = self.registration.scope;
const cachePrefix = 'forcebag:' + scope + ':';
const cacheName = cachePrefix + '1';
const home = new URL('./index.html', scope).href;
const shell = [
  './', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-180.png',
  'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'
].map(path => new URL(path, scope).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(shell.map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    const oldPocketIndex = 'pocket-index-' + scope + '-';
    await Promise.all(names.filter(name => name !== cacheName &&
      (name.startsWith(cachePrefix) || name.startsWith(oldPocketIndex)))
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  const url = new URL(request.url);
  url.search = '';
  if (!shell.includes(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request.mode === 'navigate' ? home : url.href);
    return cached || fetch(request);
  })());
});
