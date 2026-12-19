/* Pengaturan & penyimpanan lokal (localStorage + IndexedDB) */
(function () {
  const KEY = 'elspb-settings';
  // Server QR bawaan (Google Apps Script ELS Photobooth). Tanpa kunci upload tetap jalan (dibatasi per jam);
  // kunci opsional (link setup …/#kunci=XXXX atau menu ⚙) membuat kiosk bebas batas.
  const DEFAULT_GAS_URL = 'https://script.google.com/macros/s/AKfycbwbgbBFwdQ31LdVahkoiEusdzzKhQQTJVc5Rtv03khJabP7EbyemoeYBSK5sGAEQO5yIg/exec';
  const DEFAULTS = {
    gasUrl: DEFAULT_GAS_URL,
    downloadPage: 'https://andi866.github.io/els-photobooth/d.html', // halaman yang dibuka saat QR di-scan
    uploadKey: '',
    brand: 'ELS',
    title: 'Photobooth',
    footer: 'Terima kasih sudah berkunjung!',
    hashtag: '#MomenDiELS',
    promoTitle: '',        // frame Promo ELS.ID (kosong = teks umum)
    promoSub: '',
    cameraId: '',
    resolution: 'max',     // 'max' = resolusi tertinggi yang didukung kamera
    quality: '2k',         // kualitas ekspor bawaan: hd | fhd | 2k | 4k
    askQuality: true,      // tampilkan pilihan kualitas setiap ekspor
    live: true,            // rekam Live Foto selama hitung mundur
    mode: 'photo',         // 'photo' | 'boomerang'
    countdown: 3,
    resetSeconds: 90,
    mirror: true,
    sound: true,
    maskMode: 'auto',
    pin: '1234',
    logo: '' // data URL PNG
  };

  function load() {
    try { return Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { return Object.assign({}, DEFAULTS); }
  }
  const settings = load();
  if (!settings.gasUrl) settings.gasUrl = DEFAULT_GAS_URL;
  // v6: pakai resolusi maksimal kamera (pengaturan lama 1920×1080 dinaikkan sekali)
  if ((settings.ver || 0) < 6) { if (settings.resolution === '1920x1080') settings.resolution = 'max'; settings.ver = 6; }
  // v10: kualitas ekspor HD/FHD/2K/4K (dulu 'cam' / 'std')
  if ((settings.ver || 0) < 10) { settings.quality = settings.quality === 'std' ? 'fhd' : '2k'; settings.askQuality = true; settings.ver = 10; }

  /* Link setup sekali pakai: #kunci=XXXX → simpan kunci lalu hapus dari alamat */
  let keyFromLink = false;
  const m = location.hash.match(/(?:^#|&)kunci=([\w-]{8,64})/);
  if (m) {
    settings.uploadKey = m[1]; keyFromLink = true;
    try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) { /* abaikan */ }
    history.replaceState(null, '', location.pathname + location.search);
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(settings)); return true; }
    catch (e) { console.warn('Gagal simpan pengaturan', e); return false; }
  }

  /* ---------- IndexedDB sederhana untuk latar kustom ---------- */
  const DB_NAME = 'elspb', STORE = 'backgrounds';
  function openDb() {
    return new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('IndexedDB tidak tersedia'));
      const r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function tx(mode, fn) {
    const db = await openDb();
    return new Promise((res, rej) => {
      const t = db.transaction(STORE, mode);
      const out = fn(t.objectStore(STORE));
      t.oncomplete = () => res(out && out.result !== undefined ? out.result : out);
      t.onerror = () => rej(t.error);
    });
  }
  const bgStore = {
    all: () => tx('readonly', s => s.getAll()).catch(() => []),
    put: item => tx('readwrite', s => s.put(item)),
    remove: id => tx('readwrite', s => s.delete(id))
  };

  /* Perkecil gambar dari File -> data URL */
  function fileToDataUrl(file, maxSize, type, quality) {
    return new Promise((res, rej) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const s = Math.min(1, maxSize / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res(c.toDataURL(type || 'image/jpeg', quality || 0.9));
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Gambar tidak bisa dibaca')); };
      img.src = url;
    });
  }

  function loadImage(src) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = rej;
      img.src = src;
    });
  }

  window.PB = window.PB || {};
  Object.assign(window.PB, { settings, saveSettings: save, DEFAULTS, keyFromLink, bgStore, fileToDataUrl, loadImage });
})();
