const CACHE_NAME = 'bb-v162';
const ASSETS = [
  './',
  './index.html',
  './guide.html',
  './guide.js',
  './styles.css',
  './app.js',
  './budget-core.js',
  './bb-database.js',
  './catalog-state.js',
  './collection-core.js',
  './collection-store.js',
  './collection-lock.js',
  './collection-photo.js',
  './collection-ui.js',
  './collection-worker.js',
  './manifest.json',
  './LICENSE.md',
  './README.md',
  './icon-192.png',
  './icon-512.png',
  './circular-badge-192.png'
];

// 1. Pre-cache core app files on install
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// 2. Delete old caches when you bump CACHE_NAME
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// 3. Serve from cache first for app files; network-only for live spot APIs
self.addEventListener('fetch', (e) => {
  if (!e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((cached) => {
      return cached || fetch(e.request);
    })
  );
});
