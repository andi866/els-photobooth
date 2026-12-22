/* Service worker ELS Photobooth: aplikasi terpasang + tetap jalan saat internet putus-sambung.
   - Halaman (HTML): jaringan dulu (maks. 3 dtk), cadangan dari cache → selalu versi terbaru tanpa menunggu lama.
   - JS/CSS/gambar berversi (?v=…): langsung dari cache (berkas tak pernah berubah untuk versi yang sama) → buka instan di iOS/Android.
   - Font, pustaka QR & model AI latar (besar): cache dulu → cepat & hemat kuota. */
const VER = 'elsbooth-v17b';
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
      // respons "opaque" (dari muatan no-cors, mis. di worker) tidak bisa dipakai permintaan CORS → ambil ulang
      if (hit && !(hit.type === 'opaque' && req.mode === 'cors')) return hit;
      const res = await fetch(req);
      if (res.ok || (res.type === 'opaque' && !hit)) c.put(req, res.clone());
      return res;
    }));
    return;
  }
  if (new URL(url).origin !== self.location.origin) return; // server QR (Apps Script) tidak di-cache
  const put = res => { if (res.ok) { const cp = res.clone(); caches.open(VER).then(c => c.put(req, cp)); } return res; };
  const fromCache = () => caches.match(req).then(r => r || caches.match(req, { ignoreSearch: true }));
  if (/[?&]v=/.test(url) || /\/assets\//.test(url)) { // berkas berversi: cache dulu
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(put)));
    return;
  }
  // halaman: jaringan dulu dengan batas waktu, lalu cache
  e.respondWith(new Promise(resolve => {
    let done = false;
    const timer = setTimeout(() => fromCache().then(r => { if (r && !done) { done = true; resolve(r); } }), 3000);
    fetch(req.mode === 'navigate' ? new Request(url, { cache: 'no-cache', credentials: 'same-origin' }) : req, { cache: 'no-cache' }).then(put).then(res => { clearTimeout(timer); if (!done) { done = true; resolve(res); } })
      .catch(() => { clearTimeout(timer); fromCache().then(r => { if (!done) { done = true; resolve(r || Response.error()); } }); });
  }));
});
