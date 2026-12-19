// Service worker Suite CDOM
// Quando pubblichi una nuova versione della suite, cambia il numero qui sotto (v1 -> v2 ...)
const CACHE = 'suite-cdom-v10';

const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/icons/favicon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Le funzioni del server (es. /api/keepalive) non vanno mai in cache
  if (url.origin === self.location.origin && url.pathname.startsWith('/api/')) return;

  // Pagina principale: prima la rete (così vedi sempre l'ultima versione), se sei offline usa la copia salvata
  if (req.mode === 'navigate') {
    const isApp = url.origin === self.location.origin && (url.pathname === '/' || url.pathname === '/index.html');
    event.respondWith(
      fetch(req)
        .then((res) => {
          // salvo per l'uso offline solo la pagina dell'app arrivata correttamente (mai pagine di errore)
          if (isApp && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('/index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Tutto il resto (icone, librerie Excel/PDF/ZIP, grafica): copia salvata subito, aggiornata in background
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && (res.ok || res.type === 'opaque')) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
