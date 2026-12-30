// ====================== CACHE NAME ======================
const CACHE_NAME = 'brawl-arena-v1';

// ====================== ASSETS ======================
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png'
];

// ====================== INSTALL ======================
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS).catch(err => {
        console.warn('Einige Assets konnten nicht gecacht werden:', err);
      }))
      .then(() => self.skipWaiting())
  );
});

// ====================== ACTIVATE ======================
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME)
            .map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// ====================== FETCH ======================
self.addEventListener('fetch', event => {
  const req = event.request;

  // Nur GET-Anfragen cachen
  if (req.method !== 'GET') return;

  // Navigation requests: Network first, fallback to cache
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Andere Requests: Cache first, fallback to network
  event.respondWith(
    caches.match(req).then(cached => {
      if (cached) return cached;
      return fetch(req).then(res => {
        // Nur erfolgreiche Antworten cachen
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => {
        // Offline-Fallback für Bilder
        if (req.destination === 'image') {
          return caches.match('./icon.svg');
        }
      });
    })
  );
});
