/* ==========================================================================
   Carmaikel Fitness · Service Worker
   Guarda la app en el móvil para que funcione SIN CONEXIÓN en el gimnasio.
   ⚠️ Sube VERSION cada vez que cambies cualquier archivo de la app.
   ========================================================================== */
const VERSION = 'gm-v0.9.0';
const MUSIC_CACHE = 'gm-music-v1'; // separada: no se borra al actualizar la app
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/data.js',
  './js/store.js',
  './js/coach.js',
  './js/charts.js',
  './js/anim.js',
  './js/theme.js',
  './js/pwa.js',
  './js/health.js',
  './js/music.js',
  './js/playlists.js',
  './js/applemusic.js',
  './js/app.js',
  './img/coach.jpg',
  './fonts/barlow-latin-400-normal.woff2',
  './fonts/barlow-latin-500-normal.woff2',
  './fonts/barlow-latin-600-normal.woff2',
  './fonts/barlow-latin-700-normal.woff2',
  './fonts/barlow-condensed-latin-600-normal.woff2',
  './fonts/barlow-condensed-latin-700-normal.woff2',
  './fonts/barlow-condensed-latin-800-italic.woff2',
  './icons/favicon-32.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(VERSION).then(cache => cache.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' }))))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== MUSIC_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* La app pide activar la nueva versión cuando el usuario pulsa "Actualizar" */
self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

/* Caché primero: la app arranca al instante y sin cobertura.
   Las actualizaciones llegan instalando un SW con nueva VERSION. */
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (new URL(req.url).pathname.includes('/music/')) { event.respondWith(musicResponse(req)); return; }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(cached => {
      if (cached) return cached;
      return fetch(req)
        .then(res => {
          if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
          return res;
        })
        .catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
    })
  );
});

/* Música: se guarda completa la primera vez y se sirve por rangos (el audio
   pide trozos con «Range» y la caché solo guarda respuestas completas). */
async function musicResponse(req) {
  const cache = await caches.open(MUSIC_CACHE);
  let res = await cache.match(req.url);
  if (!res) {
    try {
      res = await fetch(req.url);
    } catch (e) {
      return new Response('', { status: 503, statusText: 'Sin conexión' });
    }
    if (res.status !== 200) return res;
    await cache.put(req.url, res.clone());
  }
  const range = req.headers.get('range');
  if (!range) return res;
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  const size = buf.byteLength;
  let start = m[1] ? Number(m[1]) : 0;
  let end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (!m[1] && m[2]) { start = Math.max(0, size - Number(m[2])); end = size - 1; }
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes'
    }
  });
}
