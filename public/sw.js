/* Tracy v3.0 — Lightweight PWA Service Worker (enables Download & Install) */
const CACHE = 'tracy-pwa-v3';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(['/']).catch(() => {}))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  // Always hit network live for API, admin, and non-GET requests
  if (req.method !== 'GET' || req.url.includes('/api/') || req.url.includes('/install')) {
    return;
  }
  event.respondWith(
    fetch(req).catch(() => caches.match(req).then((r) => r || caches.match('/')))
  );
});
