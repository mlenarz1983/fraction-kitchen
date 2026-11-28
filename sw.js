/**
 * Fraction Kitchen — Zero-Maintenance Network-First Service Worker
 *
 * Strategy:
 * - Always tries network first (revalidating past GitHub Pages' 10-min HTTP cache)
 *   so phones & tablets receive every new deploy automatically without reinstalling.
 * - Keeps a fresh offline fallback cache so the installed WebAPK still launches offline.
 * - Immediately activates new versions via skipWaiting() + clients.claim().
 */

const CACHE_NAME = 'fraction-kitchen-runtime-v1';

const SHELL_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './favicon.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './src/app.js',
  './src/catalog.js',
  './src/generator.js',
  './src/input.js',
  './src/math.js',
  './src/showWork.js',
  './src/state.js',
  './src/visuals.js',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.all(
          SHELL_ASSETS.map((url) =>
            cache.add(new Request(url, { cache: 'no-cache' })).catch(() => undefined)
          )
        )
      )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Only intercept same-origin requests within our app scope
  if (url.origin !== self.location.origin) return;

  // Network-first with HTTP revalidation; fall back to cache when offline
  event.respondWith(
    (async () => {
      try {
        const freshResponse = await fetch(request, { cache: 'no-cache' });
        if (freshResponse && freshResponse.ok && freshResponse.type === 'basic') {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, freshResponse.clone()).catch(() => undefined);
        }
        return freshResponse;
      } catch {
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) return cached;
        if (request.mode === 'navigate') {
          const fallback = await caches.match('./index.html', { ignoreSearch: true });
          if (fallback) return fallback;
        }
        throw new Error('Offline and no cached response available');
      }
    })()
  );
});
