/* Rangka aplikasi sahaja disimpan. Data pelajar (script.google.com) tidak pernah disimpan di sini. */
const NAMA = 'kehadiran-ppu-12', RANGKA = ['./', 'config.js', 'manifest.webmanifest', 'ikon/ikon-192.png', 'latar/kvas.webp'];
const LUAR = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
self.addEventListener('install', e => e.waitUntil(caches.open(NAMA).then(c => c.addAll(RANGKA)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('kehadiran-ppu-') && n !== NAMA).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !LUAR.includes(u.host))) return;
  /* Semak versi terkini setiap kali, supaya kemas kini sampai kepada semua cikgu */
  e.respondWith((u.origin === location.origin ? fetch(u.href, { cache: 'no-cache' }) : fetch(e.request)).then(r => {
    if (r.ok || r.type === 'opaque') { const s = r.clone(); e.waitUntil(caches.open(NAMA).then(c => c.put(e.request, s))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
