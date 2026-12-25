/* Weather-Cast service worker. __VERSION__ and __PRECACHE__ are filled in by the build (see tools/vite-plugins.ts). */
const APP_CACHE = 'wc-app-__VERSION__';
const CDN_CACHE = 'wc-cdn-v1';
const PRECACHE = __PRECACHE__;
// Fonts and pinned globe files never change. Weather API calls are deliberately not cached here:
// their URLs contain the API key, and the app keeps the last weather itself.
const CDN_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(APP_CACHE).then((cache) => cache.addAll(PRECACHE)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('wc-') && k !== APP_CACHE && k !== CDN_CACHE).map((k) => caches.delete(k))),
    ),
  );
});

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  // The host answers unknown paths with the HTML page — never store that as a script.
  const isPage = (response.headers.get('content-type') || '').includes('text/html');
  if (response.ok && !isPage) await cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (request.mode === 'navigate' && url.origin === self.location.origin) {
    // Always the newest version when online; the saved app when offline.
    event.respondWith(fetch(request).catch(async () => (await caches.match('/', { cacheName: APP_CACHE })) || Response.error()));
  } else if (url.origin === self.location.origin && url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirst(request, APP_CACHE));
  } else if (CDN_HOSTS.includes(url.hostname)) {
    event.respondWith(cacheFirst(request, CDN_CACHE));
  }
});
