/* Service worker ELS Photobooth: aplikasi terpasang + tetap jalan saat internet putus-sambung.
   - File aplikasi (HTML/JS/CSS): ambil dari jaringan dulu (selalu versi terbaru), cadangan dari cache.
   - Font, pustaka QR & model AI latar (besar): cache dulu → cepat & hemat kuota. */
const VER = 'elsbooth-v6';
const SHELL = ['./', './index.html', './manifest.webmanifest', './assets/icon-192.png', './assets/icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER && k !== 'elsbooth-cdn').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const CDN = /^(https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|storage\.googleapis\.com\/mediapipe-models))/;
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = req.url;
  if (CDN.test(url)) {
    e.respondWith(caches.open('elsbooth-cdn').then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }));
    return;
  }
  if (new URL(url).origin !== self.location.origin) return; // server QR (Apps Script) tidak di-cache
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(VER).then(c => c.put(req, cp)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: false }).then(r => r || caches.match(req, { ignoreSearch: true }))));
});
