// Estante: guarda la app y las portadas para que abra sin conexión. Subir VERSION en cada cambio.
const VERSION = 'estante-v1';
const PORTADAS = 'estante-portadas';
const MAX_PORTADAS = 400;
const ARCHIVOS = ['./', './index.html', './style.css', './js/app.js', './js/datos.js', './js/fuentes.js', './manifest.webmanifest', './icon-180.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  // Solo se borran las versiones viejas de Estante: otras apps comparten el mismo dominio.
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('estante-') && k !== VERSION && k !== PORTADAS).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
async function propia(req) {
  const c = await caches.open(VERSION);
  try {
    const r = await fetch(req, { cache: 'no-cache' });
    if (r.ok) c.put(req, r.clone());
    return r;
  } catch (err) {
    const hit = await c.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' && await c.match('./index.html'));
    if (hit) return hit;
    throw err;
  }
}
async function portada(req) {
  const c = await caches.open(PORTADAS);
  const hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok || r.type === 'opaque') {
    c.put(req, r.clone()).then(async () => {
      const ks = await c.keys();
      if (ks.length > MAX_PORTADAS) await Promise.all(ks.slice(0, ks.length - MAX_PORTADAS).map((k) => c.delete(k)));
    }).catch(() => {});
  }
  return r;
}
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin === self.location.origin) e.respondWith(propia(e.request));
  else if (e.request.destination === 'image') e.respondWith(portada(e.request));
});
