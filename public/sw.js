const BASE_PATH = '__BASE_PATH__';
const PRECACHE_URLS = __PRECACHE_URLS__;
const CACHE_VERSION = '__BUILD_VERSION__';
const CACHE_NAME = `tiempo-xiviot-${CACHE_VERSION}`;

const EXCLUDED_HOSTS = [
  'api.open-meteo.com',
  'geocoding-api.open-meteo.com',
  'api.bigdatacloud.net',
  'nominatim.openstreetmap.org',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        await Promise.allSettled(
          PRECACHE_URLS.map(async (url) => {
            try {
              const response = await fetch(url, {cache: 'reload'});
              if (response.ok) {
                await cache.put(url, response);
              }
            } catch {
              // Ignore individual precache miss during dev or partial offline
            }
          }),
        );
      })
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('tiempo-xiviot-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function shouldExcludeRequest(url) {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return true;
  }
  if (EXCLUDED_HOSTS.includes(url.hostname)) {
    return true;
  }
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.includes('/@vite') ||
    url.pathname.includes('/@react-refresh') ||
    url.pathname.includes('/node_modules/') ||
    url.searchParams.has('t')
  ) {
    return true;
  }
  return false;
}

self.addEventListener('fetch', (event) => {
  const {request} = event;
  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);
  if (shouldExcludeRequest(url)) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, copy);
            });
          }
          return networkResponse;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          return (
            (await cache.match(request)) ||
            (await cache.match(`${BASE_PATH}index.html`)) ||
            (await cache.match(BASE_PATH)) ||
            Response.error()
          );
        }),
    );
    return;
  }

  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cachedResponse = await cache.match(request);
      const networkPromise = fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        })
        .catch(() => cachedResponse);

      return cachedResponse || networkPromise;
    }),
  );
});
