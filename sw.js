// Network first, cache as the offline fallback, so updates show up when online.
const CACHE = 'stats-lab-v1';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const FONTS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('stats-lab-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const origin = new URL(e.request.url).origin;
  if (e.request.method !== 'GET' || (origin !== location.origin && !FONTS.includes(origin))) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request);
      if (res.ok || res.type === 'opaque') e.waitUntil(cache.put(e.request, res.clone()));
      return res;
    } catch (err) {
      return (await cache.match(e.request)) || (e.request.mode === 'navigate' && await cache.match('./')) || Response.error();
    }
  })());
});
