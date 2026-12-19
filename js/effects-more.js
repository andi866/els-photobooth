/* Paket efek tambahan ala video pendek kekinian (rancangan & nama sendiri, tanpa aset luar).
   Kontrak sama dengan effects.js: apply(canvas, seed) → kanvas BARU berukuran sama, input tidak diubah,
   acak ber-seed, ukuran relatif sisi foto. TANPA ctx.filter (Safari iOS mengabaikannya):
   blur = perkecil → haluskan → perbesar, warna = mode komposit. Loop per piksel hanya di kanvas ≤ 200 px. */
(function () {
  const PB = window.PB = window.PB || {};
  if (!PB.EFFECTS) PB.EFFECTS = [];
  const K = PB.fxKit || {};
  const TAU = Math.PI * 2;

  function rngOf(seed) {
    if (PB.rng) return PB.rng(seed);
    let a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function mk(w, h, opts) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); c._x = c.getContext('2d', opts); return c; }
  function copy(src) { const c = mk(src.width, src.height); c._x.drawImage(src, 0, 0); return c; }
  function fill(x, w, h, style, op, alpha) {
    x.save(); x.globalCompositeOperation = op || 'source-over'; x.globalAlpha = alpha == null ? 1 : alpha;
    x.fillStyle = style; x.fillRect(0, 0, w, h); x.restore();
  }
  function self(x, op, alpha) { // gambar kanvas ke dirinya sendiri dengan mode komposit (kontras/saturasi)
    x.save(); x.globalCompositeOperation = op; x.globalAlpha = alpha; x.drawImage(x.canvas, 0, 0); x.restore();
  }
  function radial(x, cx, cy, r, stops) { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
  function vignette(x, w, h, strength, color) {
    const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.hypot(w, h) * .56);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, color || 'rgba(0,0,0,1)');
    fill(x, w, h, g, 'multiply', strength);
  }
  /* perkecil bertahap (kualitas baik juga di Safari) → sisi terpanjang ≤ maxS */
  function shrink(src, maxS) {
    let cur = src, cw = src.width, ch = src.height;
    const sc = Math.min(1, maxS / Math.max(cw, ch)), tw = Math.max(2, Math.round(cw * sc)), th = Math.max(2, Math.round(ch * sc));
    while (cw / 2 > tw * 1.5) {
      cw = Math.round(cw / 2); ch = Math.round(ch / 2);
      const t = mk(cw, ch); t._x.imageSmoothingQuality = 'high'; t._x.drawImage(cur, 0, 0, cw, ch); cur = t;
    }
    const t = mk(tw, th); t._x.imageSmoothingQuality = 'high'; t._x.drawImage(cur, 0, 0, tw, th);
    return t;
  }
  /* rata-rata 9 ketukan bergeser (blur kotak kecil) — hanya untuk kanvas kecil */
  function soften(c, r) {
    const o = mk(c.width, c.height), x = o._x;
    x.drawImage(c, 0, 0);
    [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]].forEach(([dx, dy], i) => { x.globalAlpha = 1 / (i + 2); x.drawImage(c, dx * r, dy * r); });
    return o;
  }
  /* kanvas kecil yang sudah diblur; gambar diperbesar ke ukuran foto → blur halus. side = resolusi blur */
  function blurOf(src, side) {
    const t = soften(shrink(src, side), 1);
    const m = mk(t.width * 3, t.height * 3); m._x.imageSmoothingQuality = 'high'; m._x.drawImage(t, 0, 0, m.width, m.height);
    return soften(soften(m, 2), 3);
  }
  function up(x, small, w, h) { x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(small, 0, 0, w, h); }
  function lumaOf(s) { // array luminans dari kanvas kecil
    let d; try { d = s.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, s.width, s.height).data; } catch (e) { return null; }
    const L = new Float32Array(s.width * s.height);
    for (let i = 0, j = 0; i < L.length; i++, j += 4) L[i] = d[j] * .299 + d[j + 1] * .587 + d[j + 2] * .114;
    return L;
  }
  function edgePoint(r, w, h, keep) {
    if (K.edgePoint) return K.edgePoint(r, w, h, keep);
    for (let i = 0; i < 12; i++) {
      const x = r() * w, y = r() * h, dx = (x - w / 2) / (w / 2), dy = (y - h * .45) / (h / 2);
      if (dx * dx + dy * dy > (keep == null ? .5 : keep) || r() < .08) return [x, y];
    }
    return [r() < .5 ? r() * w * .2 : w - r() * w * .2, r() * h];
  }
  /* titik acak di luar oval wajah (tengah-atas) */
  function awayFace(r, w, h) {
    for (let i = 0; i < 20; i++) {
      const u = r(), v = r(), fu = (u - .5) / .3, fv = (v - .36) / .26;
      if (fu * fu + fv * fv > 1) return [u * w, v * h];
    }
    return [r() < .5 ? r() * w * .15 : w - r() * w * .15, r() * h];
  }
  /* butiran film */
  let grainTile = null;
  function grain(x, w, h, seed, amount) {
    if (K.grain) return K.grain(x, w, h, seed, amount);
    if (!grainTile) {
      const n = 200, c = mk(n, n), d = c._x.createImageData(n, n), r = rngOf(4242);
      for (let i = 0; i < n * n; i++) { const v = 128 + (r() + r() + r() - 1.5) * 110, j = i * 4; d.data[j] = d.data[j + 1] = d.data[j + 2] = v; d.data[j + 3] = 255; }
      c._x.putImageData(d, 0, 0); grainTile = c;
    }
    const sc = Math.max(1, Math.min(w, h) / 1100);
    x.save(); x.globalCompositeOperation = 'overlay'; x.globalAlpha = amount; x.scale(sc, sc);
    x.fillStyle = x.createPattern(grainTile, 'repeat'); x.fillRect(0, 0, w / sc + 1, h / sc + 1); x.restore();
  }
  function scanlines(x, w, h, alpha, lines) {
    const lt = mk(1, 4); lt._x.fillStyle = '#000'; lt._x.fillRect(0, 2, 1, 2);
    const sc = Math.max(1, h / (lines || 540) / 4) ;
    const p = x.createPattern(lt, 'repeat'); if (p.setTransform) p.setTransform(new DOMMatrix([sc, 0, 0, sc, 0, 0]));
    fill(x, w, h, p, 'source-over', alpha);
  }

  /* ---- sprite (dibuat sekali) ---- */
  const SPR = {};
  function starSprite(key, tint) { // bintang kilau 4 sinar
    if (SPR[key]) return SPR[key];
    const n = 256, m = n / 2, c = mk(n, n), x = c._x;
    x.globalCompositeOperation = 'lighter';
    x.fillStyle = radial(x, m, m, m * .4, [[0, tint + '.55)'], [.3, tint + '.2)'], [1, tint + '0)']]); x.fillRect(0, 0, n, n);
    const ray = (a, len, wid, al) => {
      x.save(); x.translate(m, m); x.rotate(a);
      const g = x.createLinearGradient(-len, 0, len, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.42, 'rgba(255,255,255,' + al * .5 + ')'); g.addColorStop(.5, 'rgba(255,255,255,' + al + ')');
      g.addColorStop(.58, 'rgba(255,255,255,' + al * .5 + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(-len, 0); x.quadraticCurveTo(0, -wid, len, 0); x.quadraticCurveTo(0, wid, -len, 0); x.fill(); x.restore();
    };
    ray(0, m * .98, m * .05, 1); ray(Math.PI / 2, m * .98, m * .05, 1);
    ray(Math.PI / 4, m * .4, m * .03, .55); ray(-Math.PI / 4, m * .4, m * .03, .55);
    x.fillStyle = radial(x, m, m, m * .12, [[0, 'rgba(255,255,255,1)'], [.5, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']]); x.fillRect(0, 0, n, n);
    return (SPR[key] = c);
  }
  function dotSprite() { // titik lembut putih
    if (SPR.dot) return SPR.dot;
    const n = 64, c = mk(n, n), x = c._x;
    x.fillStyle = radial(x, n / 2, n / 2, n / 2, [[0, 'rgba(255,255,255,1)'], [.45, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']]); x.fillRect(0, 0, n, n);
    return (SPR.dot = c);
  }
  function flakeSprite() { // kristal salju 6 lengan
    if (SPR.flake) return SPR.flake;
    const n = 160, m = n / 2, c = mk(n, n), x = c._x;
    x.fillStyle = radial(x, m, m, m, [[0, 'rgba(255,255,255,.45)'], [.35, 'rgba(220,235,255,.12)'], [1, 'rgba(220,235,255,0)']]); x.fillRect(0, 0, n, n);
    x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineCap = 'round'; x.lineWidth = n * .032;
    x.translate(m, m);
    for (let i = 0; i < 6; i++) {
      x.save(); x.rotate(i * TAU / 6);
      x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -m * .82);
      [[.38, .2], [.6, .15]].forEach(([t, b]) => { x.moveTo(0, -m * t); x.lineTo(m * b, -m * (t + b)); x.moveTo(0, -m * t); x.lineTo(-m * b, -m * (t + b)); });
      x.stroke(); x.restore();
    }
    x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, n * .045, 0, TAU); x.fill();
    return (SPR.flake = c);
  }
  function bubbleSprite() { // gelembung sabun
    if (SPR.bub) return SPR.bub;
    const n = 256, m = n / 2, R = m * .94, c = mk(n, n), x = c._x;
    x.fillStyle = radial(x, m, m, R, [[0, 'rgba(255,255,255,0)'], [.72, 'rgba(225,240,255,.05)'], [.9, 'rgba(235,245,255,.28)'], [.985, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']]);
    x.beginPath(); x.arc(m, m, R, 0, TAU); x.fill();
    const ir = x.createLinearGradient(0, 0, n, n); // pelangi tipis di tepi
    ir.addColorStop(0, 'rgba(255,120,200,.75)'); ir.addColorStop(.3, 'rgba(120,200,255,.75)'); ir.addColorStop(.55, 'rgba(160,255,190,.7)');
    ir.addColorStop(.8, 'rgba(255,220,120,.75)'); ir.addColorStop(1, 'rgba(200,140,255,.75)');
    x.strokeStyle = ir; x.lineWidth = n * .022; x.beginPath(); x.arc(m, m, R * .955, 0, TAU); x.stroke();
    x.save(); x.translate(m - R * .4, m - R * .42); x.rotate(-Math.PI / 4); x.scale(1, .55);
    x.fillStyle = radial(x, 0, 0, R * .3, [[0, 'rgba(255,255,255,.95)'], [.5, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]);
    x.beginPath(); x.arc(0, 0, R * .3, 0, TAU); x.fill(); x.restore();
    x.fillStyle = radial(x, m + R * .5, m + R * .5, R * .12, [[0, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,0)']]);
    x.beginPath(); x.arc(m + R * .5, m + R * .5, R * .12, 0, TAU); x.fill();
    return (SPR.bub = c);
  }
  function rainbowStreak() { // pita pelangi memanjang, memudar di ujung
    if (SPR.rb) return SPR.rb;
    const W = 512, H = 96, c = mk(W, H), x = c._x;
    const g = x.createLinearGradient(0, 0, 0, H);
    [[0, 'rgba(255,40,80,0)'], [.14, 'rgba(255,60,80,.9)'], [.3, 'rgba(255,170,40,.9)'], [.44, 'rgba(255,240,60,.9)'], [.57, 'rgba(60,230,120,.9)'],
      [.71, 'rgba(50,160,255,.9)'], [.86, 'rgba(150,80,255,.9)'], [1, 'rgba(150,80,255,0)']].forEach(([o, s]) => g.addColorStop(o, s));
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const f = x.createLinearGradient(0, 0, W, 0);
    f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(.18, 'rgba(0,0,0,1)'); f.addColorStop(.55, 'rgba(0,0,0,.7)'); f.addColorStop(1, 'rgba(0,0,0,0)');
    x.globalCompositeOperation = 'destination-in'; x.fillStyle = f; x.fillRect(0, 0, W, H);
    return (SPR.rb = c);
  }

  /* ---- titik paling terang (maksimum lokal pada versi mini, saling berjauhan) ---- */
  function glintSpots(s, count) { // s = versi mini foto (≤ 200 px)
    const w = s.width, h = s.height, L = lumaOf(s);
    if (!L) return [];
    const sorted = Float32Array.from(L).sort(), thr = Math.max(140, sorted[Math.floor(sorted.length * .965)]);
    const cand = [];
    for (let y = 2; y < h - 2; y++) for (let i = 2; i < w - 2; i++) {
      const l = L[y * w + i]; if (l < thr) continue;
      let top = true;
      for (let dy = -2; dy <= 2 && top; dy++) for (let dx = -2; dx <= 2; dx++) if (L[(y + dy) * w + i + dx] > l) { top = false; break; }
      const u = (i + .5) / w, v = (y + .5) / h, fu = (u - .5) / .2, fv = (v - .34) / .2;
      if (top && fu * fu + fv * fv > 1) cand.push([u, v, l]); // bukan di tengah wajah
    }
    cand.sort((a, b) => b[2] - a[2]);
    const out = [], asp = w / h, minD = .07;
    for (const p of cand) {
      if (out.length >= count) break;
      if (out.every(q => Math.hypot((p[0] - q[0]) * asp, p[1] - q[1]) > minD)) out.push(p);
    }
    return out;
  }

  /* ---- cap tanggal LCD 7-segmen (oranye, khas kamera lama) ---- */
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  function seg7(x, str, rx, by, H, col, glow) {
    const W = H * .5, t = H * .14, gap = H * .2, adv = ch => ch === ' ' ? H * .28 : ch === "'" ? H * .3 : W + gap;
    let total = 0; for (const ch of str) total += adv(ch);
    let px = rx - total + gap;
    const hs = (y, x0, x1) => { x.moveTo(x0, y); x.lineTo(x0 + t / 2, y - t / 2); x.lineTo(x1 - t / 2, y - t / 2); x.lineTo(x1, y); x.lineTo(x1 - t / 2, y + t / 2); x.lineTo(x0 + t / 2, y + t / 2); x.closePath(); };
    const vs = (xx, y0, y1) => { x.moveTo(xx, y0); x.lineTo(xx + t / 2, y0 + t / 2); x.lineTo(xx + t / 2, y1 - t / 2); x.lineTo(xx, y1); x.lineTo(xx - t / 2, y1 - t / 2); x.lineTo(xx - t / 2, y0 + t / 2); x.closePath(); };
    const g = t * .35, mid = -H / 2;
    x.save(); x.fillStyle = col; x.shadowColor = glow; x.shadowBlur = H * .3;
    for (const ch of str) {
      x.save(); x.translate(px, by); x.transform(1, 0, -.1, 1, 0, 0); x.beginPath();
      const s = SEG[ch];
      if (s) {
        if (s.includes('a')) hs(-H, g, W - g);
        if (s.includes('g')) hs(mid, g, W - g);
        if (s.includes('d')) hs(0, g, W - g);
        if (s.includes('f')) vs(0, -H + g, mid - g);
        if (s.includes('b')) vs(W, -H + g, mid - g);
        if (s.includes('e')) vs(0, mid + g, -g);
        if (s.includes('c')) vs(W, mid + g, -g);
      } else if (ch === "'") { x.moveTo(t * .2, -H); x.lineTo(t * 1.2, -H); x.lineTo(t * .5, -H * .68); x.lineTo(-t * .2, -H * .68); x.closePath(); }
      x.fill(); x.restore();
      px += adv(ch);
    }
    x.restore();
  }
  function today() { const d = new Date(); return { yy: String(d.getFullYear()).slice(2), mm: String(d.getMonth() + 1).padStart(2, '0'), dd: String(d.getDate()).padStart(2, '0'), y: d.getFullYear(), m: d.getMonth(), d: d.getDate() }; }
  const BULAN = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];

  /* ================= EFEK BARU ================= */
  const MORE = [
    /* ---------- GLOW ---------- */
    { id: 'kilau', name: 'Bintang Kilau', cat: 'glow', apply(src, seed) {
      const w = src.width, h = src.height, S = Math.min(w, h), r = rngOf(seed * 73 + 5);
      const mini = shrink(src, 140), spots = glintSpots(mini, 10); // baca piksel dulu (sebelum kerja GPU besar)
      const c = copy(src), x = c._x;
      // pendar halus di sorotan
      const bl = blurOf(mini, 90); x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = .2; up(x, bl, w, h); x.restore();
      self(x, 'soft-light', .25);
      const st = starSprite('kw', 'rgba(255,236,200,'), st2 = starSprite('kb', 'rgba(190,215,255,');
      while (spots.length < 6) { const [px, py] = edgePoint(r, w, h, .5); spots.push([px / w, py / h, 200]); }
      x.save(); x.globalCompositeOperation = 'lighter';
      spots.forEach(([u, v, l], i) => {
        const s = S * (i < 3 ? .3 + r() * .14 : .13 + r() * .1) * (.8 + Math.min(1, Math.max(0, (l - 140) / 115)) * .3);
        x.globalAlpha = .85 + r() * .15;
        x.save(); x.translate(u * w, v * h); x.rotate((r() - .5) * .3); x.drawImage(r() < .65 ? st : st2, -s / 2, -s / 2, s, s); x.restore();
      });
      const dot = dotSprite(); // debu kilau kecil di sekitar
      for (let i = 0; i < 46; i++) {
        const p = spots[i % spots.length], a = r() * TAU, d = S * (.03 + r() * .14), s = S * (.007 + r() * .014);
        x.globalAlpha = .4 + r() * .5; x.drawImage(dot, p[0] * w + Math.cos(a) * d - s / 2, p[1] * h + Math.sin(a) * d - s / 2, s, s);
      }
      x.restore();
      return c;
    } },

    { id: 'aura', name: 'Aura', cat: 'glow', apply(src, seed) {
      const w = src.width, h = src.height, S = Math.min(w, h), M = Math.max(w, h), c = copy(src), x = c._x, r = rngOf(seed * 31 + 17);
      const PAL = [['255,110,200', '160,110,255', '90,180,255', '255,170,120'], ['255,150,120', '255,100,180', '180,130,255', '120,220,255'], ['140,120,255', '90,210,255', '255,120,210', '255,210,140']];
      const pal = PAL[Math.floor(r() * PAL.length)];
      // lapis aura (gradien besar di tepi, tengah dikosongkan agar wajah tetap jernih)
      // dibuat di kanvas kecil (gradien halus) lalu diperbesar → hemat waktu
      const k = Math.min(1, 360 / M), aw = Math.max(8, Math.round(w * k)), ah = Math.max(8, Math.round(h * k)), as = Math.min(aw, ah), aM = Math.max(aw, ah);
      const a = mk(aw, ah), ax = a._x;
      const anchors = [[0, 0], [1, 0], [0, 1], [1, 1], [.5, -0.1], [-.1, .5], [1.1, .5], [.5, 1.1]];
      anchors.forEach(([u, v], i) => {
        const col = pal[(i + Math.floor(r() * 4)) % 4], R = aM * (.38 + r() * .22);
        ax.fillStyle = radial(ax, u * aw + (r() - .5) * aw * .1, v * ah + (r() - .5) * ah * .1, R, [[0, 'rgba(' + col + ',.95)'], [.45, 'rgba(' + col + ',.55)'], [1, 'rgba(' + col + ',0)']]);
        ax.fillRect(0, 0, aw, ah);
      });
      ax.globalCompositeOperation = 'destination-out';
      ax.fillStyle = radial(ax, aw / 2, ah * .45, as * .62, [[0, 'rgba(0,0,0,.92)'], [.55, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']]); ax.fillRect(0, 0, aw, ah);
      fill(x, w, h, 'rgb(30,20,45)', 'screen', .35); // angkat bayangan
      x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = .85; up(x, a, w, h); x.restore();
      x.save(); x.globalCompositeOperation = 'soft-light'; x.globalAlpha = .6; up(x, a, w, h); x.restore();
      const bl = blurOf(src, 80); x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = .2; up(x, bl, w, h); x.restore();
      fill(x, w, h, 'rgb(' + pal[0] + ')', 'soft-light', .18);
      return c;
    } },

    { id: 'bloom', name: 'Bloom Lembut', cat: 'glow', apply(src, seed) {
      const w = src.width, h = src.height;
      // ambil sorotan pada versi mini (≤ 200 px) → blur → 'screen'
      const s = shrink(src, 200), sx = s._x; let id;
      try { id = sx.getImageData(0, 0, s.width, s.height); } catch (e) { id = null; }
      if (id) {
        const d = id.data;
        for (let i = 0; i < d.length; i += 4) {
          const l = d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114, k = Math.max(0, (l - 115) / 140), f = Math.min(1.6, k * 1.7);
          d[i] = Math.min(255, d[i] * f * 1.05 + 10 * k); d[i + 1] = Math.min(255, d[i + 1] * f); d[i + 2] = Math.min(255, d[i + 2] * f * .95);
        }
        sx.putImageData(id, 0, 0);
      }
      const near = blurOf(s, 110), far = blurOf(s, 40), c = copy(src), x = c._x;
      fill(x, w, h, 'rgb(26,18,22)', 'screen', .7); // hitam sedikit pudar (lembut)
      x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = 1; up(x, near, w, h);
      x.globalAlpha = .85; up(x, far, w, h); x.restore();
      // halasi: rona jingga kemerahan di sekitar sorotan
      const hal = mk(far.width, far.height); hal._x.drawImage(far, 0, 0); fill(hal._x, hal.width, hal.height, 'rgb(255,120,70)', 'multiply', 1);
      x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = .5; up(x, hal, w, h); x.restore();
      fill(x, w, h, 'rgb(255,228,215)', 'soft-light', .3);
      return c;
    } },

    { id: 'pelangi', name: 'Lensa Pelangi', cat: 'glow', apply(src, seed) {
      const w = src.width, h = src.height, S = Math.min(w, h), M = Math.max(w, h), c = copy(src), x = c._x, r = rngOf(seed * 47 + 3);
      const left = r() < .5, sx = left ? w * (.04 + r() * .12) : w * (.84 + r() * .12), sy = h * (.03 + r() * .12);
      fill(x, w, h, 'rgb(255,220,200)', 'soft-light', .2);
      x.save(); x.globalCompositeOperation = 'screen';
      x.fillStyle = radial(x, sx, sy, M * .9, [[0, 'rgba(255,235,210,.5)'], [.35, 'rgba(255,200,170,.15)'], [1, 'rgba(255,200,170,0)']]); x.fillRect(0, 0, w, h);
      x.fillStyle = radial(x, sx, sy, S * .14, [[0, 'rgba(255,255,255,1)'], [.3, 'rgba(255,250,235,.7)'], [1, 'rgba(255,240,220,0)']]); x.fillRect(0, 0, w, h);
      // cincin pelangi di sekitar sumber cahaya
      const ringR = S * (.3 + r() * .08);
      x.globalAlpha = .55;
      x.fillStyle = radial(x, sx, sy, ringR, [[0, 'rgba(0,0,0,0)'], [.74, 'rgba(0,0,0,0)'], [.8, 'rgba(150,80,255,.5)'], [.85, 'rgba(50,150,255,.6)'],
        [.89, 'rgba(60,230,120,.6)'], [.93, 'rgba(255,235,60,.6)'], [.97, 'rgba(255,90,60,.55)'], [1, 'rgba(255,60,80,0)']]);
      x.fillRect(0, 0, w, h);
      // pita prisma diagonal menuju tengah
      const rb = rainbowStreak(), ang = Math.atan2(h * .55 - sy, w / 2 - sx);
      [[1.05, .1, .75, 0], [.65, .05, .5, .12]].forEach(([len, thick, al, da]) => {
        x.save(); x.translate(sx, sy); x.rotate(ang + (r() - .5) * .2 + da); x.globalAlpha = al;
        x.drawImage(rb, -S * .05, -S * thick / 2, M * len, S * thick); x.restore();
      });
      // bayangan lensa (ghost) berwarna
      const vx = w / 2 - sx, vy = h / 2 - sy;
      [[.7, .03, '255,120,200'], [1.25, .05, '120,220,255'], [1.6, .022, '255,220,120']].forEach(([t, rf, col]) => {
        const gx = sx + vx * t, gy = sy + vy * t, gr = S * rf; x.globalAlpha = 1;
        x.fillStyle = radial(x, gx, gy, gr, [[0, 'rgba(' + col + ',.1)'], [.85, 'rgba(' + col + ',.3)'], [1, 'rgba(' + col + ',0)']]);
        x.beginPath(); x.arc(gx, gy, gr, 0, TAU); x.fill();
      });
      x.restore();
      return c;
    } },

    /* ---------- RETRO ---------- */
    { id: 'digicam', name: 'Kamera Digital', cat: 'retro', apply(src, seed) {
      const w = src.width, h = src.height, S = Math.min(w, h), c = copy(src), x = c._x;
      // tajam ala digicam: lapisan high-pass (0.5 + (foto − blur)/2) diblend 'overlay'
      const b = shrink(src, Math.min(480, Math.round(Math.max(w, h) / 6))), bx = b._x;
      fill(bx, b.width, b.height, '#fff', 'difference', 1); // balik warna blur
      const hp = mk(w, h), hx = hp._x; up(hx, b, w, h); hx.globalAlpha = .5; hx.drawImage(src, 0, 0);
      x.save(); x.globalCompositeOperation = 'overlay'; x.globalAlpha = .9; x.drawImage(hp, 0, 0); x.restore(); hp.width = 0;
      self(x, 'overlay', .2);
      // kilat blitz: tengah terang, tepi jatuh
      x.save(); x.globalCompositeOperation = 'screen';
      x.fillStyle = radial(x, w / 2, h * .45, S * .75, [[0, 'rgba(255,255,255,.42)'], [.6, 'rgba(255,255,255,.16)'], [1, 'rgba(255,255,255,0)']]); x.fillRect(0, 0, w, h);
      x.restore();
      vignette(x, w, h, .3);
      // rona dingin khas sensor CCD
      fill(x, w, h, 'rgb(205,225,255)', 'multiply', .22);
      fill(x, w, h, 'rgb(110,160,255)', 'soft-light', .18);
      fill(x, w, h, 'rgb(16,20,30)', 'screen', .5);
      const t = today(), H = S * .045, m = S * .05;
      seg7(x, "'" + t.yy + ' ' + t.mm + ' ' + t.dd, w - m, h - m, H, 'rgb(255,150,50)', 'rgba(255,110,20,.9)');
      return c;
    } },

    { id: 'camcorder', name: 'Camcorder', cat: 'retro', apply(src, seed) {
      const w = src.width, h = src.height, S = Math.min(w, h), c = copy(src), x = c._x, r = rngOf(seed * 53 + 21);
      fill(x, w, h, '#808080', 'saturation', .25);
      fill(x, w, h, 'rgb(28,30,26)', 'screen', .6);
      fill(x, w, h, 'rgb(255,238,205)', 'soft-light', .3);
      const bl = blurOf(src, 160); x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = .12; up(x, bl, w, h); x.restore();
      scanlines(x, w, h, .14, 480);
      vignette(x, w, h, .35);
      const m = S * .06, lw = Math.max(1, S * .006), L = S * .075, fs = Math.round(S * .042);
      x.save();
      x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = S * .006; x.shadowOffsetX = x.shadowOffsetY = S * .002;
      x.strokeStyle = 'rgba(255,255,255,.92)'; x.lineWidth = lw; x.lineCap = 'square';
      [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]].forEach(([px, py, sx, sy]) => {
        x.beginPath(); x.moveTo(px, py + sy * L); x.lineTo(px, py); x.lineTo(px + sx * L, py); x.stroke();
      });
      // titik fokus tengah
      const cs = S * .025; x.lineWidth = lw * .7; x.strokeStyle = 'rgba(255,255,255,.6)';
      x.beginPath(); x.moveTo(w / 2 - cs, h / 2); x.lineTo(w / 2 + cs, h / 2); x.moveTo(w / 2, h / 2 - cs); x.lineTo(w / 2, h / 2 + cs); x.stroke();
      const font = '700 ' + fs + 'px "Courier New", "Consolas", monospace', tx = m + L * .5, ty = m + L * .45 + fs * .5;
      x.font = font; x.textBaseline = 'middle';
      // ● REC
      x.fillStyle = '#ff2a2a'; x.beginPath(); x.arc(tx + fs * .4, ty, fs * .36, 0, TAU); x.fill();
      x.fillStyle = '#fff'; x.textAlign = 'left'; x.fillText('REC', tx + fs * 1.05, ty);
      // baterai
      const bw = fs * 1.7, bh = fs * .85, bx = w - m - L * .5 - bw - fs * .2, by = ty - bh / 2;
      x.lineWidth = Math.max(1, fs * .09); x.strokeStyle = '#fff'; x.strokeRect(bx, by, bw, bh);
      x.fillStyle = '#fff'; x.fillRect(bx + bw, by + bh * .3, fs * .14, bh * .4);
      const lvl = 2 + Math.floor(r() * 2);
      for (let i = 0; i < 3; i++) if (i < lvl) x.fillRect(bx + bw * .08 + i * bw * .3, by + bh * .18, bw * .24, bh * .64);
      // kode waktu & tanggal
      const t = today(), ss = Math.floor(r() * 60), ff = Math.floor(r() * 30), mm = Math.floor(r() * 10);
      const tc = '00:' + String(mm).padStart(2, '0') + ':' + String(ss).padStart(2, '0') + ':' + String(ff).padStart(2, '0');
      x.textBaseline = 'alphabetic';
      x.textAlign = 'left'; x.fillText(tc, tx, h - m - L * .45);
      x.textAlign = 'right'; x.fillText(BULAN[t.m] + ' ' + t.dd + ' ' + t.y, w - m - L * .5, h - m - L * .45);
      x.font = '700 ' + Math.round(fs * .8) + 'px "Courier New", "Consolas", monospace'; x.textAlign = 'left'; x.textBaseline = 'middle';
      x.fillText('SP', tx, ty + fs * 1.3);
      x.restore();
      return c;
    } },

    { id: 'disposable', name: 'Disposable', cat: 'retro', apply(src, seed) {
      const w = src.width, h = src.height, S = Math.min(w, h), M = Math.max(w, h), c = copy(src), x = c._x, r = rngOf(seed * 89 + 13);
      self(x, 'overlay', .3);
      fill(x, w, h, 'rgb(255,185,115)', 'soft-light', .5);
      fill(x, w, h, 'rgb(46,32,22)', 'screen', .55);
      fill(x, w, h, 'rgb(255,240,215)', 'multiply', .4);
      x.save(); x.globalCompositeOperation = 'screen'; // kilat blitz
      x.fillStyle = radial(x, w / 2, h * .42, S * .7, [[0, 'rgba(255,248,235,.3)'], [1, 'rgba(255,248,235,0)']]); x.fillRect(0, 0, w, h);
      // bocoran cahaya di satu tepi
      const side = r() < .5, ex = side ? w : 0, g = x.createLinearGradient(ex, 0, side ? w - w * .35 : w * .35, 0);
      g.addColorStop(0, 'rgba(255,90,40,.85)'); g.addColorStop(.3, 'rgba(255,140,60,.45)'); g.addColorStop(1, 'rgba(255,170,80,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = radial(x, ex, h * (.2 + r() * .6), M * .3, [[0, 'rgba(255,210,120,.7)'], [1, 'rgba(255,150,80,0)']]); x.fillRect(0, 0, w, h);
      x.restore();
      vignette(x, w, h, .6, 'rgb(40,20,10)');
      grain(x, w, h, seed, .38);
      const t = today(), H = S * .04, m = S * .055;
      seg7(x, t.mm + ' ' + t.dd + " '" + t.yy, w - m, h - m, H, 'rgb(255,120,40)', 'rgba(255,70,20,.85)');
      return c;
    } },

    { id: 'halftone', name: 'Halftone Komik', cat: 'retro', apply(src, seed) {
      const w = src.width, h = src.height, S = Math.min(w, h), c = copy(src), x = c._x;
      self(x, 'overlay', .75);
      fill(x, w, h, 'rgb(255,246,225)', 'multiply', .35);
      fill(x, w, h, 'rgb(80,70,60)', 'screen', .6); // kertas: hitam diangkat agar titik terlihat
      // titik raster tanpa ribuan arc: (luminans + pola titik)/2 lalu dipertajam jadi ambang 0,5 (overlay berulang)
      const cell = Math.max(3, S / 72), d = mk(w, h), dx = d._x, lum = shrink(src, 200);
      fill(lum._x, lum.width, lum.height, '#808080', 'saturation', 1);
      self(lum._x, 'screen', 1); // kegelapan² → area terang hanya bertitik kecil
      fill(lum._x, lum.width, lum.height, '#fff', 'source-over', .06);
      up(dx, lum, w, h);
      if (!SPR.ht) { // ubin titik: nilai = (π/2)·jarak² → luas tinta ≈ kegelapan
        const n = 32, t = mk(n, n), id = t._x.createImageData(n, n);
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          const u = (i + .5) / n - .5, v = (j + .5) / n - .5, val = Math.min(1, Math.PI / 2 * (u * u + v * v) * 2) * 255, k = (j * n + i) * 4;
          id.data[k] = id.data[k + 1] = id.data[k + 2] = val; id.data[k + 3] = 255;
        }
        t._x.putImageData(id, 0, 0); SPR.ht = t;
      }
      const p = dx.createPattern(SPR.ht, 'repeat');
      if (p.setTransform) p.setTransform(new DOMMatrix().translate(w / 2, h / 2).rotate(45).scale(cell / 32));
      fill(dx, w, h, p, 'source-over', .5);
      for (let i = 0; i < 4; i++) self(dx, 'overlay', 1);
      fill(dx, w, h, 'rgb(30,22,48)', 'screen', 1); // tinta biru tua
      x.save(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = .88; x.drawImage(d, 0, 0); x.restore();
      d.width = 0;
      return c;
    } },

    /* ---------- SERU ---------- */
    { id: 'konfeti', name: 'Konfeti', cat: 'seru', apply(src, seed) {
      const w = src.width, h = src.height, S = Math.min(w, h), c = copy(src), x = c._x, r = rngOf(seed * 97 + 29);
      self(x, 'soft-light', .3);
      const COL = ['#ff4f8b', '#ffb020', '#36c5ff', '#8a5cff', '#2fd39a', '#ff7a1a', '#ffe14d', '#ffffff', '#ff5d5d'];
      const draw = (px, py, s, alpha) => {
        const col = COL[Math.floor(r() * COL.length)], kind = r();
        x.save(); x.translate(px, py); x.rotate(r() * TAU); x.scale(1, .3 + r() * .7); x.globalAlpha = alpha;
        x.fillStyle = col; x.strokeStyle = col;
        if (kind < .45) { x.fillRect(-s / 2, -s * .23, s, s * .46); x.fillStyle = 'rgba(255,255,255,.28)'; x.fillRect(-s / 2, -s * .23, s, s * .14); }
        else if (kind < .68) { x.beginPath(); x.arc(0, 0, s * .32, 0, TAU); x.fill(); }
        else if (kind < .82) { x.beginPath(); x.moveTo(0, -s * .4); x.lineTo(s * .38, s * .3); x.lineTo(-s * .38, s * .3); x.closePath(); x.fill(); }
        else { // pita keriting
          x.lineWidth = s * .17; x.lineCap = 'round'; x.beginPath();
          for (let k = 0; k <= 16; k++) { const t = k / 16, xx = (t - .5) * s * 2.4, yy = Math.sin(t * TAU * 1.5) * s * .3; k ? x.lineTo(xx, yy) : x.moveTo(xx, yy); }
          x.stroke();
        }
        x.restore();
      };
      for (let i = 0; i < 10; i++) { const [px, py] = awayFace(r, w, h); draw(px, py, S * (.05 + r() * .04), .35); } // besar & samar (depan lensa)
      for (let i = 0; i < 160; i++) { const [px, py] = i < 130 ? awayFace(r, w, h) : edgePoint(r, w, h, .32); draw(px, py, S * (.016 + Math.pow(r(), 2) * .032), .85 + r() * .15); }
      return c;
    } },

    { id: 'salju', name: 'Salju', cat: 'seru', apply(src, seed) {
      const w = src.width, h = src.height, S = Math.min(w, h), c = copy(src), x = c._x, r = rngOf(seed * 37 + 41);
      fill(x, w, h, 'rgb(220,232,255)', 'multiply', .35);
      fill(x, w, h, 'rgb(40,55,80)', 'screen', .4);
      fill(x, w, h, 'rgb(150,190,255)', 'soft-light', .2);
      const dot = dotSprite(), fl = flakeSprite();
      x.save();
      for (let i = 0; i < 9; i++) { // bokeh besar buram di depan
        const [px, py] = edgePoint(r, w, h, .6), s = S * (.06 + r() * .08);
        x.globalAlpha = .18 + r() * .18; x.drawImage(dot, px - s / 2, py - s / 2, s, s);
      }
      for (let i = 0; i < 380; i++) { // butir salju kecil
        const px = r() * w, py = r() * h, s = S * (.005 + Math.pow(r(), 2.5) * .022);
        x.globalAlpha = .55 + r() * .45; x.drawImage(dot, px - s / 2, py - s / 2, s, s);
      }
      for (let i = 0; i < 30; i++) { // kristal salju
        const [px, py] = edgePoint(r, w, h, .4), s = S * (.03 + r() * .055);
        x.globalAlpha = .7 + r() * .3; x.save(); x.translate(px, py); x.rotate(r() * TAU); x.drawImage(fl, -s / 2, -s / 2, s, s); x.restore();
      }
      x.restore();
      // salju menumpuk di bawah (kabut putih tipis)
      const g = x.createLinearGradient(0, h * .82, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(240,246,255,.35)');
      fill(x, w, h, g, 'screen', 1);
      return c;
    } },

    { id: 'kembangapi', name: 'Kembang Api', cat: 'seru', apply(src, seed) {
      const w = src.width, h = src.height, S = Math.min(w, h), c = copy(src), x = c._x, r = rngOf(seed * 59 + 7);
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgb(35,35,85)'); g.addColorStop(.6, 'rgb(255,255,255)');
      fill(x, w, h, g, 'multiply', .65); // langit atas lebih gelap agar kembang api menyala
      const COL = ['255,80,130', '255,190,60', '90,200,255', '190,120,255', '110,255,170', '255,140,60'];
      const n = 3 + Math.floor(r() * 2), lw = Math.max(.6, S * .0032);
      x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
      for (let b = 0; b < n; b++) { // kiri & kanan bergantian, menjauhi wajah di tengah atas
        const left = b % 2 === 0, R = S * (b < 2 ? .12 + r() * .06 : .07 + r() * .04);
        const cx = left ? w * (.03 + r() * .12) + R * .2 : w * (.97 - r() * .12) - R * .2, cy = h * (b < 2 ? .06 + r() * .08 : .27 + r() * .12);
        const col = COL[Math.floor(r() * COL.length)], col2 = r() < .5 ? col : COL[Math.floor(r() * COL.length)];
        x.globalAlpha = 1;
        x.fillStyle = radial(x, cx, cy, R * 1.3, [[0, 'rgba(' + col + ',.35)'], [.4, 'rgba(' + col + ',.1)'], [1, 'rgba(' + col + ',0)']]);
        x.fillRect(cx - R * 1.3, cy - R * 1.3, R * 2.6, R * 2.6);
        const rays = 38 + Math.floor(r() * 24); x.lineWidth = lw;
        for (let k = 0; k < rays; k++) {
          const a = k / rays * TAU + (r() - .5) * .1, Lr = R * (.7 + r() * .3), cc = r() < .5 ? col : col2;
          const x0 = cx + Math.cos(a) * R * .12, y0 = cy + Math.sin(a) * R * .12, x1 = cx + Math.cos(a) * Lr, y1 = cy + Math.sin(a) * Lr + Lr * .12;
          const lg = x.createLinearGradient(x0, y0, x1, y1);
          lg.addColorStop(0, 'rgba(' + cc + ',0)'); lg.addColorStop(.7, 'rgba(' + cc + ',.6)'); lg.addColorStop(1, 'rgba(255,255,240,.95)');
          x.strokeStyle = lg; x.beginPath(); x.moveTo(x0, y0);
          x.quadraticCurveTo(cx + Math.cos(a) * Lr * .6, cy + Math.sin(a) * Lr * .6, x1, y1); x.stroke();
          x.fillStyle = 'rgba(255,250,235,.95)'; x.beginPath(); x.arc(x1, y1, lw * 1.3, 0, TAU); x.fill();
          if (r() < .5) { const t = 1.05 + r() * .15; x.fillStyle = 'rgba(' + cc + ',.8)'; x.beginPath(); x.arc(cx + Math.cos(a) * Lr * t, cy + Math.sin(a) * Lr * t + Lr * .2, lw * .9, 0, TAU); x.fill(); }
        }
        x.fillStyle = radial(x, cx, cy, R * .12, [[0, 'rgba(255,255,255,.9)'], [1, 'rgba(255,255,255,0)']]); x.fillRect(cx - R * .12, cy - R * .12, R * .24, R * .24);
      }
      x.restore();
      return c;
    } },

    { id: 'gelembung', name: 'Gelembung', cat: 'seru', apply(src, seed) {
      const w = src.width, h = src.height, S = Math.min(w, h), c = copy(src), x = c._x, r = rngOf(seed * 67 + 19);
      fill(x, w, h, 'rgb(170,215,255)', 'soft-light', .2);
      const bub = bubbleSprite();
      x.save(); x.globalCompositeOperation = 'screen';
      for (let i = 0; i < 20; i++) {
        const [px, py] = edgePoint(r, w, h, .45), s = S * (.04 + Math.pow(r(), 1.8) * .16);
        x.globalAlpha = .75 + r() * .25; x.save(); x.translate(px, py); x.rotate((r() - .5) * .8); x.drawImage(bub, -s / 2, -s / 2, s, s); x.restore();
      }
      x.restore();
      return c;
    } },

    /* ---------- UNIK ---------- */
    { id: 'cermin', name: 'Cermin', cat: 'unik', apply(src) {
      const w = src.width, h = src.height, c = copy(src), x = c._x, half = Math.ceil(w / 2);
      x.save(); x.translate(w, 0); x.scale(-1, 1);
      x.drawImage(src, 0, 0, half, h, 0, 0, half, h);
      x.restore();
      return c;
    } },

    { id: 'prisma', name: 'Prisma RGB', cat: 'unik', apply(src, seed) {
      const w = src.width, h = src.height, S = Math.min(w, h), c = copy(src), x = c._x;
      const d = Math.max(1, S * .0075), sc = 1 + (2 * d + 2) / Math.min(w, h);
      fill(x, w, h, '#00ff00', 'multiply', 1); // kanal hijau tetap di tempat
      const t = mk(w, h), tx = t._x;
      [['#ff0000', -d, -d * .3], ['#0000ff', d, d * .3]].forEach(([col, dx, dy]) => {
        tx.setTransform(1, 0, 0, 1, 0, 0); tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, w, h);
        tx.setTransform(sc, 0, 0, sc, w / 2 * (1 - sc) + dx, h / 2 * (1 - sc) + dy); tx.drawImage(src, 0, 0);
        tx.setTransform(1, 0, 0, 1, 0, 0); fill(tx, w, h, col, 'multiply', 1);
        x.save(); x.globalCompositeOperation = 'lighter'; x.drawImage(t, 0, 0); x.restore();
      });
      t.width = 0;
      self(x, 'soft-light', .25);
      return c;
    } },

    { id: 'piksel', name: 'Piksel 8-bit', cat: 'unik', apply(src, seed) {
      const w = src.width, h = src.height, S = Math.min(w, h), c = mk(w, h), x = c._x;
      const blocks = 72, bs = S / blocks, tw = Math.max(4, Math.round(w / bs)), th = Math.max(4, Math.round(h / bs));
      const s = shrink(src, Math.max(tw, th)), sx = s._x; let id;
      try { id = sx.getImageData(0, 0, s.width, s.height); } catch (e) { id = null; }
      if (id) { // palet terbatas (10 tingkat per kanal) + sedikit kontras
        const d = id.data, q = v => Math.round(Math.max(0, Math.min(255, (v - 128) * 1.1 + 128)) / 28.333) * 28.333;
        for (let i = 0; i < d.length; i += 4) { d[i] = q(d[i]); d[i + 1] = q(d[i + 1]); d[i + 2] = q(d[i + 2]); }
        sx.putImageData(id, 0, 0);
      }
      x.imageSmoothingEnabled = false; x.drawImage(s, 0, 0, w, h); x.imageSmoothingEnabled = true;
      const cw = w / s.width, ch = h / s.height;
      if (cw >= 6) { // garis kisi halus
        x.fillStyle = 'rgba(0,0,0,.12)'; const lw = Math.max(1, cw * .07);
        for (let i = 1; i < s.width; i++) x.fillRect(Math.round(i * cw), 0, lw, h);
        for (let j = 1; j < s.height; j++) x.fillRect(0, Math.round(j * ch), w, lw);
      }
      // HUD nyawa: 3 hati piksel di pojok kiri atas
      const HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'], u = Math.max(1, Math.round(cw * .55)), m = cw * 2;
      for (let k = 0; k < 3; k++) {
        const ox = Math.round(m + k * u * 8.5), oy = Math.round(m);
        HEART.forEach((row, j) => { for (let i = 0; i < 7; i++) if (row[i] === 'X') {
          x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(ox + i * u + u * .4, oy + j * u + u * .4, u, u);
          x.fillStyle = (i === 1 && j === 1) ? '#ffd0dc' : '#ff2d55'; x.fillRect(ox + i * u, oy + j * u, u, u);
        } });
      }
      return c;
    } },

    { id: 'ganda', name: 'Bayangan Ganda', cat: 'unik', apply(src, seed) {
      const w = src.width, h = src.height, S = Math.min(w, h), c = copy(src), x = c._x, r = rngOf(seed * 43 + 23);
      const half = shrink(src, Math.min(1400, Math.max(w, h) / 2));
      const dir = r() < .5 ? -1 : 1;
      const ghost = (scale, off, alpha, tint) => {
        const t = mk(half.width, half.height), tx = t._x; tx.drawImage(half, 0, 0);
        fill(tx, t.width, t.height, tint, 'multiply', 1);
        const gw = w * scale, gh = h * scale;
        x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = alpha;
        x.drawImage(t, (w - gw) / 2 + dir * off * w, (h - gh) / 2 - h * .01, gw, gh); x.restore();
      };
      fill(x, w, h, 'rgb(225,220,235)', 'multiply', .6); // ruang untuk cahaya tambahan
      ghost(1.08, .07, .52, 'rgb(255,170,220)');
      ghost(1.16, .13, .34, 'rgb(150,200,255)');
      self(x, 'soft-light', .2);
      return c;
    } }
  ];

  MORE.forEach(e => { if (!PB.EFFECTS.some(o => o.id === e.id)) PB.EFFECTS.push(e); });

  PB.EFFECT_CATS = [['all', 'Semua'], ['glow', '✨ Glow'], ['retro', '📼 Retro'], ['seru', '🎉 Seru'], ['unik', '🌀 Unik']];
  const CAT = { none: 'all', glow: 'glow', dreamy: 'glow', sunflare: 'glow', leak: 'glow', film: 'retro', vhs: 'retro', polaroid: 'retro', glitter: 'seru', love: 'seru', y2k: 'unik' };
  PB.EFFECTS.forEach(e => { if (!e.cat) e.cat = CAT[e.id] || 'unik'; });
})();
