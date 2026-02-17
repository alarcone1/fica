const CACHE_NAME = 'fika-puzzle-v2';
const ASSETS = [
  '/',
  '/index.html',
  '/css/styles.css',
  '/js/app.js',
  '/js/puzzle.js',
  '/js/magnetic.js',
  '/js/drag-drop.js',
  '/js/victory.js',
  '/manifest.json'
];

// Instalación: cachear assets estáticos
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Cache abierto');
        return cache.addAll(ASSETS);
      })
      .catch((err) => {
        console.error('Error al cachear:', err);
      })
  );
  self.skipWaiting();
});

// Activación: limpiar caches antiguos
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

// Fetch: estrategia Cache First, luego Network
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // Cache hit - retornar respuesta
        if (response) {
          return response;
        }
        return fetch(event.request)
          .then((networkResponse) => {
            // No cachear imágenes dinámicas o videos
            if (!event.request.url.match(/\.(jpg|jpeg|png|gif|mp4|webm)$/i)) {
              const responseToCache = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(event.request, responseToCache);
              });
            }
            return networkResponse;
          })
          .catch(() => {
            // Fallback para imágenes
            if (event.request.destination === 'image') {
              return new Response('Imagen no disponible offline');
            }
          });
      })
  );
});
