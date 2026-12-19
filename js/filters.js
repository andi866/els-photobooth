/* Filter warna ala aplikasi video pendek (TikTok/IG) — rancangan sendiri.
   Diproses per piksel (tabel LUT + saturasi + split-tone), TIDAK memakai ctx.filter
   sehingga hasilnya sama di iPhone/iPad (Safari), Android, dan PC.
   PB.filterImage(img, id, kekuatan 0..1) → kanvas (di-cache per gambar). */
(function () {
  const PB = window.PB = window.PB || {};

  PB.FILTER_CATS = [['all', 'Semua'], ['potret', '✨ Potret'], ['vibes', '🌅 Vibes'], ['retro', '🎞️ Retro'], ['mono', '🖤 Mono']];

  /* exp: terang · con: kontras · sat: saturasi · temp: hangat(+)/dingin(−) · tint: magenta(+)/hijau(−)
     fade: angkat hitam · sh: angkat bayangan · hi: redam sorotan · gray: hitam-putih
     split: { sh:[r,g,b], hi:[r,g,b] } warna bayangan/sorotan · vig: vinyet · glow: pendar · grain: butiran */
  const FILTERS = [
    { id: 'normal', name: 'Normal', cat: 'potret', r: {} },
    { id: 'natural', name: 'Natural', cat: 'potret', r: { exp: 1.03, con: 1.05, sat: 1.06, sh: .12 } },
    { id: 'bright', name: 'Cerah', cat: 'potret', r: { exp: 1.07, con: 1.05, sat: 1.12, sh: .1 } },
    { id: 'glowing', name: 'Glowing', cat: 'potret', r: { exp: 1.1, con: .93, sat: .92, sh: .2, hi: .15, temp: -.08, tint: .12, glow: .3 } },
    { id: 'soft', name: 'Lembut', cat: 'potret', r: { exp: 1.08, con: .88, sat: .95, fade: .12, glow: .15 } },
    { id: 'seoul', name: 'Seoul Soft', cat: 'potret', r: { exp: 1.1, con: .9, sat: .85, temp: -.2, fade: .1, sh: .15, glow: .2 } },
    { id: 'peach', name: 'Peach', cat: 'potret', r: { exp: 1.05, con: .95, sat: 1.05, temp: .32, tint: .12, split: { hi: [12, 5, -4], sh: [5, 0, -2] } } },
    { id: 'rosy', name: 'Merona', cat: 'potret', r: { exp: 1.05, sat: 1.08, temp: .1, tint: .35, sh: .1, glow: .12 } },
    { id: 'porcelain', name: 'Porselen', cat: 'potret', r: { exp: 1.12, con: .92, sat: .78, temp: -.12, tint: .08, hi: .1, sh: .2 } },

    { id: 'warm', name: 'Hangat', cat: 'vibes', r: { exp: 1.03, sat: 1.15, temp: .4 } },
    { id: 'cool', name: 'Sejuk', cat: 'vibes', r: { exp: 1.04, con: 1.02, temp: -.4 } },
    { id: 'golden', name: 'Golden Hour', cat: 'vibes', r: { temp: .55, tint: .05, sat: 1.2, con: 1.05, split: { hi: [18, 8, -10] }, glow: .2, vig: .2 } },
    { id: 'teal', name: 'Teal & Oranye', cat: 'vibes', r: { con: 1.12, sat: 1.1, split: { sh: [-16, 6, 20], hi: [18, 6, -14] } } },
    { id: 'moody', name: 'Moody', cat: 'vibes', r: { exp: .94, con: 1.1, sat: .72, temp: -.1, fade: .08, vig: .35, split: { sh: [-4, 4, 10] } } },
    { id: 'senja', name: 'Senja', cat: 'vibes', r: { temp: .45, tint: .25, sat: 1.15, split: { hi: [20, 2, -6], sh: [8, -4, 6] }, vig: .15 } },
    { id: 'pantai', name: 'Pantai', cat: 'vibes', r: { exp: 1.06, con: 1.04, temp: -.15, tint: -.1, sat: 1.28 } },
    { id: 'kafe', name: 'Kafe', cat: 'vibes', r: { temp: .25, sat: .82, fade: .1, con: .95, split: { hi: [8, 4, -6] } } },
    { id: 'neon', name: 'Tokyo Neon', cat: 'vibes', r: { con: 1.15, sat: 1.25, tint: .1, split: { sh: [16, -10, 26], hi: [-10, 10, 18] } } },
    { id: 'drama', name: 'Dramatis', cat: 'vibes', r: { exp: .97, con: 1.3, sat: 1.2, vig: .25 } },

    { id: 'vintage', name: 'Vintage', cat: 'retro', r: { con: .92, sat: .7, temp: .45, fade: .12, exp: 1.04, vig: .2 } },
    { id: 'film', name: 'Film 90an', cat: 'retro', r: { temp: .3, fade: .1, con: 1.06, sat: 1.05, split: { sh: [-6, 4, 6], hi: [14, 6, -8] }, grain: .3 } },
    { id: 'fuji', name: 'Fuji Hijau', cat: 'retro', r: { tint: -.22, sat: .95, con: 1.05, split: { sh: [-6, 8, 4], hi: [-4, 6, -6] }, grain: .15 } },
    { id: 'disposable', name: 'Kamera Sekali', cat: 'retro', r: { exp: 1.08, temp: .25, con: 1.12, sat: 1.15, vig: .32, grain: .35 } },
    { id: 'pudar', name: 'Pudar', cat: 'retro', r: { fade: .22, con: .85, sat: .8 } },
    { id: 'sepia', name: 'Sepia', cat: 'retro', r: { gray: 1, con: 1.05, split: { sh: [22, 6, -16], hi: [18, 8, -8] }, vig: .2 } },

    { id: 'bw', name: 'Hitam Putih', cat: 'mono', r: { gray: 1, con: 1.15, exp: 1.03 } },
    { id: 'noir', name: 'Noir', cat: 'mono', r: { gray: 1, con: 1.4, exp: .95, vig: .4 } },
    { id: 'silver', name: 'Silver', cat: 'mono', r: { gray: 1, con: .9, exp: 1.06, fade: .1, glow: .15 } },
    { id: 'biru', name: 'Biru Malam', cat: 'mono', r: { gray: 1, con: 1.1, split: { sh: [-10, 0, 26], hi: [0, 4, 12] } } }
  ];

  /* tabel per kanal (r,g,b) dari resep */
  function luts(r) {
    const exp = r.exp || 1, con = r.con || 1, sh = r.sh || 0, hi = r.hi || 0, f = (r.fade || 0) * .25;
    const off = [(r.temp || 0) * 22 + (r.tint || 0) * 6, -(r.tint || 0) * 14, -(r.temp || 0) * 22 + (r.tint || 0) * 6];
    return off.map(o => {
      const t = new Uint8ClampedArray(256);
      for (let v = 0; v < 256; v++) {
        let x = v / 255 * exp;
        x += sh * 1.2 * x * (1 - x) * (1 - x);
        x -= hi * 1.2 * x * x * (1 - x);
        x = (x - .5) * con + .5;
        x = f + x * (1 - f);
        t[v] = Math.round(x * 255 + o);
      }
      return t;
    });
  }

  let grainTile = null;
  function grain() {
    if (grainTile) return grainTile;
    const c = document.createElement('canvas'); c.width = c.height = 160;
    const x = c.getContext('2d'), d = x.createImageData(160, 160), rnd = PB.rng ? PB.rng(7) : Math.random;
    for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (rnd() - .5) * 150; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); return (grainTile = c);
  }

  function render(img, f, k) {
    const w = img.width, h = img.height, r = f.r;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0);
    if (!w || !h) return c;
    const [LR, LG, LB] = luts(r), sat = r.gray ? 0 : (r.sat || 1), sp = r.split, gray = !!r.gray;
    const sR = sp && sp.sh ? sp.sh : [0, 0, 0], hR = sp && sp.hi ? sp.hi : [0, 0, 0], k1 = 1 - k;
    const band = Math.max(1, Math.floor(4000000 / w)); // olah per pita agar memori hemat
    for (let y0 = 0; y0 < h; y0 += band) {
      const bh = Math.min(band, h - y0), id = x.getImageData(0, y0, w, bh), d = id.data;
      for (let i = 0; i < d.length; i += 4) {
        const r0 = d[i], g0 = d[i + 1], b0 = d[i + 2];
        let R = LR[r0], G = LG[g0], B = LB[b0];
        const L = .299 * R + .587 * G + .114 * B;
        if (gray) { R = G = B = L; }
        else if (sat !== 1) { R = L + (R - L) * sat; G = L + (G - L) * sat; B = L + (B - L) * sat; }
        if (sp) {
          const l = L / 255, ws = (1 - l) * (1 - l), wh = l * l;
          R += sR[0] * ws + hR[0] * wh; G += sR[1] * ws + hR[1] * wh; B += sR[2] * ws + hR[2] * wh;
        }
        d[i] = r0 * k1 + R * k; d[i + 1] = g0 * k1 + G * k; d[i + 2] = b0 * k1 + B * k;
      }
      x.putImageData(id, 0, y0);
    }
    const m = Math.max(w, h);
    if (r.glow) { // pendar lembut: perkecil lalu perbesar (blur tanpa ctx.filter)
      const s = document.createElement('canvas'); s.width = Math.max(8, Math.round(w / 16)); s.height = Math.max(8, Math.round(h / 16));
      const sx = s.getContext('2d'); sx.imageSmoothingQuality = 'high'; sx.drawImage(c, 0, 0, s.width, s.height);
      x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = r.glow * .55 * k; x.imageSmoothingQuality = 'high';
      x.drawImage(s, 0, 0, w, h); x.restore();
    }
    if (r.vig) {
      const g = x.createRadialGradient(w / 2, h / 2, m * .28, w / 2, h / 2, m * .75);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${(r.vig * k).toFixed(3)})`);
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }
    if (r.grain) {
      x.save(); x.globalCompositeOperation = 'overlay'; x.globalAlpha = r.grain * .45 * k;
      const sc = Math.max(1, m / 1600); x.scale(sc, sc);
      x.fillStyle = x.createPattern(grain(), 'repeat'); x.fillRect(0, 0, w / sc + 1, h / sc + 1); x.restore();
    }
    return c;
  }

  const cache = new WeakMap();
  /* img: kanvas/gambar · id: id filter · k: kekuatan 0..1 */
  function filterImage(img, id, k) {
    const f = FILTERS.find(x => x.id === id);
    k = k === undefined ? 1 : Math.max(0, Math.min(1, k));
    if (!img || !f || f.id === 'normal' || k === 0) return img;
    const key = f.id + ':' + k.toFixed(2), hit = cache.get(img);
    if (hit && hit.key === key) return hit.c;
    const c = render(img, f, k);
    cache.set(img, { key, c });
    return c;
  }

  /* ---------- Blur yang jalan di semua browser ----------
     Safari (iPhone/iPad) belum mendukung ctx.filter → cadangan: perkecil bertahap lalu perbesar (halus). */
  const CANVAS_FILTER = (() => {
    try {
      const c = document.createElement('canvas'); c.width = 9; c.height = 1;
      const x = c.getContext('2d'); x.filter = 'blur(2px)';
      if (x.filter !== 'blur(2px)') return false;
      x.fillStyle = '#fff'; x.fillRect(4, 0, 1, 1);
      return x.getImageData(2, 0, 1, 1).data[3] > 0;
    } catch (e) { return false; }
  })();
  function blurCanvas(src, r) {
    const w = src.width, h = src.height, out = document.createElement('canvas'); out.width = w; out.height = h;
    const ox = out.getContext('2d');
    if (r < .5 || !w || !h) { ox.drawImage(src, 0, 0); return out; }
    if (CANVAS_FILTER) { ox.filter = `blur(${r.toFixed(2)}px)`; ox.drawImage(src, 0, 0); ox.filter = 'none'; return out; }
    const f = Math.max(1, r * 1.1); let cur = src, cw = w, ch = h;
    const tw = Math.max(2, Math.round(w / f)), th = Math.max(2, Math.round(h / f));
    while (cw / 2 > tw) { // perkecil bertahap (kualitas mirip blur Gaussian)
      cw = Math.round(cw / 2); ch = Math.round(ch / 2);
      const t = document.createElement('canvas'); t.width = cw; t.height = ch;
      const tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.drawImage(cur, 0, 0, cw, ch); cur = t;
    }
    const t = document.createElement('canvas'); t.width = tw; t.height = th;
    const tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.drawImage(cur, 0, 0, tw, th);
    // perbesar 2 langkah agar tidak kotak-kotak
    const mw = Math.min(w, tw * 4), mh = Math.min(h, th * 4), m = document.createElement('canvas'); m.width = mw; m.height = mh;
    const mx = m.getContext('2d'); mx.imageSmoothingQuality = 'high'; mx.drawImage(t, 0, 0, mw, mh);
    ox.imageSmoothingQuality = 'high'; ox.drawImage(m, 0, 0, w, h);
    return out;
  }
  /* Gambar src dengan blur r piksel (dalam ukuran tujuan) ke ctx */
  function blurDraw(ctx, src, r, dx, dy, dw, dh) {
    dx = dx || 0; dy = dy || 0; dw = dw || src.width; dh = dh || src.height;
    if (CANVAS_FILTER) { const f = ctx.filter; ctx.filter = `blur(${r.toFixed(2)}px)`; ctx.drawImage(src, dx, dy, dw, dh); ctx.filter = f; return; }
    ctx.drawImage(blurCanvas(src, r * src.width / dw), dx, dy, dw, dh);
  }

  PB.canvasFilterOK = CANVAS_FILTER;
  PB.blurCanvas = blurCanvas;
  PB.blurDraw = blurDraw;
  PB.FILTERS = FILTERS;
  PB.filterImage = filterImage;
})();
