/* Adivina la Palabra — service worker mínimo (offline).
   Precache del shell, las fuentes y el diccionario de 5 letras; resto:
   cache-first con revalidación cuando hay red. Las rutas son relativas
   al propio sw.js (new URL(rel, self.location.href)) para que el precache
   funcione bajo cualquier base de despliegue. */
const CACHE_NAME = 'adivina-v5';
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon.svg',
  './fonts/fredoka-latin.woff2',
  './fonts/nunito-latin.woff2',
  './dict/valid-5.json',
].map((rel) => new URL(rel, self.location.href).href);
const INDEX_URL = new URL('./index.html', self.location.href).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  event.respondWith(
    (async () => {
      const cached = await caches.match(request, { ignoreSearch: true });

      if (request.mode === 'navigate') {
        try {
          const network = await fetch(request);
          const cache = await caches.open(CACHE_NAME);
          cache.put(INDEX_URL, network.clone());
          return network;
        } catch {
          return cached || caches.match(INDEX_URL);
        }
      }

      if (cached) {
        // Revalidar en segundo plano para la próxima visita.
        fetch(request)
          .then(async (network) => {
            if (network && (network.ok || network.type === 'opaque')) {
              const cache = await caches.open(CACHE_NAME);
              cache.put(request, network.clone());
            }
          })
          .catch(() => undefined);
        return cached;
      }

      try {
        const network = await fetch(request);
        if (network && (network.ok || network.type === 'opaque')) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, network.clone());
        }
        return network;
      } catch {
        return cached;
      }
    })(),
  );
});
