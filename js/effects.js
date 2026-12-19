/* Efek foto kekinian. apply(canvas, seed) → canvas BARU berukuran sama (input tidak diubah).
   Semua ukuran relatif terhadap sisi foto, acak ber-seed (foto yang sama = hasil sama),
   memakai komposit kanvas + tile kecil (tanpa loop per-piksel pada foto besar). */
(function () {
  const PB = window.PB = window.PB || {};
  const TAU = Math.PI * 2;

  function rngOf(seed) {
    if (PB.rng) return PB.rng(seed);
    let a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function mk(w, h, opts) { const c = document.createElement('canvas'); c.width = w; c.height = h; c._x = c.getContext('2d', opts); return c; }
  /* salinan foto (opsional dengan filter CSS) */
  function base(src, filter) {
    const c = mk(src.width, src.height), x = c._x;
    if (filter && 'filter' in x) x.filter = filter;
    x.drawImage(src, 0, 0); x.filter = 'none';
    return c;
  }
  /* versi kecil foto, opsional diblur (tepi diperluas agar blur tidak menggelap di pinggir) */
  function small(src, maxW, filter, blurFrac) {
    const sc = Math.min(1, maxW / src.width), w = Math.max(16, Math.round(src.width * sc)), h = Math.max(16, Math.round(src.height * sc));
    const t = mk(w, h), tx = t._x; tx.imageSmoothingQuality = 'high';
    tx.drawImage(src, 0, 0, w, h); // perkecil dulu: filter/blur hanya pada kanvas kecil (cepat)
    if (!filter && !blurFrac) return t;
    const c = mk(w, h), x = c._x;
    const b = blurFrac ? Math.max(1, w * blurFrac) : 0, pad = b * 2.2;
    if ('filter' in x) x.filter = [filter || '', b ? 'blur(' + b.toFixed(1) + 'px)' : ''].join(' ').trim() || 'none';
    x.drawImage(t, -pad, -pad, w + pad * 2, h + pad * 2); x.filter = 'none';
    return c;
  }
  /* bloom: beberapa lapis blur digabung di kanvas kecil, lalu sekali diperbesar (hemat waktu) */
  function bloom(ctx, src, w, h, layers, alpha) {
    let acc = null;
    layers.forEach(([amount, blurFrac, pre]) => {
      const s = small(src, 480, pre || 'brightness(1.05) contrast(1.5) saturate(1.1)', blurFrac || .035);
      if (!acc) { acc = mk(s.width, s.height); }
      acc._x.globalCompositeOperation = 'lighter'; acc._x.globalAlpha = amount; acc._x.drawImage(s, 0, 0);
    });
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.drawImage(acc, 0, 0, w, h); ctx.restore();
  }
  function fill(ctx, w, h, style, op, alpha) {
    ctx.save(); ctx.globalCompositeOperation = op || 'source-over'; ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.fillStyle = style; ctx.fillRect(0, 0, w, h); ctx.restore();
  }
  function radial(ctx, x, y, r, stops) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
  function vignette(ctx, w, h, strength, color) {
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.hypot(w, h) * .56);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, color || 'rgba(0,0,0,1)');
    fill(ctx, w, h, g, 'multiply', strength);
  }

  /* ---- tile noise (dibuat sekali, per-piksel hanya di tile kecil) ---- */
  let grainTile = null, dustTile = null;
  function getGrain() {
    if (grainTile) return grainTile;
    const n = 256, c = mk(n, n), x = c._x, d = x.createImageData(n, n), r = rngOf(90210);
    for (let i = 0; i < n * n; i++) {
      const v = 128 + (r() + r() + r() - 1.5) * 110, j = i * 4;
      d.data[j] = d.data[j + 1] = d.data[j + 2] = Math.max(0, Math.min(255, v)); d.data[j + 3] = 255;
    }
    x.putImageData(d, 0, 0); grainTile = c; return c;
  }
  function getDust() { // bintik putih acak pada transparan (untuk VHS / garis tracking)
    if (dustTile) return dustTile;
    const n = 256, c = mk(n, n), x = c._x, d = x.createImageData(n, n), r = rngOf(777);
    for (let i = 0; i < n * n; i++) { const j = i * 4, v = r(); d.data[j] = d.data[j + 1] = d.data[j + 2] = 255; d.data[j + 3] = v > .82 ? (v - .82) / .18 * 255 : 0; }
    x.putImageData(d, 0, 0); dustTile = c; return c;
  }
  function patternFill(ctx, w, h, tile, scale, seed, op, alpha) {
    const p = ctx.createPattern(tile, 'repeat'), r = rngOf(seed * 31 + 7);
    if (p.setTransform) p.setTransform(new DOMMatrix([scale, 0, 0, scale, Math.floor(r() * 256 * scale), Math.floor(r() * 256 * scale)]));
    fill(ctx, w, h, p, op, alpha);
  }
  function grain(ctx, w, h, seed, amount, op) {
    patternFill(ctx, w, h, getGrain(), Math.max(1, Math.min(w, h) / 1100), seed, op || 'overlay', amount);
  }

  /* ---- sprite kilau & hati (dibuat sekali) ---- */
  const sprites = {};
  function sparkleSprite(key, core, glow, rays) {
    if (sprites[key]) return sprites[key];
    const n = 256, c = mk(n, n), x = c._x, m = n / 2;
    x.globalCompositeOperation = 'lighter';
    x.fillStyle = radial(x, m, m, m * .55, [[0, glow.replace('A', '.85')], [.25, glow.replace('A', '.35')], [1, glow.replace('A', '0')]]); x.fillRect(0, 0, n, n);
    const ray = (ang, len, wid, a) => {
      x.save(); x.translate(m, m); x.rotate(ang);
      const g = x.createLinearGradient(-len, 0, len, 0);
      g.addColorStop(0, core.replace('A', '0')); g.addColorStop(.5, core.replace('A', a)); g.addColorStop(1, core.replace('A', '0'));
      x.fillStyle = g; x.beginPath(); x.moveTo(-len, 0); x.quadraticCurveTo(0, -wid, len, 0); x.quadraticCurveTo(0, wid, -len, 0); x.fill(); x.restore();
    };
    (rays || [[0, 1, .05, 1], [Math.PI / 2, 1, .05, 1], [Math.PI / 4, .45, .03, .7], [-Math.PI / 4, .45, .03, .7]]).forEach(([a, l, wd, al]) => ray(a, m * l, m * wd, String(al)));
    x.fillStyle = radial(x, m, m, m * .1, [[0, core.replace('A', '1')], [1, core.replace('A', '0')]]); x.fillRect(0, 0, n, n);
    sprites[key] = c; return c;
  }
  function heartSprite(color) {
    const key = 'h' + color; if (sprites[key]) return sprites[key];
    const n = 160, c = mk(n, n), x = c._x, k = n * .62 / 32;
    if ('filter' in x) x.filter = 'blur(' + (n * .018).toFixed(1) + 'px)';
    x.translate(n / 2, n / 2); x.beginPath();
    for (let i = 0; i <= 64; i++) { const t = i / 64 * TAU, s = Math.sin(t); x.lineTo(16 * s * s * s * k, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) * k); }
    x.closePath();
    const g = x.createRadialGradient(0, 0, 0, 0, 0, n * .4); g.addColorStop(0, color.replace('A', '.55')); g.addColorStop(.7, color.replace('A', '.75')); g.addColorStop(1, color.replace('A', '.95'));
    x.fillStyle = g; x.fill();
    x.lineWidth = n * .03; x.strokeStyle = color.replace('A', '1'); x.stroke();
    sprites[key] = c; return c;
  }
  /* titik terang foto (dari versi mini) untuk tempat kilau */
  function brightSpots(src, seed, count, keep) {
    const s = small(src, 96), w = s.width, h = s.height, x = s.getContext('2d', { willReadFrequently: true });
    let d; try { d = x.getImageData(0, 0, w, h).data; } catch (e) { return []; }
    const pts = [];
    for (let y = 1; y < h - 1; y++) for (let i = 1; i < w - 1; i++) {
      const j = (y * w + i) * 4, l = d[j] * .3 + d[j + 1] * .59 + d[j + 2] * .11;
      const u = (i + .5) / w, v = (y + .5) / h, dx = (u - .5) * 2, dy = (v - .45) * 2;
      if (l > 200 && (!keep || dx * dx + dy * dy > keep)) pts.push([u, v, l]);
    }
    const r = rngOf(seed * 13 + 5), out = [];
    pts.sort((a, b) => b[2] - a[2]);
    const pool = pts.slice(0, Math.max(count * 6, 40));
    for (let i = 0; i < count && pool.length; i++) { const k = Math.floor(r() * pool.length); out.push(pool.splice(k, 1)[0]); }
    return out;
  }
  /* titik acak yang menjauhi tengah (wajah) */
  function edgePoint(r, w, h, keep) {
    for (let i = 0; i < 12; i++) {
      const x = r() * w, y = r() * h, dx = (x - w / 2) / (w / 2), dy = (y - h * .45) / (h / 2);
      if (dx * dx + dy * dy > (keep == null ? .5 : keep) || r() < .08) return [x, y];
    }
    return [r() < .5 ? r() * w * .2 : w - r() * w * .2, r() * h];
  }
  function stampDate() {
    const d = new Date(), M = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    return M[d.getMonth()] + ' ' + String(d.getDate()).padStart(2, '0') + ' ' + d.getFullYear();
  }

  /* ---------------- EFEK ---------------- */
  const EFFECTS = [
    { id: 'none', name: 'Tanpa Efek', apply: c => c },

    { id: 'glow', name: 'Glow Lembut', apply(src, seed) {
      const w = src.width, h = src.height, c = base(src, 'brightness(1.03) saturate(1.1)'), x = c._x;
      bloom(x, src, w, h, [[.55, .03, 'brightness(1.1) contrast(1.7) saturate(1.15)'], [.25, .09, 'brightness(1.05)']]);
      fill(x, w, h, 'rgb(255,205,175)', 'soft-light', .3);
      return c;
    } },

    { id: 'film', name: 'Film Grain', apply(src, seed) {
      const w = src.width, h = src.height, S = Math.min(w, h), c = base(src, 'contrast(1.08) saturate(.88) sepia(.14)'), x = c._x, r = rngOf(seed * 101 + 3);
      fill(x, w, h, 'rgb(38,30,22)', 'screen', .55);
      fill(x, w, h, 'rgb(255,236,205)', 'multiply', .35);
      vignette(x, w, h, .45);
      grain(x, w, h, seed, .32);
      x.save();
      for (let i = 0; i < 46; i++) { // debu
        const px = r() * w, py = r() * h, rad = S * (.0008 + r() * .0026);
        x.fillStyle = r() < .6 ? 'rgba(255,250,235,' + (.35 + r() * .45) + ')' : 'rgba(20,14,8,' + (.3 + r() * .4) + ')';
        x.beginPath(); x.ellipse(px, py, rad, rad * (.5 + r() * .8), r() * TAU, 0, TAU); x.fill();
      }
      x.lineCap = 'round';
      for (let i = 0; i < 4; i++) { // serat rambut halus
        const px = r() * w, py = r() * h, L = S * (.03 + r() * .06), a = r() * TAU;
        x.strokeStyle = r() < .5 ? 'rgba(255,250,235,.45)' : 'rgba(25,18,10,.4)'; x.lineWidth = Math.max(1, S * .0011);
        x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + 1) * L * .6, py + Math.sin(a + 1) * L * .6, px + Math.cos(a) * L, py + Math.sin(a) * L); x.stroke();
      }
      x.restore();
      return c;
    } },

    { id: 'leak', name: 'Light Leak', apply(src, seed) {
      const w = src.width, h = src.height, M = Math.max(w, h), c = base(src, 'saturate(1.06) contrast(1.04)'), x = c._x, r = rngOf(seed * 57 + 11);
      const side = r() < .5 ? 0 : 1, lx = side ? w : 0;
      x.save(); x.globalCompositeOperation = 'screen';
      x.fillStyle = radial(x, lx + (side ? -1 : 1) * w * .02, h * (.15 + r() * .3), M * (.55 + r() * .2), [[0, 'rgba(255,170,70,.95)'], [.35, 'rgba(255,92,60,.55)'], [.7, 'rgba(255,60,120,.18)'], [1, 'rgba(255,60,120,0)']]);
      x.fillRect(0, 0, w, h);
      x.fillStyle = radial(x, (1 - side) * w, h * (.75 + r() * .2), M * (.35 + r() * .15), [[0, 'rgba(255,120,170,.7)'], [.5, 'rgba(255,80,140,.25)'], [1, 'rgba(255,80,140,0)']]);
      x.fillRect(0, 0, w, h);
      const bx = w * (side ? .72 + r() * .1 : .18 + r() * .1), bw = w * (.06 + r() * .06);
      const g = x.createLinearGradient(bx - bw, 0, bx + bw, 0);
      g.addColorStop(0, 'rgba(255,200,120,0)'); g.addColorStop(.5, 'rgba(255,200,120,.28)'); g.addColorStop(1, 'rgba(255,200,120,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.restore();
      fill(x, w, h, 'rgb(255,190,140)', 'soft-light', .25);
      return c;
    } },

    { id: 'dreamy', name: 'Dreamy', apply(src, seed) {
      const w = src.width, h = src.height, c = base(src, 'brightness(1.05) saturate(1.05) contrast(.94)'), x = c._x;
      bloom(x, src, w, h, [[.4, .05, 'brightness(1.1) contrast(1.2)']]);
      fill(x, w, h, 'rgb(255,200,232)', 'soft-light', .4);
      const v = x.createRadialGradient(w / 2, h * .45, Math.min(w, h) * .32, w / 2, h * .45, Math.hypot(w, h) * .55);
      v.addColorStop(0, 'rgba(255,230,245,0)'); v.addColorStop(.6, 'rgba(255,215,238,.45)'); v.addColorStop(1, 'rgba(250,205,235,.9)');
      fill(x, w, h, v, 'screen', .85);
      const r = rngOf(seed * 7 + 2), S = Math.min(w, h), sp = sparkleSprite('soft', 'rgba(255,255,255,A)', 'rgba(255,200,235,A)');
      x.save(); x.globalCompositeOperation = 'screen';
      for (let i = 0; i < 14; i++) { const [px, py] = edgePoint(r, w, h, .7), s = S * (.03 + r() * .05); x.globalAlpha = .5 + r() * .5; x.drawImage(sp, px - s / 2, py - s / 2, s, s); }
      x.restore();
      return c;
    } },

    { id: 'glitter', name: 'Glitter', apply(src, seed) {
      const w = src.width, h = src.height, S = Math.min(w, h), c = base(src, 'brightness(1.04) contrast(1.05) saturate(1.12)'), x = c._x, r = rngOf(seed * 19 + 4);
      bloom(x, src, w, h, [[.22, .025, 'brightness(1.1) contrast(1.8)']]);
      const sp = sparkleSprite('white', 'rgba(255,255,255,A)', 'rgba(255,240,210,A)'), sp2 = sparkleSprite('pink', 'rgba(255,255,255,A)', 'rgba(255,150,210,A)');
      x.save(); x.globalCompositeOperation = 'lighter';
      brightSpots(src, seed, 10, .3).forEach(([u, v]) => { const s = S * (.07 + r() * .1); x.globalAlpha = .7 + r() * .3; x.drawImage(r() < .7 ? sp : sp2, u * w - s / 2, v * h - s / 2, s, s); });
      for (let i = 0; i < 14; i++) { const [px, py] = edgePoint(r, w, h, .55), s = S * (.05 + r() * .1); x.globalAlpha = .55 + r() * .45; x.drawImage(r() < .5 ? sp : sp2, px - s / 2, py - s / 2, s, s); }
      x.restore();
      x.save(); // serbuk glitter halus
      const cols = ['255,255,255', '255,228,150', '255,170,220', '190,230,255'];
      for (let i = 0; i < 180; i++) {
        const [px, py] = edgePoint(r, w, h, .4), rad = S * (.0015 + r() * .004);
        x.fillStyle = 'rgba(' + cols[Math.floor(r() * 4)] + ',' + (.45 + r() * .55) + ')';
        x.beginPath(); x.arc(px, py, rad, 0, TAU); x.fill();
      }
      x.restore();
      return c;
    } },

    { id: 'love', name: 'Love Bokeh', apply(src, seed) {
      const w = src.width, h = src.height, S = Math.min(w, h), c = base(src, 'brightness(1.04) saturate(1.1)'), x = c._x, r = rngOf(seed * 23 + 9);
      fill(x, w, h, 'rgb(70,10,40)', 'screen', .35);
      bloom(x, src, w, h, [[.25, .04]]);
      const sprs = [heartSprite('rgba(255,90,140,A)'), heartSprite('rgba(255,160,190,A)'), heartSprite('rgba(255,225,200,A)'), heartSprite('rgba(235,40,90,A)')];
      x.save(); x.globalCompositeOperation = 'screen';
      for (let i = 0; i < 26; i++) {
        const [px, py] = edgePoint(r, w, h, .6), s = S * (.06 + Math.pow(r(), 1.6) * .17);
        const k = Math.floor(r() * sprs.length), solid = k !== 2 && r() < .45; // hati krem selalu 'screen' (tidak kusam)
        x.globalAlpha = (.5 + r() * .45) * (solid ? .7 : 1); x.globalCompositeOperation = solid ? 'source-over' : 'screen';
        x.save(); x.translate(px, py); x.rotate((r() - .5) * .6); x.drawImage(sprs[k], -s / 2, -s / 2, s, s); x.restore();
      }
      x.restore();
      return c;
    } },

    { id: 'vhs', name: 'Retro VHS', apply(src, seed) {
      const w = src.width, h = src.height, S = Math.min(w, h), r = rngOf(seed * 41 + 1);
      const F = 'saturate(1.3) contrast(1.1) brightness(1.03)';
      // pisah kanal: kanal merah digeser ke kanan (aberasi kromatik)
      const c = base(src, F), x = c._x, red = base(src, F), dx = Math.max(1, Math.round(w * .004));
      fill(x, w, h, '#00ffff', 'multiply'); fill(red._x, w, h, '#ff0000', 'multiply');
      x.globalCompositeOperation = 'lighter'; x.drawImage(red, dx, 0); x.drawImage(red, 0, 0, dx, h, 0, 0, dx, h);
      x.globalCompositeOperation = 'source-over'; red.width = 0;
      fill(x, w, h, 'rgb(40,30,70)', 'screen', .35);
      // pita tracking
      const by = h * (.62 + r() * .3), bh = h * (.018 + r() * .02), sh = w * (.006 + r() * .01);
      x.drawImage(c, 0, by, w, bh, sh, by, w, bh);
      x.save(); x.beginPath(); x.rect(0, by, w, bh); x.clip(); patternFill(x, w, h, getDust(), Math.max(1, S / 700), seed + 3, 'screen', .55); x.restore();
      // garis scan
      const lt = mk(1, 4); lt._x.fillStyle = 'rgba(0,0,0,.28)'; lt._x.fillRect(0, 2, 1, 2);
      const sc = Math.max(1, h / 720);
      const p = x.createPattern(lt, 'repeat'); if (p.setTransform) p.setTransform(new DOMMatrix([sc, 0, 0, sc, 0, 0]));
      fill(x, w, h, p, 'source-over', 1);
      grain(x, w, h, seed, .25);
      vignette(x, w, h, .35);
      // teks OSD VCR
      const fs = S * .05, m = S * .05, font = '700 ' + Math.round(fs) + 'px "Courier New", "Space Grotesk", monospace';
      const osd = (str, tx, ty, align) => {
        x.save(); x.font = font; x.textAlign = align; x.textBaseline = 'alphabetic';
        if ('letterSpacing' in x) x.letterSpacing = Math.round(fs * .08) + 'px';
        x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = fs * .25;
        x.fillStyle = 'rgba(255,40,80,.85)'; x.fillText(str, tx - fs * .05, ty);
        x.fillStyle = 'rgba(40,230,255,.85)'; x.fillText(str, tx + fs * .05, ty);
        x.shadowBlur = fs * .15; x.shadowColor = 'rgba(255,255,255,.6)'; x.fillStyle = '#f4f7ff'; x.fillText(str, tx, ty);
        x.restore();
      };
      osd('PLAY', m + fs * 1.1, m + fs, 'left');
      x.save(); x.fillStyle = '#f4f7ff'; x.shadowColor = 'rgba(255,255,255,.6)'; x.shadowBlur = fs * .15;
      x.beginPath(); x.moveTo(m, m + fs * .2); x.lineTo(m + fs * .75, m + fs * .6); x.lineTo(m, m + fs); x.closePath(); x.fill(); x.restore();
      const t = (seed % 60), sec = String(Math.floor(r() * 60)).padStart(2, '0');
      osd('SP  0:' + String(t).padStart(2, '0') + ':' + sec, m, h - m, 'left');
      osd(stampDate(), w - m, h - m, 'right');
      return c;
    } },

    { id: 'y2k', name: 'Y2K Chrome', apply(src, seed) {
      const w = src.width, h = src.height, S = Math.min(w, h), c = base(src, 'contrast(1.1) saturate(1.12) brightness(1.03)'), x = c._x, r = rngOf(seed * 29 + 6);
      const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgb(170,190,255)'); g.addColorStop(.5, 'rgb(255,255,255)'); g.addColorStop(1, 'rgb(255,185,240)');
      fill(x, w, h, g, 'soft-light', .5);
      const flare = sparkleSprite('flare', 'rgba(255,255,255,A)', 'rgba(185,165,255,A)', [[0, 1, .035, 1], [Math.PI / 2, .62, .035, 1], [Math.PI / 4, .28, .02, .6], [-Math.PI / 4, .28, .02, .6]]);
      const pts = brightSpots(src, seed, 4, .35).map(([u, v]) => [u * w, v * h]);
      while (pts.length < 7) pts.push(edgePoint(r, w, h, .6));
      x.save(); x.globalCompositeOperation = 'lighter';
      pts.forEach(([px, py], i) => {
        const s = S * (i < 2 ? .34 + r() * .14 : .12 + r() * .12);
        x.globalAlpha = .9; x.drawImage(flare, px - s / 2, py - s / 2, s, s);
        if (i < 2) { // streak anamorfik biru (elips lembut)
          const L = S * (.28 + r() * .18);
          x.save(); x.translate(px, py); x.scale(1, .035); x.globalAlpha = 1;
          x.fillStyle = radial(x, 0, 0, L, [[0, 'rgba(200,220,255,.85)'], [.35, 'rgba(130,165,255,.4)'], [1, 'rgba(90,130,255,0)']]);
          x.fillRect(-L, -L, L * 2, L * 2); x.restore();
        }
      });
      x.restore();
      // bintang chrome solid di sudut (gaya stiker Y2K)
      const chrome = (cx, cy, rad) => {
        x.save(); x.beginPath(); const k = .12;
        x.moveTo(cx, cy - rad); x.quadraticCurveTo(cx + rad * k, cy - rad * k, cx + rad, cy); x.quadraticCurveTo(cx + rad * k, cy + rad * k, cx, cy + rad);
        x.quadraticCurveTo(cx - rad * k, cy + rad * k, cx - rad, cy); x.quadraticCurveTo(cx - rad * k, cy - rad * k, cx, cy - rad); x.closePath();
        const cg = x.createLinearGradient(cx - rad, cy - rad, cx + rad, cy + rad);
        cg.addColorStop(0, '#ffffff'); cg.addColorStop(.35, '#b8c4ff'); cg.addColorStop(.55, '#ffffff'); cg.addColorStop(.8, '#ffc8f2'); cg.addColorStop(1, '#ffffff');
        x.shadowColor = 'rgba(120,90,255,.55)'; x.shadowBlur = rad * .5; x.fillStyle = cg; x.fill();
        x.shadowBlur = 0; x.lineWidth = Math.max(1, rad * .05); x.strokeStyle = 'rgba(255,255,255,.95)'; x.stroke(); x.restore();
      };
      const corner = r() < .5;
      chrome(corner ? w * .1 : w * .9, h * .1, S * .055); chrome(corner ? w * .17 : w * .83, h * .17, S * .028);
      chrome(corner ? w * .9 : w * .1, h * .88, S * .045);
      return c;
    } },

    { id: 'polaroid', name: 'Polaroid Pudar', apply(src, seed) {
      const w = src.width, h = src.height, c = base(src, 'contrast(.86) saturate(.8) brightness(1.06) sepia(.12)'), x = c._x;
      fill(x, w, h, 'rgb(60,48,80)', 'screen', .32);
      fill(x, w, h, 'rgb(255,243,222)', 'multiply', .55);
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgb(120,200,210)'); g.addColorStop(1, 'rgb(255,190,140)');
      fill(x, w, h, g, 'soft-light', .3);
      vignette(x, w, h, .22, 'rgba(90,60,40,1)');
      grain(x, w, h, seed, .18);
      return c;
    } },

    { id: 'sunflare', name: 'Sun Flare', apply(src, seed) {
      const w = src.width, h = src.height, S = Math.min(w, h), M = Math.max(w, h), c = base(src, 'brightness(1.03) saturate(1.1) contrast(1.02)'), x = c._x, r = rngOf(seed * 61 + 8);
      const left = r() < .5, sx = left ? w * (.06 + r() * .1) : w * (.84 + r() * .1), sy = h * (.04 + r() * .1);
      fill(x, w, h, 'rgb(255,180,110)', 'soft-light', .35);
      x.save(); x.globalCompositeOperation = 'screen';
      x.fillStyle = radial(x, sx, sy, M * 1.1, [[0, 'rgba(255,170,80,.55)'], [.4, 'rgba(255,140,60,.18)'], [1, 'rgba(255,120,60,0)']]); x.fillRect(0, 0, w, h);
      x.fillStyle = radial(x, sx, sy, S * .42, [[0, 'rgba(255,255,240,1)'], [.12, 'rgba(255,245,210,.95)'], [.35, 'rgba(255,200,120,.45)'], [1, 'rgba(255,180,100,0)']]); x.fillRect(0, 0, w, h);
      // sinar
      for (let i = 0; i < 9; i++) {
        const a = r() * TAU, L = S * (.35 + r() * .5), wd = S * (.006 + r() * .012);
        x.save(); x.translate(sx, sy); x.rotate(a);
        const g = x.createLinearGradient(0, 0, L, 0); g.addColorStop(0, 'rgba(255,240,200,.45)'); g.addColorStop(1, 'rgba(255,220,160,0)');
        x.fillStyle = g; x.beginPath(); x.moveTo(0, -wd); x.lineTo(L, 0); x.lineTo(0, wd); x.closePath(); x.fill(); x.restore();
      }
      // ghost lensa sepanjang garis matahari → tengah
      const vx = w / 2 - sx, vy = h / 2 - sy;
      [[.55, .035, 'rgba(255,200,120,A)'], [.85, .06, 'rgba(140,255,200,A)'], [1.15, .02, 'rgba(255,150,200,A)'], [1.45, .09, 'rgba(160,190,255,A)'], [1.7, .04, 'rgba(255,210,140,A)']].forEach(([t, rf, col]) => {
        const gx = sx + vx * t, gy = sy + vy * t, gr = S * rf;
        x.fillStyle = radial(x, gx, gy, gr, [[0, col.replace('A', '.12')], [.8, col.replace('A', '.22')], [.92, col.replace('A', '.35')], [1, col.replace('A', '0')]]);
        x.beginPath(); x.arc(gx, gy, gr, 0, TAU); x.fill();
      });
      x.restore();
      return c;
    } }
  ];

  PB.EFFECTS = EFFECTS;
})();
