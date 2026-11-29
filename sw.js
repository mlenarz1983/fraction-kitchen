/**
 * Fraction Kitchen — Zero-Maintenance Network-First Service Worker
 *
 * Shared-origin safe:
 * - Strictly isolates all cache reads and cleanup to caches prefixed with
 *   'fraction-kitchen-' so sibling apps on the same GitHub Pages origin
 *   (https://mlenarz1983.github.io/<other-repo>/) are never affected.
 * - Network-first with HTTP revalidation so installed apps receive updates
 *   automatically without reinstalling, while still launching offline.
 */

const CACHE_PREFIX = 'fraction-kitchen-';
const CACHE_NAME = `${CACHE_PREFIX}runtime-v1`;

const SHELL_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './favicon.svg',
  './favicon-32x32.png',
  './apple-touch-icon.png',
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
        Promise.all(
          keys
            .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const freshResponse = await fetch(request, { cache: 'no-cache' });
        if (freshResponse && freshResponse.ok && freshResponse.type === 'basic') {
          cache.put(request, freshResponse.clone()).catch(() => undefined);
        }
        return freshResponse;
      } catch {
        const cached = await cache.match(request, { ignoreSearch: true });
        if (cached) return cached;
        if (request.mode === 'navigate') {
          const fallback = await cache.match('./index.html', { ignoreSearch: true });
          if (fallback) return fallback;
        }
        throw new Error('Offline and no cached response available');
      }
    })()
  );
});
