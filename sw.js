// Service worker: l'app funziona offline dopo la prima visita.
// Aumenta VERSION a ogni rilascio per forzare l'aggiornamento della cache.
const VERSION = 'aie-v3';
const CORE = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/app.js', 'js/a11y.js', 'js/content.js', 'js/exercises.js', 'js/quiz.js', 'js/viz.js', 'js/analyze.js', 'js/mydocs.js',
  'vendor/models3d.js', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Stale-while-revalidate: risposta subito dalla cache, aggiornamento in background.
  e.respondWith(caches.open(VERSION).then(async (cache) => {
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then((r) => { if (r.ok) cache.put(req, r.clone()); return r; }).catch(() => hit || cache.match('index.html'));
    return hit || net;
  }));
});
