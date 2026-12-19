/* Template "Judul Kekinian" (dimuat setelah themes-special.js): bingkai dengan judul besar ala Gen-Z.
   Judul = pahlawan bingkai, gaya dekorasi mengikuti judulnya. Canvas 2D murni, tanpa gambar eksternal. */
(function () {
  const PB = window.PB;
  if (!PB || !PB.TK || !PB.THEMES) return;
  const TK = PB.TK;
  const { rr, setFont, text, brand, shadowOn, shadowOff, hx, fk, sparkle, chromeSparkle, heartSticker, starShape, squiggle, smiley, tape, bow, ymd } = TK;
  const TAU = Math.PI * 2;
  const POP = 'Poppins, sans-serif', PLAY = '"Playfair Display", serif', GROT = '"Space Grotesk", sans-serif',
    BEBAS = '"Bebas Neue", sans-serif', ORB = 'Orbitron, sans-serif', FRED = 'Fredoka, sans-serif', PACI = 'Pacifico, cursive',
    GV = '"Great Vibes", cursive', CAV = 'Caveat, cursive', CORM = '"Cormorant Garamond", serif', MONO = 'Consolas, "Courier New", monospace';

  /* ---------------- HELPER ---------------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const bmin = s => Math.min(s.w, s.h);
  const narrow = r => r.w < 800;
  const rng = seed => PB.rng(seed);
  function lin(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(s => g.addColorStop(s[0], s[1])); return g;
  }
  function radG(ctx, x, y, r0, r1, stops) {
    const g = ctx.createRadialGradient(x, y, Math.max(0, r0), x, y, Math.max(1, r1));
    stops.forEach(s => g.addColorStop(s[0], s[1])); return g;
  }
  function glow(ctx, x, y, r, rgb, a) {
    ctx.fillStyle = radG(ctx, x, y, 0, r, [[0, `rgba(${rgb},${a})`], [.5, `rgba(${rgb},${(a * .35).toFixed(3)})`], [1, `rgba(${rgb},0)`]]);
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  function measure(ctx, str, size, weight, fam, ls) {
    setFont(ctx, weight, size, fam, ls); const w = ctx.measureText(str || '').width;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    return w;
  }
  function fitSize(ctx, str, size, weight, fam, maxW, ls) {
    let s = size; while (s > 8 && measure(ctx, str, s, weight, fam, ls) > maxW) s *= .94; return s;
  }
  function hhmm() { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  const year = () => new Date().getFullYear();
  function safe(t) {
    ['bg', 'panel', 'under', 'over', 'stickers', 'header', 'footer'].forEach(k => {
      const f = t[k]; if (!f) return;
      t[k] = function (ctx, a, b, c) { ctx.save(); try { return f.call(this, ctx, a, b, c); } finally { ctx.restore(); } };
    });
    return t;
  }
  /* Titik acak di tepi kiri/kanan panel */
  function edge(p, n, seed, fn) {
    const r = rng(seed), H = TK.H, m = Math.max(24, p.w * .055);
    for (let k = 0; k < n; k++) { const left = k % 2 === 0, x = left ? p.x + 10 + r() * m : p.x + p.w - 10 - r() * m; fn(x, 40 + r() * (H - 80), r(), k); }
  }
  function grain(ctx, n, seed, dark, light) {
    const r = rng(seed), W = TK.W, H = TK.H;
    for (let k = 0; k < n; k++) { ctx.fillStyle = r() > .5 ? dark : light; ctx.fillRect(r() * W, r() * H, 2, 2); }
  }

  /* Teks judul berlapis: outline luar, ekstrusi 3D, outline, isi (warna/gradien), glow */
  function hero(ctx, str, cx, cy, o) {
    o = Object.assign({ weight: 700, fam: POP, ls: 0, fill: '#fff', size: 40 }, o);
    const s = o.maxW ? fitSize(ctx, str, o.size, o.weight, o.fam, o.maxW, o.ls) : o.size;
    ctx.save(); ctx.translate(cx, cy);
    if (o.rot) ctx.rotate(o.rot);
    if (o.skew) ctx.transform(1, 0, o.skew, 1, 0, 0);
    setFont(ctx, o.weight, s, o.fam, o.ls);
    ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.miterLimit = 2;
    const tw = ctx.measureText(str).width, Y = s * (o.oy || 0);
    if (o.outer) {
      if (o.shadow) shadowOn(ctx, o.shadow, s * .22, s * .07);
      ctx.strokeStyle = o.outer; ctx.lineWidth = s * (o.outerW || .3); ctx.strokeText(str, 0, Y); shadowOff(ctx);
    }
    if (o.ext) {
      const [dx, dy, col] = o.ext, n = clamp(Math.round(Math.hypot(dx, dy) * s / 1.5), 2, 24);
      if (o.shadow && !o.outer) shadowOn(ctx, o.shadow, s * .2, s * .06);
      ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = o.stroke ? s * (o.strokeW || .1) : 0;
      for (let k = n; k >= 1; k--) { const ox = dx * s * k / n, oy = Y + dy * s * k / n; if (o.stroke) ctx.strokeText(str, ox, oy); ctx.fillText(str, ox, oy); }
      shadowOff(ctx);
    }
    if (o.stroke) {
      if (o.shadow && !o.outer && !o.ext) shadowOn(ctx, o.shadow, s * .22, s * .06);
      ctx.strokeStyle = o.stroke; ctx.lineWidth = s * (o.strokeW || .1); ctx.strokeText(str, 0, Y); shadowOff(ctx);
    }
    if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = s * .4; }
    else if (o.shadow && !o.outer && !o.ext && !o.stroke) shadowOn(ctx, o.shadow, s * .2, s * .06);
    const ax = ctx.textAlign === 'center' ? 0 : ctx.textAlign === 'right' ? -tw : 0;
    ctx.fillStyle = typeof o.fill === 'function' ? o.fill(ctx, s, tw, ax, Y) : o.fill;
    ctx.fillText(str, 0, Y);
    if (o.glow) { ctx.shadowBlur = s * .12; ctx.fillText(str, 0, Y); }
    ctx.restore();
    return { s, tw };
  }
  /* Baris judul: gabungan beberapa bagian (teks berbeda font / ikon), otomatis muat lebar */
  function tp(str, st) {
    st = st || {};
    return { k: st.k || 1, dy: st.dy || 0,
      w: (ctx, s) => measure(ctx, str, s, st.weight || 700, st.fam || POP, st.ls || 0) * (st.wk || 1),
      draw: (ctx, x, y, s) => hero(ctx, str, x, y, Object.assign({}, st, { size: s, maxW: 0 })) };
  }
  const gp = (wk, fn, k, dy) => ({ k: k || 1, dy: dy || 0, w: (ctx, s) => s * wk, draw: (ctx, x, y, s) => fn(x, y, s) });
  function row(ctx, parts, cx, cy, size, maxW, gapK) {
    let gap = size * (gapK == null ? .2 : gapK);
    const ws = parts.map(p => p.w(ctx, size * p.k));
    const tot = ws.reduce((a, b) => a + b, 0) + gap * (parts.length - 1), f = Math.min(1, maxW / tot);
    size *= f; gap *= f;
    let x = cx - tot * f / 2;
    parts.forEach((p, i) => { const w = ws[i] * f; p.draw(ctx, x + w / 2, cy + p.dy * size, size * p.k); x += w + gap; });
    return { s: size, w: tot * f };
  }
  /* Label kecil (stiker teks). anchor: 'tl' | 'tr' | 'c' */
  function tag(ctx, str, x, y, fs, o) {
    o = Object.assign({ bg: '#fff', color: '#111', fam: POP, weight: 700, ls: .06, padX: .6, padY: .42, rad: .3, anchor: 'tl' }, o);
    const tw = measure(ctx, str, fs, o.weight, o.fam, o.ls), w = tw + fs * o.padX * 2, h = fs * (1 + o.padY * 2);
    const x0 = o.anchor === 'tr' ? x - w : o.anchor === 'c' ? x - w / 2 : x, y0 = o.anchor === 'c' ? y - h / 2 : y;
    ctx.save();
    if (o.rot) { ctx.translate(x0 + w / 2, y0 + h / 2); ctx.rotate(o.rot); ctx.translate(-(x0 + w / 2), -(y0 + h / 2)); }
    if (o.hard) { ctx.fillStyle = o.hard; rr(ctx, x0 + fs * .18, y0 + fs * .18, w, h, h * o.rad); ctx.fill(); }
    if (o.shadow) shadowOn(ctx, o.shadow, fs * .5, fs * .15);
    ctx.fillStyle = o.bg; rr(ctx, x0, y0, w, h, h * o.rad); ctx.fill(); shadowOff(ctx);
    if (o.border) { ctx.strokeStyle = o.border; ctx.lineWidth = o.bw || Math.max(1.5, fs * .1); rr(ctx, x0, y0, w, h, h * o.rad); ctx.stroke(); }
    text(ctx, str, x0 + w / 2 + fs * o.ls * .5, y0 + h / 2 + fs * .04, { size: fs, fam: o.fam, weight: o.weight, color: o.color, ls: o.ls });
    ctx.restore();
    return { w, h };
  }
  /* Logo di atas "chip" (agar logo oranye tetap terbaca di latar ramai) */
  function logoChip(ctx, T, cx, cy, maxW, maxH, o) {
    o = o || {};
    let w = maxW * .6, h = maxH;
    if (T.logo) { const sc = Math.min(maxW / T.logo.width, maxH * 1.25 / T.logo.height); w = T.logo.width * sc; h = T.logo.height * sc; }
    const px = h * .45, py = h * .2, W2 = w + px * 2, H2 = h + py * 2;
    ctx.save();
    if (o.rot) { ctx.translate(cx, cy); ctx.rotate(o.rot); ctx.translate(-cx, -cy); }
    if (o.hard) { ctx.fillStyle = o.hard; rr(ctx, cx - W2 / 2 + H2 * .1, cy - H2 / 2 + H2 * .1, W2, H2, H2 * (o.rad == null ? .5 : o.rad)); ctx.fill(); }
    if (o.shadow) shadowOn(ctx, o.shadow, H2 * .35, H2 * .1);
    ctx.fillStyle = o.bg || '#fff'; rr(ctx, cx - W2 / 2, cy - H2 / 2, W2, H2, H2 * (o.rad == null ? .5 : o.rad)); ctx.fill(); shadowOff(ctx);
    if (o.border) { ctx.strokeStyle = o.border; ctx.lineWidth = o.bw || Math.max(2, H2 * .05); rr(ctx, cx - W2 / 2, cy - H2 / 2, W2, H2, H2 * (o.rad == null ? .5 : o.rad)); ctx.stroke(); }
    brand(ctx, T, cx, cy, maxW, maxH, { color: o.color || '#222', fam: POP, weight: 800, logoColor: o.logoColor });
    ctx.restore();
  }
  /* Footer standar: teks footer, hashtag, logo, tanggal */
  function foot(ctx, r, T, o) {
    const cx = r.x + r.w / 2, k = fk(r), P = o.pos || [.18, .44, .7, .9];
    text(ctx, T.footer, cx, hx(r, P[0]), { size: (o.size || 36) * k, fam: o.fam || POP, weight: o.weight || 700, color: o.color, ls: o.ls || 0, maxW: r.w * .86, shadow: o.shadow });
    if (T.hashtag) tag(ctx, T.hashtag, cx, hx(r, P[1]), 22 * k, Object.assign({ anchor: 'c', rad: .5, ls: .03 }, o.tag));
    const lh = Math.min(r.h * .15, 46 * k);
    if (o.chip) logoChip(ctx, T, cx, hx(r, P[2]), r.w * .3, lh * .78, o.chip);
    else brand(ctx, T, cx, hx(r, P[2]), r.w * .34, lh, Object.assign({ color: o.color, fam: POP, weight: 800 }, o.logo));
    text(ctx, T.date, cx, hx(r, P[3]), { size: 19 * k, fam: o.dateFam || POP, weight: 600, color: o.dateColor || o.color, ls: .12, maxW: r.w * .8 });
  }

  /* ---------------- STIKER & ORNAMEN ---------------- */
  function daisy(ctx, x, y, r, petal, center, rot, stroke) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.fillStyle = petal; if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1.5, r * .07); }
    for (let i = 0; i < 8; i++) {
      ctx.save(); ctx.rotate(i * TAU / 8); ctx.beginPath(); ctx.ellipse(0, -r * .55, r * .22, r * .46, 0, 0, TAU); ctx.fill(); if (stroke) ctx.stroke(); ctx.restore();
    }
    ctx.fillStyle = center; ctx.beginPath(); ctx.arc(0, 0, r * .3, 0, TAU); ctx.fill(); if (stroke) ctx.stroke();
    ctx.restore();
  }
  function groovy(ctx, x, y, r, petal, center, rot) { // bunga retro 70-an
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.fillStyle = petal; ctx.beginPath();
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6, px = Math.cos(a) * r * .55, py = Math.sin(a) * r * .55; ctx.moveTo(px + r * .45, py); ctx.arc(px, py, r * .45, 0, TAU); }
    ctx.fill(); ctx.fillStyle = center; ctx.beginPath(); ctx.arc(0, 0, r * .36, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(-r * .1, -r * .1, r * .1, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function cloud(ctx, x, y, w, fill) { // (x,y) = tengah bawah
    ctx.fillStyle = fill; ctx.beginPath();
    [[-.26, -.15, .17], [-.02, -.26, .25], [.25, -.16, .18]].forEach(([dx, dy, rr0]) => { ctx.moveTo(x + dx * w + rr0 * w, y + dy * w); ctx.arc(x + dx * w, y + dy * w, rr0 * w, 0, TAU); });
    rr(ctx, x - w * .44, y - w * .2, w * .88, w * .2, w * .1); ctx.fill();
  }
  function bolt(ctx, x, y, s, fill, stroke, rot) {
    const P = [[.12, -.5], [-.3, .08], [-.02, .08], [-.14, .5], [.32, -.12], [.04, -.12], [.2, -.5]];
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.beginPath();
    P.forEach(([u, v], i) => (i ? ctx.lineTo(u * s, v * s) : ctx.moveTo(u * s, v * s))); ctx.closePath();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = s * .08; ctx.lineJoin = 'round'; ctx.stroke(); }
    ctx.fillStyle = fill; ctx.fill(); ctx.restore();
  }
  function burst(ctx, x, y, R, n, fill, stroke, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.beginPath();
    for (let k = 0; k < n * 2; k++) { const a = k * Math.PI / n, d = k % 2 ? R * .8 : R; ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(2, R * .07); ctx.lineJoin = 'round'; ctx.stroke(); }
    ctx.restore();
  }
  function moon(ctx, x, y, R, fill, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.arc(R * .42, -R * .22, R * .82, 0, TAU, true);
    ctx.fillStyle = fill; ctx.fill('evenodd'); ctx.restore();
  }
  function cup(ctx, x, y, s, body, ink, steam) { // s = lebar cangkir, (x,y) = tengah
    const w = s, h = s * .78, top = y - h * .45;
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, s * .07); ctx.strokeStyle = ink;
    ctx.beginPath(); ctx.ellipse(x, y + h * .52, w * .66, h * .1, 0, 0, TAU); ctx.fillStyle = body; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + w * .5, y + h * .02, h * .2, -1.2, 1.3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - w * .5, top); ctx.lineTo(x + w * .5, top); ctx.lineTo(x + w * .38, y + h * .45); ctx.lineTo(x - w * .38, y + h * .45); ctx.closePath();
    ctx.fillStyle = body; ctx.fill(); ctx.stroke();
    ctx.fillStyle = ink; heartSticker(ctx, x, y + h * .02, w * .3, ink);
    if (steam !== false) [-.2, .05, .3].forEach((d, k) => squiggle(ctx, x + d * w - w * .05, top - h * .12 - k * 0, h * .5, w * .05, ink, Math.max(1.5, s * .05), -Math.PI / 2));
    ctx.restore();
  }
  function bean(ctx, x, y, s, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = '#5a3420'; ctx.beginPath(); ctx.ellipse(0, 0, s * .36, s * .5, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2e1a0f'; ctx.lineWidth = s * .07; ctx.beginPath(); ctx.moveTo(0, -s * .42); ctx.bezierCurveTo(-s * .14, -s * .1, s * .14, s * .1, 0, s * .42); ctx.stroke();
    ctx.restore();
  }
  function coin(ctx, x, y, R) {
    ctx.save(); shadowOn(ctx, 'rgba(0,40,20,.35)', R * .4, R * .12);
    ctx.fillStyle = radG(ctx, x - R * .3, y - R * .3, R * .1, R * 1.2, [[0, '#fff3b0'], [.5, '#f2c230'], [1, '#c48a12']]);
    ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill(); shadowOff(ctx);
    ctx.strokeStyle = 'rgba(140,90,10,.7)'; ctx.lineWidth = Math.max(1.5, R * .08); ctx.beginPath(); ctx.arc(x, y, R * .78, 0, TAU); ctx.stroke();
    text(ctx, 'Rp', x, y + R * .04, { size: R * .72, fam: BEBAS, weight: 400, color: '#9a6a0c' });
    ctx.restore();
  }
  function stamp(ctx, x, y, w, str, col, rot) {
    const h = w * .36;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.globalAlpha = .9;
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, h * .08); rr(ctx, -w / 2, -h / 2, w, h, h * .18); ctx.stroke();
    ctx.lineWidth = Math.max(1, h * .03); rr(ctx, -w / 2 + h * .12, -h / 2 + h * .12, w - h * .24, h - h * .24, h * .1); ctx.stroke();
    text(ctx, str, 0, h * .04, { size: h * .62, fam: BEBAS, weight: 400, color: col, ls: .08, maxW: w * .84 });
    ctx.restore();
  }
  function cursor(ctx, x, y, s, rot) { // ujung panah di (x,y)
    const P = [[0, 0], [0, 1], [.26, .76], [.44, 1.14], [.6, 1.06], [.42, .7], [.76, .7]];
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    shadowOn(ctx, 'rgba(0,0,0,.35)', s * .15, s * .06);
    ctx.beginPath(); P.forEach(([u, v], i) => (i ? ctx.lineTo(u * s, v * s) : ctx.moveTo(u * s, v * s))); ctx.closePath();
    ctx.fillStyle = '#fff'; ctx.fill(); shadowOff(ctx);
    ctx.strokeStyle = '#111'; ctx.lineWidth = Math.max(1.5, s * .07); ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
  }
  function battery(ctx, x, y, h, col) { // (x,y) = kiri atas
    const w = h * 2;
    ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, h * .12);
    rr(ctx, x, y, w, h, h * .22); ctx.stroke();
    ctx.fillStyle = '#fff'; rr(ctx, x + w + h * .06, y + h * .3, h * .14, h * .4, h * .05); ctx.fill();
    ctx.fillStyle = col; rr(ctx, x + h * .18, y + h * .18, w - h * .36, h - h * .36, h * .1); ctx.fill();
    ctx.restore();
  }
  function ticketPath(ctx, x, y, w, h, nr) {
    const my = y + h / 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, my - nr);
    ctx.arc(x + w, my, nr, -Math.PI / 2, Math.PI / 2, true); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, my + nr);
    ctx.arc(x, my, nr, Math.PI / 2, -Math.PI / 2, true); ctx.closePath();
  }
  function archPath(ctx, x, y, w, h, R, rb, keep) {
    R = Math.min(R, w / 2, h * .6); rb = Math.min(rb || 0, w / 2, h / 2);
    if (!keep) ctx.beginPath();
    ctx.moveTo(x, y + R); ctx.arcTo(x, y, x + R, y, R); ctx.lineTo(x + w - R, y); ctx.arcTo(x + w, y, x + w, y + R, R);
    ctx.lineTo(x + w, y + h - rb); ctx.arcTo(x + w, y + h, x + w - rb, y + h, rb); ctx.lineTo(x + rb, y + h); ctx.arcTo(x, y + h, x, y + h - rb, rb); ctx.closePath();
  }
  function scallop(ctx, x, y, w, h, sr) {
    ctx.beginPath(); ctx.rect(x, y, w, h);
    const nx = Math.max(3, Math.round(w / (sr * 1.7))), ny = Math.max(3, Math.round(h / (sr * 1.7)));
    const dot = (cx, cy) => { ctx.moveTo(cx + sr, cy); ctx.arc(cx, cy, sr, 0, TAU); };
    for (let i = 0; i <= nx; i++) { dot(x + i * w / nx, y); dot(x + i * w / nx, y + h); }
    for (let j = 1; j < ny; j++) { dot(x, y + j * h / ny); dot(x + w, y + j * h / ny); }
  }
  function checker(ctx, x, y, w, h, c, c1, c2) {
    if (c1) { ctx.fillStyle = c1; ctx.fillRect(x, y, w, h); }
    ctx.fillStyle = c2; ctx.beginPath();
    for (let j = 0, yy = y; yy < y + h - .5; yy += c, j++) for (let i = 0, xx = x; xx < x + w - .5; xx += c, i++) if ((i + j) % 2) ctx.rect(xx, yy, Math.min(c, x + w - xx), Math.min(c, y + h - yy));
    ctx.fill();
  }
  function barcode(ctx, x, y, w, h, seed, color) {
    const r = rng(seed), u = w / 70; ctx.fillStyle = color; let xx = x;
    while (xx < x + w - u * 2) { const bw = (1 + Math.floor(r() * 3)) * u * .7; ctx.fillRect(xx, y, bw, h); xx += bw + u * (.6 + Math.floor(r() * 2)); }
  }
  function zigzagRect(ctx, x, y, w, h, z) { // kertas struk bergerigi atas-bawah
    const n = Math.max(4, Math.round(w / (z * 2))), st = w / n;
    ctx.beginPath(); ctx.moveTo(x, y + z);
    for (let i = 0; i < n; i++) { ctx.lineTo(x + i * st + st / 2, y); ctx.lineTo(x + (i + 1) * st, y + z); }
    ctx.lineTo(x + w, y + h - z);
    for (let i = n; i > 0; i--) { ctx.lineTo(x + i * st - st / 2, y + h); ctx.lineTo(x + (i - 1) * st, y + h - z); }
    ctx.closePath();
  }
  function cassette(ctx, x, y, w, h, T) {
    const u = h / 10;
    shadowOn(ctx, 'rgba(0,0,0,.5)', u * 2, u * .6);
    ctx.fillStyle = lin(ctx, x, y, x, y + h, [[0, '#2b2b33'], [1, '#17171d']]); rr(ctx, x, y, w, h, u * .8); ctx.fill(); shadowOff(ctx);
    ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.lineWidth = 2; rr(ctx, x + 2, y + 2, w - 4, h - 4, u * .7); ctx.stroke();
    const lx = x + w * .07, ly = y + u * .8, lw = w * .86, lh = h * .62;
    ctx.fillStyle = '#fff6e3'; rr(ctx, lx, ly, lw, lh, u * .4); ctx.fill();
    const cols = ['#ff4d6d', '#ff9f1c', '#ffd60a', '#2ec4b6', '#3a86ff'];
    cols.forEach((c, k) => { ctx.fillStyle = c; ctx.fillRect(lx, ly + lh * .06 + k * lh * .045, lw, lh * .045); });
    text(ctx, T.footer || 'Mixtape Kenangan', lx + lw / 2, ly + lh * .44, { size: lh * .2, fam: CAV, weight: 700, color: '#2b2b33', maxW: lw * .74 });
    const wx = x + w * .26, wy = ly + lh * .58, ww = w * .48, wh = lh * .34;
    ctx.fillStyle = '#2b2b33'; rr(ctx, wx, wy, ww, wh, wh * .5); ctx.fill();
    [wx + wh * .5, wx + ww - wh * .5].forEach(cx0 => {
      ctx.fillStyle = '#fff6e3'; ctx.beginPath(); ctx.arc(cx0, wy + wh / 2, wh * .36, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2b2b33'; for (let t = 0; t < 6; t++) { const a = t * TAU / 6; ctx.beginPath(); ctx.arc(cx0 + Math.cos(a) * wh * .22, wy + wh / 2 + Math.sin(a) * wh * .22, wh * .06, 0, TAU); ctx.fill(); }
    });
    ctx.fillStyle = 'rgba(120,90,60,.6)'; ctx.fillRect(wx + wh * .9, wy + wh * .3, ww - wh * 1.8, wh * .4);
    ctx.fillStyle = '#3a3a44'; ctx.beginPath(); ctx.moveTo(x + w * .2, y + h); ctx.lineTo(x + w * .26, y + h * .8); ctx.lineTo(x + w * .74, y + h * .8); ctx.lineTo(x + w * .8, y + h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9a9aa6'; [[.06, .1], [.94, .1], [.06, .9], [.94, .9]].forEach(([u0, v0]) => { ctx.beginPath(); ctx.arc(x + w * u0, y + h * v0, u * .28, 0, TAU); ctx.fill(); });
    text(ctx, 'A', lx + lw * .06, ly + lh * .44, { size: lh * .2, fam: BEBAS, weight: 400, color: '#ff4d6d' });
  }
  function chroma(ctx, str, x, y, size, fam, weight, o) { // teks VHS dengan aberasi warna
    o = o || {}; const d = Math.max(1.5, size * .05);
    text(ctx, str, x - d, y, { size, fam, weight, color: 'rgba(0,255,255,.75)', align: o.align, ls: o.ls });
    text(ctx, str, x + d, y, { size, fam, weight, color: 'rgba(255,0,120,.75)', align: o.align, ls: o.ls });
    text(ctx, str, x, y, { size, fam, weight, color: o.color || '#fff', align: o.align, ls: o.ls, glow: o.glow });
  }
  function arcText(ctx, str, cx, cyTop, size, fam, weight, ls, layers, Rk) {
    setFont(ctx, weight, size, fam, 0);
    const ws = [...str].map(ch => ctx.measureText(ch).width + size * ls);
    const tot = ws.reduce((a, b) => a + b, 0), R = tot * (Rk || 1.7), th = tot / R;
    const cy = cyTop + R; let a = -Math.PI / 2 - th / 2;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const pos = ws.map(w => { const am = a + w / 2 / R; a += w / R; return am; });
    layers.forEach(L => {
      [...str].forEach((ch, i) => {
        const am = pos[i]; ctx.save(); ctx.translate(cx + Math.cos(am) * R, cy + Math.sin(am) * R); ctx.rotate(am + Math.PI / 2);
        if (L.stroke) { ctx.strokeStyle = L.stroke; ctx.lineWidth = size * L.w; ctx.strokeText(ch, 0, 0); }
        if (L.fill) { ctx.fillStyle = L.fill; ctx.fillText(ch, 0, 0); }
        ctx.restore();
      });
    });
    return { R, sag: R * (1 - Math.cos(th / 2)), tot };
  }
  function toggle(ctx, x, y, s) { // (x,y) = tengah, s = tinggi
    const w = s * 1.9, h = s;
    ctx.save(); ctx.fillStyle = '#111'; rr(ctx, x - w / 2 + s * .08, y - h / 2 + s * .08, w, h, h / 2); ctx.fill();
    ctx.fillStyle = '#2ee59d'; rr(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
    ctx.strokeStyle = '#111'; ctx.lineWidth = s * .08; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + w / 2 - h / 2, y, h * .36, 0, TAU); ctx.fill(); ctx.stroke();
    text(ctx, 'ON', x - w * .17, y + s * .03, { size: s * .44, fam: GROT, weight: 700, color: '#111' });
    ctx.restore();
  }

  /* ================================================================ */
  const TITLES = [
    /* ---------- 1. BESTIE DAY — Y2K pastel krom ---------- */
    { id: 't-bestie', name: 'Bestie Day', cat: 'judul', radius: 22, shapeBorder: '#ffffff',
      tilt: (i, L) => (L && L.shots > 1 ? [-.012, .012, -.01, .01][i % 4] : 0),
      bg(ctx) {
        const W = TK.W, H = TK.H, r = rng(1101);
        ctx.fillStyle = lin(ctx, 0, 0, W, H, [[0, '#cbb7ff'], [.45, '#ffc8ea'], [1, '#bde7ff']]); ctx.fillRect(0, 0, W, H);
        for (let k = 0; k < 8; k++) glow(ctx, r() * W, r() * H, 220 + r() * 260, k % 2 ? '255,255,255' : '255,140,205', .5);
        ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 2; ctx.beginPath();
        for (let x = 0; x <= W; x += 60) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
        for (let y = 0; y <= H; y += 60) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
        ctx.stroke();
      },
      panel(ctx, p) {
        edge(p, 12, 1102 + p.x, (x, y, v, k) => (k % 3 === 0 ? chromeSparkle(ctx, x, y, 12 + v * 14) : sparkle(ctx, x, y, 5 + v * 8, 'rgba(255,255,255,.95)')));
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .032, 9, 28);
        shadowOn(ctx, 'rgba(120,70,200,.3)', 30, 10); ctx.fillStyle = '#fff'; rr(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 22 + o); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = lin(ctx, s.x, s.y, s.x + s.w, s.y + s.h, [[0, '#ff7cc0'], [1, '#9b7bff']]); ctx.lineWidth = Math.max(2, o * .2);
        rr(ctx, s.x - o * .5, s.y - o * .5, s.w + o, s.h + o, 22 + o * .5); ctx.stroke();
      },
      over(ctx, s, i) {
        const b = bmin(s), fs = clamp(b * .04, 12, 38);
        tag(ctx, ['BFF ♥', 'BESTIE', '4EVER', 'NO.1 FAN'][i % 4], s.x + b * .04, s.y + b * .04, fs, { bg: 'rgba(255,255,255,.92)', color: '#d63a8a', fam: FRED, rad: .5, ls: .08 });
      },
      stickers(ctx, s, i) {
        const b = bmin(s);
        chromeSparkle(ctx, s.x + s.w - b * .03, s.y + b * .05, b * .075);
        sparkle(ctx, s.x + s.w - b * .12, s.y + b * .02, b * .03, '#fff');
        if (i % 2 === 1) heartSticker(ctx, s.x + b * .05, s.y + s.h - b * .04, b * .11, '#ff5fa8', '#fff', -.25);
      },
      header(ctx, r) {
        const cx = r.x + r.w / 2, cy = hx(r, .54);
        const res = hero(ctx, 'Bestie Day', cx, cy, { size: r.h * .66, maxW: r.w * (narrow(r) ? .74 : .6), fam: FRED, weight: 700,
          fill: (c, s, tw) => lin(c, -tw / 2, 0, tw / 2, 0, [[0, '#ff4fa3'], [.5, '#c44dff'], [1, '#6f6bff']]), outer: '#fff', outerW: .26, shadow: 'rgba(120,60,200,.4)' });
        [-1, 1].forEach(d => { chromeSparkle(ctx, cx + d * (res.tw / 2 + res.s * .45), cy - res.s * .12, res.s * .3); sparkle(ctx, cx + d * (res.tw / 2 + res.s * .2), cy + res.s * .34, res.s * .1, '#fff'); });
      },
      footer(ctx, r, T) { foot(ctx, r, T, { fam: FRED, color: '#6a35b8', tag: { bg: '#fff', color: '#e0458f', fam: FRED }, logo: { color: '#6a35b8' } }); } },

    /* ---------- 2. HEALING DULU — alam tenang, jendela lengkung ---------- */
    { id: 't-healing', name: 'Healing Dulu', cat: 'judul', radius: 0, shapeBorder: '#fffaf0',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#cfe7f2'], [.5, '#f6f1e3'], [1, '#efe6d0']]); ctx.fillRect(0, 0, W, H);
        grain(ctx, 900, 1201, 'rgba(90,110,80,.05)', 'rgba(255,255,255,.35)');
      },
      panel(ctx, p) {
        const x0 = p.x, pw = p.w, H = TK.H, n = pw < 800, fy = p.footer.y;
        ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, pw, H); ctx.clip();
        glow(ctx, x0 + pw * .88, H * .03, pw * .16, '255,214,120', .55);
        ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(x0 + pw * .88, H * .03, pw * (n ? .055 : .04), 0, TAU); ctx.fill();
        cloud(ctx, x0 + pw * .1, H * .055, pw * (n ? .2 : .14), 'rgba(255,255,255,.95)');
        cloud(ctx, x0 + pw * .8, H * .075, pw * (n ? .14 : .1), 'rgba(255,255,255,.85)');
        const hills = [['#e4eed8', 0], ['#d4e5c6', .28], ['#c4dbb3', .58]];
        hills.forEach(([c, t], k) => {
          const y = fy + (H - fy) * t - 10; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x0, H);
          for (let i = 0; i <= 24; i++) { const xx = x0 + pw * i / 24; ctx.lineTo(xx, y + Math.sin(i / 24 * Math.PI * (2 + k) + k * 1.3) * (H - fy) * .06); }
          ctx.lineTo(x0 + pw, H); ctx.closePath(); ctx.fill();
        });
        ctx.restore();
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .03, 9, 26), R = Math.min(s.w / 2, s.h * .55);
        shadowOn(ctx, 'rgba(60,90,60,.25)', 26, 10); ctx.fillStyle = '#fffaf0'; rr(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 16); ctx.fill(); shadowOff(ctx);
        void R;
      },
      over(ctx, s) {
        const R = Math.min(s.w / 2, s.h * .55);
        ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.rect(s.x - 1, s.y - 1, s.w + 2, s.h + 2);
        archPath(ctx, s.x, s.y, s.w, s.h, R, 6, true); ctx.fill('evenodd');
        ctx.strokeStyle = '#9fbf92'; ctx.lineWidth = Math.max(2, bmin(s) * .006); archPath(ctx, s.x + 3, s.y + 3, s.w - 6, s.h - 6, R - 3, 4); ctx.stroke();
      },
      stickers(ctx, s, i) {
        const b = bmin(s), lx = s.x + b * .03, ly = s.y + s.h - b * .02;
        ctx.save(); ctx.translate(lx, ly); ctx.rotate(-.5);
        ctx.strokeStyle = '#5f8a5a'; ctx.lineWidth = Math.max(2, b * .008); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(b * .04, -b * .1, 0, -b * .2); ctx.stroke();
        for (let k = 0; k < 4; k++) { ctx.save(); ctx.translate(b * .015, -b * (.05 + k * .045)); ctx.rotate(k % 2 ? .9 : -.9); ctx.fillStyle = k % 2 ? '#7fa874' : '#9cc38f'; ctx.beginPath(); ctx.ellipse(b * .03, 0, b * .035, b * .014, 0, 0, TAU); ctx.fill(); ctx.restore(); }
        ctx.restore();
        if (i === 0) tag(ctx, 'lagi recharge ~', s.x + s.w - b * .03, s.y + s.h - b * .1, clamp(b * .045, 13, 42), { anchor: 'tr', bg: '#fffaf0', color: '#3f6b4c', fam: CAV, rot: -.05, shadow: 'rgba(0,0,0,.15)', rad: .5 });
      },
      header(ctx, r) {
        const cx = r.x + r.w / 2, n = narrow(r);
        row(ctx, [tp('Healing', { fam: PLAY, weight: 'italic 600', fill: '#2f5d46', shadow: 'rgba(255,255,255,.9)' }),
          tp('dulu~', { fam: CAV, weight: 700, k: 1.05, dy: .1, rot: -.07, fill: '#e07a5f', shadow: 'rgba(255,255,255,.9)' })],
          cx, hx(r, .5), r.h * .66, r.w * (n ? .7 : .56), .14);
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, '✓ istirahat   ✓ senyum   ✓ foto', cx, hx(r, .16), { size: 34 * k, fam: CAV, weight: 700, color: '#3f6b4c', maxW: r.w * .8 });
        foot(ctx, r, T, { pos: [.38, -9, .66, .88], fam: POP, size: 30, weight: 600, color: '#2f5d46', logo: { color: '#2f5d46' } });
        if (T.hashtag) text(ctx, T.hashtag, cx, hx(r, .97), { size: 17 * k, fam: POP, weight: 700, color: '#5f8a5a', ls: .08, maxW: r.w * .8 });
      } },

    /* ---------- 3. MAIN CHARACTER — poster bioskop ---------- */
    { id: 't-main', name: 'Main Character', cat: 'judul', radius: 0, shapeBorder: '#e8c16a',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = '#0c0b10'; ctx.fillRect(0, 0, W, H);
        grain(ctx, 1600, 1301, 'rgba(0,0,0,.4)', 'rgba(255,255,255,.05)');
      },
      panel(ctx, p) {
        const x0 = p.x, pw = p.w, H = TK.H, hw = clamp(pw * .018, 10, 22), hh = hw * 1.35, gap = hw * 2.5;
        ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, pw, H); ctx.clip();
        glow(ctx, x0 + pw / 2, -H * .05, H * .55, '255,205,130', .2);
        ctx.fillStyle = 'rgba(244,238,226,.85)';
        for (let y = hw; y < H - hh; y += gap) { rr(ctx, x0 + hw * .6, y, hw, hh, hw * .25); ctx.fill(); rr(ctx, x0 + pw - hw * 1.6, y, hw, hh, hw * .25); ctx.fill(); }
        ctx.restore();
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .02, 6, 16);
        ctx.fillStyle = '#000'; ctx.fillRect(s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o);
        ctx.strokeStyle = lin(ctx, s.x, s.y, s.x + s.w, s.y + s.h, [[0, '#a87822'], [.4, '#f7e08a'], [.7, '#c8962e'], [1, '#fbe9a0']]); ctx.lineWidth = Math.max(2, o * .25);
        ctx.strokeRect(s.x - o * .5, s.y - o * .5, s.w + o, s.h + o);
      },
      over(ctx, s, i) {
        const b = bmin(s), fs = clamp(b * .056, 15, 44);
        const L = ['“Ini momen gue.”', '“Plot twist: makin cakep.”', '“Episode terbaik.”', '“Tamat? Belum dong.”'][i % 4];
        text(ctx, L, s.x + s.w / 2, s.y + s.h - fs * 1.3, { size: fs, fam: POP, weight: 600, color: '#fff7c2', stroke: 'rgba(0,0,0,.85)', strokeW: fs * .2, maxW: s.w * .86 });
        text(ctx, 'SCENE 0' + (i + 1), s.x + b * .04, s.y + b * .05, { size: fs * .55, fam: GROT, weight: 700, color: '#f4e3b0', align: 'left', ls: .3, shadow: 'rgba(0,0,0,.8)' });
      },
      header(ctx, r) {
        const cx = r.x + r.w / 2, gold = (c, s) => lin(c, 0, -s * .5, 0, s * .5, [[0, '#fff2c4'], [.45, '#e8c16a'], [.55, '#b98a2e'], [1, '#f6dc8f']]);
        const k = text(ctx, 'NOW SHOWING', cx, hx(r, .13), { size: r.h * .13, fam: GROT, weight: 700, color: '#e8c16a', ls: .5, maxW: r.w * .5 });
        const tw = measure(ctx, 'NOW SHOWING', k, 700, GROT, .5);
        [-1, 1].forEach(d => starShape(ctx, cx + d * (tw / 2 + k * 1.1), hx(r, .13), k * .55, '#e8c16a'));
        hero(ctx, 'MAIN CHARACTER', cx, hx(r, .62), { size: r.h * .7, maxW: r.w * .88, fam: BEBAS, weight: 400, ls: .04, fill: gold, glow: 'rgba(255,190,80,.35)' });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), st = 13 * k;
        for (let i = 0; i < 5; i++) starShape(ctx, cx + (i - 2) * st * 2.6, hx(r, .12), st, '#e8c16a');
        text(ctx, 'PEMERAN UTAMA: KAMU  ·  SUTRADARA: ELS.ID  ·  GENRE: BAHAGIA', cx, hx(r, .3), { size: 30 * k, fam: BEBAS, weight: 400, color: '#cfc6b8', ls: .1, maxW: r.w * .88 });
        text(ctx, T.footer, cx, hx(r, .49), { size: 34 * k, fam: PLAY, weight: 'italic 600', color: '#f4eee2', maxW: r.w * .86 });
        brand(ctx, T, cx, hx(r, .71), r.w * .3, Math.min(r.h * .14, 44 * k), { logoColor: 'gold', color: '#e8c16a', fam: BEBAS, weight: 400 });
        text(ctx, ('Tayang ' + T.date + (T.hashtag ? '  ·  ' + T.hashtag : '')).toUpperCase(), cx, hx(r, .91), { size: 18 * k, fam: GROT, weight: 700, color: '#8f877c', ls: .2, maxW: r.w * .86 });
      } },

    /* ---------- 4. WEEKEND MODE: ON — neo-brutalism ---------- */
    { id: 't-weekend', name: 'Weekend Mode: ON', cat: 'judul', radius: 10, shapeBorder: '#111111',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = '#fff3d1'; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(77,124,255,.16)'; ctx.lineWidth = 2; ctx.beginPath();
        for (let x = 0; x <= W; x += 48) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
        for (let y = 0; y <= H; y += 48) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
        ctx.stroke();
      },
      panel(ctx, p) {
        edge(p, 10, 1401 + p.x, (x, y, v, k) => {
          const s = 12 + v * 12;
          if (k % 3 === 0) starShape(ctx, x, y, s, '#ffd43b', '#111', v * 2);
          else if (k % 3 === 1) { ctx.fillStyle = '#ff6b9d'; ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, s * .6, 0, TAU); ctx.fill(); ctx.stroke(); }
          else squiggle(ctx, x - s, y, s * 2, s * .3, '#4d7cff', 4, v);
        });
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .025, 7, 20), d = clamp(b * .025, 6, 16);
        ctx.fillStyle = '#111'; rr(ctx, s.x - o + d, s.y - o + d, s.w + 2 * o, s.h + 2 * o, 10 + o); ctx.fill();
        ctx.fillStyle = '#fff'; rr(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 10 + o); ctx.fill();
        ctx.strokeStyle = '#111'; ctx.lineWidth = Math.max(3, o * .3); ctx.stroke();
      },
      over(ctx, s, i) {
        const b = bmin(s), fs = clamp(b * .04, 12, 36);
        tag(ctx, ['SABTU', 'MINGGU', 'LIBUR!', 'REBAHAN'][i % 4], s.x + b * .035, s.y + b * .035, fs, { bg: '#ffd43b', color: '#111', fam: GROT, border: '#111', bw: Math.max(2, fs * .12), hard: '#111', rad: .2, ls: .1 });
      },
      stickers(ctx, s, i) {
        const b = bmin(s), R = b * .085, x = s.x + s.w - R * .5, y = s.y + s.h - R * .5;
        const c = ['#ff6b9d', '#4d7cff', '#2ee59d', '#ffd43b'][i % 4];
        burst(ctx, x + R * .08, y + R * .08, R, 12, '#111', null, .2);
        burst(ctx, x, y, R, 12, c, '#111', .2);
        text(ctx, ['YAY!', 'CHILL', 'FUN!', 'OK!'][i % 4], x, y + R * .04, { size: R * .42, fam: GROT, weight: 700, color: '#111', maxW: R * 1.4, rot: -.1 });
      },
      header(ctx, r) {
        const cx = r.x + r.w / 2, n = narrow(r);
        row(ctx, [
          { k: 1, dy: 0, w: (c, s) => measure(c, 'Weekend Mode', s, 700, GROT, -.01), draw: (c, x, y, s) => {
            const tw = measure(c, 'Weekend Mode', s, 700, GROT, -.01);
            c.fillStyle = '#ffd43b'; c.fillRect(x - tw / 2 - s * .05, y + s * .02, tw + s * .1, s * .34);
            hero(c, 'Weekend Mode', x, y, { size: s, fam: GROT, weight: 700, ls: -.01, fill: '#111' });
          } },
          gp(1.9 * .8, (x, y, s) => toggle(ctx, x, y + s * .04, s * .8))
        ], cx, hx(r, .52), r.h * .6, r.w * (n ? .88 : .72), .22);
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), full = r.h >= 280;
        if (full) {
          const bw = Math.min(r.w * .66, 520 * k), bh = 30 * k, y = hx(r, .17);
          ctx.fillStyle = '#111'; rr(ctx, cx - bw / 2 + 4, y - bh / 2 + 4, bw, bh, 6); ctx.fill();
          ctx.fillStyle = '#2ee59d'; rr(ctx, cx - bw / 2, y - bh / 2, bw, bh, 6); ctx.fill();
          ctx.save(); rr(ctx, cx - bw / 2, y - bh / 2, bw, bh, 6); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = bh * .3;
          for (let x = cx - bw / 2; x < cx + bw / 2 + bh; x += bh * .9) { ctx.beginPath(); ctx.moveTo(x, y + bh); ctx.lineTo(x - bh, y - bh); ctx.stroke(); }
          ctx.restore();
          text(ctx, 'ENERGI WEEKEND', cx - bw / 2 + bh * .4, y + 1, { size: bh * .5, fam: GROT, weight: 700, color: '#111', align: 'left', ls: .12, maxW: bw * .6 });
          text(ctx, '100%', cx + bw / 2 - bh * .4, y + 1, { size: bh * .5, fam: GROT, weight: 700, color: '#111', align: 'right' });
          ctx.strokeStyle = '#111'; ctx.lineWidth = 3; rr(ctx, cx - bw / 2, y - bh / 2, bw, bh, 6); ctx.stroke();
        }
        text(ctx, T.footer, cx, hx(r, full ? .38 : .24), { size: 32 * k, fam: GROT, weight: 700, color: '#111', maxW: r.w * .86 });
        const side = !full && r.w >= 800, lh = Math.min(r.h * (full ? .11 : .15), 34 * k);
        const ht = (x, y) => T.hashtag && tag(ctx, T.hashtag, x, y, 21 * k, { anchor: 'c', bg: '#ff6b9d', color: '#111', fam: GROT, border: '#111', bw: 3, hard: '#111', rad: .2, rot: -.03 });
        const chip = (x, y) => logoChip(ctx, T, x, y, r.w * .26, lh, { bg: '#fff', border: '#111', bw: 3, hard: '#111', rad: .25 });
        if (side) { ht(cx - r.w * .14, hx(r, .62)); chip(cx + r.w * .14, hx(r, .62)); }
        else { ht(cx, hx(r, full ? .6 : .52)); chip(cx, hx(r, full ? .84 : .82)); }
      } },

    /* ---------- 5. SQUAD GOALS — varsity ---------- */
    { id: 't-squad', name: 'Squad Goals', cat: 'judul', radius: 6, shapeBorder: '#1b2a4a',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = '#f3ead6'; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(27,42,74,.05)'; ctx.lineWidth = 6; ctx.beginPath();
        for (let x = -H; x < W; x += 26) { ctx.moveTo(x, 0); ctx.lineTo(x + H, H); }
        ctx.stroke();
        grain(ctx, 700, 1501, 'rgba(27,42,74,.06)', 'rgba(255,255,255,.4)');
      },
      panel(ctx, p) {
        const x0 = p.x, pw = p.w, H = TK.H, bw = clamp(pw * .016, 8, 18);
        [[bw * .6, '#1b2a4a'], [bw * 1.9, '#d7263d']].forEach(([off, c], k) => {
          ctx.fillStyle = c; const w = k ? bw * .5 : bw;
          ctx.fillRect(x0 + off, 0, w, H); ctx.fillRect(x0 + pw - off - w, 0, w, H);
        });
        const r = rng(1502 + p.x);
        for (let k = 0; k < 6; k++) starShape(ctx, x0 + (k % 2 ? pw - bw * 4.2 : bw * 4.2), 200 + r() * (H - 400), bw * .9, '#f2b134', null, r());
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .03, 8, 24);
        shadowOn(ctx, 'rgba(27,42,74,.3)', 20, 8); ctx.fillStyle = '#1b2a4a'; rr(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 6 + o); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = '#f3ead6'; ctx.lineWidth = Math.max(2, o * .18); rr(ctx, s.x - o * .55, s.y - o * .55, s.w + o * 1.1, s.h + o * 1.1, 6 + o * .5); ctx.stroke();
      },
      over(ctx, s, i) {
        const b = bmin(s);
        hero(ctx, '0' + (i + 1), s.x + s.w - b * .05, s.y + s.h - b * .12, { size: b * .2, fam: BEBAS, weight: 400, align: 'right', fill: '#f3ead6', stroke: '#1b2a4a', strokeW: .12, outer: '#d7263d', outerW: .24, shadow: 'rgba(0,0,0,.35)' });
      },
      stickers(ctx, s, i) {
        const b = bmin(s), R = b * .085, x = s.x + R * .35, y = s.y + R * .35;
        if (i === 0) {
          starShape(ctx, x + R * .06, y + R * .08, R, '#1b2a4a', null, -.15);
          starShape(ctx, x, y, R, '#f2b134', '#1b2a4a', -.15);
          text(ctx, 'MVP', x, y + R * .08, { size: R * .42, fam: BEBAS, weight: 400, color: '#1b2a4a', ls: .05 });
        } else starShape(ctx, x, y, R * .5, '#f2b134', '#1b2a4a', i);
      },
      header(ctx, r) {
        const cx = r.x + r.w / 2, n = narrow(r);
        const s = fitSize(ctx, 'SQUAD GOALS', r.h * (n ? .66 : .6), 400, BEBAS, r.w * (n ? .7 : .54), .06);
        const tw = measure(ctx, 'SQUAD GOALS', s, 400, BEBAS, .06), sag = tw * 1.7 * (1 - Math.cos(1 / 3.4));
        const top = hx(r, .5) - (s + sag) / 2 + s / 2;
        const res = arcText(ctx, 'SQUAD GOALS', cx, top, s, BEBAS, 400, .06,
          [{ stroke: '#1b2a4a', w: .34 }, { stroke: '#f3ead6', w: .18 }, { fill: '#d7263d' }], 1.7);
        [-1, 1].forEach(d => starShape(ctx, cx + d * (res.tot / 2 + s * .25), top + res.sag + s * .35, s * .2, '#f2b134', '#1b2a4a'));
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), y = hx(r, .13);
        const tw = text(ctx, 'EST. ' + year() + '  ·  TIM PALING SERU', cx, y, { size: 24 * k, fam: BEBAS, weight: 400, color: '#1b2a4a', ls: .25, maxW: r.w * .74 });
        const w = measure(ctx, 'EST. ' + year() + '  ·  TIM PALING SERU', tw, 400, BEBAS, .25);
        [-1, 1].forEach(d => starShape(ctx, cx + d * (w / 2 + tw * .7), y, tw * .4, '#d7263d'));
        foot(ctx, r, T, { pos: [.33, .55, .77, .94], fam: POP, size: 32, weight: 800, color: '#1b2a4a', tag: { bg: '#1b2a4a', color: '#f3ead6', fam: POP }, logo: { color: '#1b2a4a' } });
        if (r.w >= 900) [-1, 1].forEach(d => {
          const px = cx + d * r.w * .36, py = hx(r, .5), pl = r.h * .55, ph = r.h * .3;
          ctx.save(); ctx.translate(px, py); ctx.scale(-d, 1); ctx.rotate(-.12);
          ctx.fillStyle = '#d7263d'; ctx.beginPath(); ctx.moveTo(0, -ph / 2); ctx.lineTo(pl, 0); ctx.lineTo(0, ph / 2); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#1b2a4a'; ctx.fillRect(-pl * .06, -ph * .6, pl * .06, ph * 1.4);
          ctx.restore();
          text(ctx, 'ELS', px - d * pl * .36, py + d * pl * .01, { size: ph * .32, fam: BEBAS, weight: 400, color: '#f3ead6', ls: .1, rot: d * .12 });
        });
      } },

    /* ---------- 6. SELF LOVE CLUB — coquette gingham ---------- */
    { id: 't-selflove', name: 'Self Love Club', cat: 'judul', radius: 16, shapeBorder: '#ffffff',
      bg(ctx) {
        const W = TK.W, H = TK.H, g = 44;
        ctx.fillStyle = '#ffd9e4'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,255,255,.42)';
        for (let x = 0; x < W; x += g) ctx.fillRect(x, 0, g / 2, H);
        for (let y = 0; y < H; y += g) ctx.fillRect(0, y, W, g / 2);
      },
      panel(ctx, p) {
        edge(p, 10, 1601 + p.x, (x, y, v, k) => (k % 2 ? heartSticker(ctx, x, y, 16 + v * 14, '#f06292', '#fff', v - .5) : sparkle(ctx, x, y, 8 + v * 8, '#fff')));
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .03, 9, 26), sr = clamp(b * .022, 6, 18);
        shadowOn(ctx, 'rgba(200,60,110,.25)', 24, 8); ctx.fillStyle = '#fff'; scallop(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, sr); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = '#f48fb1'; ctx.lineWidth = Math.max(2, o * .14); ctx.setLineDash([o * .5, o * .4]);
        rr(ctx, s.x - o * .5, s.y - o * .5, s.w + o, s.h + o, 16 + o * .5); ctx.stroke(); ctx.setLineDash([]);
      },
      stickers(ctx, s, i) {
        const b = bmin(s);
        bow(ctx, s.x + b * .03, s.y + b * .02, b * .15, '#f48fb1', -.35);
        if (i % 2 === 1) heartSticker(ctx, s.x + s.w - b * .05, s.y + s.h - b * .05, b * .09, '#e75480', '#fff', .2);
        else sparkle(ctx, s.x + s.w - b * .05, s.y + s.h - b * .06, b * .045, '#fff', '#f48fb1');
      },
      header(ctx, r) {
        const cx = r.x + r.w / 2, n = narrow(r);
        row(ctx, [tp('Self Love', { fam: GV, weight: 400, k: 1.2, fill: '#d6336c', outer: '#fff', outerW: .12, shadow: 'rgba(200,60,110,.3)' }),
          gp(1.35, (x, y, s) => tag(ctx, 'CLUB', x, y, s * .3, { anchor: 'c', bg: '#d6336c', color: '#fff', fam: POP, weight: 800, ls: .3, rad: .5, rot: -.08, shadow: 'rgba(200,60,110,.35)' }))],
          cx, hx(r, .54), r.h * .58, r.w * (n ? .86 : .62), .16);
      },
      footer(ctx, r, T) {
        foot(ctx, r, T, { fam: PLAY, weight: 'italic 600', size: 34, color: '#a8325e', tag: { bg: '#fff', color: '#d6336c', border: '#f7a1c4', bw: 3 }, logo: { color: '#a8325e' } });
        const k = fk(r);
        if (r.w >= 900) [-1, 1].forEach(d => bow(ctx, r.x + r.w / 2 + d * r.w * .36, hx(r, .5), 60 * k, '#f48fb1', d * .2));
      } },

    /* ---------- 7. LAGI HAPPY — smiley & papan catur ---------- */
    { id: 't-happy', name: 'Lagi Happy', cat: 'judul', radius: 20, shapeBorder: '#ffffff',
      tilt: (i, L) => (L && L.shots > 1 ? [-.015, .015, -.012, .012][i % 4] : 0),
      bg(ctx) {
        const W = TK.W, H = TK.H;
        checker(ctx, 0, 0, W, H, 75, '#ffe14d', '#ffd426');
      },
      panel(ctx, p) {
        edge(p, 8, 1701 + p.x, (x, y, v, k) => (k % 2 ? smiley(ctx, x, y, 14 + v * 10, '#fff', '#111') : daisy(ctx, x, y, 18 + v * 10, '#fff', '#ff8c42', v * 3, '#111')));
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .028, 8, 24), d = clamp(b * .022, 6, 14);
        ctx.fillStyle = '#ff8c42'; rr(ctx, s.x - o + d, s.y - o + d, s.w + 2 * o, s.h + 2 * o, 20 + o); ctx.fill();
        ctx.fillStyle = '#fff'; rr(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 20 + o); ctx.fill();
        ctx.strokeStyle = '#111'; ctx.lineWidth = Math.max(3, o * .2); ctx.stroke();
      },
      stickers(ctx, s, i) {
        const b = bmin(s);
        if (i % 2 === 0) smiley(ctx, s.x + s.w - b * .03, s.y + b * .03, b * .075, '#ffe14d', '#111');
        else daisy(ctx, s.x + b * .03, s.y + s.h - b * .03, b * .085, '#fff', '#ff8c42', .3, '#111');
        sparkle(ctx, s.x + (i % 2 ? s.w - b * .06 : b * .06), s.y + (i % 2 ? b * .06 : s.h - b * .06), b * .035, '#ff4f9a', '#111');
      },
      header(ctx, r) {
        const cx = r.x + r.w / 2, n = narrow(r);
        row(ctx, [gp(.8, (x, y, s) => smiley(ctx, x, y, s * .38, '#fff', '#111')),
          tp('Lagi Happy', { fam: FRED, weight: 700, fill: '#ff4f9a', stroke: '#111', strokeW: .1, ext: [.05, .07, '#111'] }),
          gp(.8, (x, y, s) => daisy(ctx, x, y, s * .4, '#fff', '#ff8c42', .2, '#111'))],
          cx, hx(r, .5), r.h * .66, r.w * (n ? .9 : .66), .16);
      },
      footer(ctx, r, T) {
        foot(ctx, r, T, { fam: FRED, size: 36, weight: 700, color: '#111', tag: { bg: '#ff4f9a', color: '#fff', fam: FRED, border: '#111', bw: 3 }, chip: { bg: '#fff', border: '#111', bw: 3, hard: '#111' } });
      } },

    /* ---------- 8. GAS TERUS! — balap ---------- */
    { id: 't-gas', name: 'Gas Terus!', cat: 'judul', radius: 4, shapeBorder: '#ff5a1f',
      bg(ctx) {
        const W = TK.W, H = TK.H, r = rng(1801);
        ctx.fillStyle = lin(ctx, 0, 0, W, H, [[0, '#1b1b1f'], [1, '#0e0e10']]); ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255,255,255,.035)'; ctx.lineWidth = 30; ctx.beginPath();
        for (let x = -H; x < W; x += 90) { ctx.moveTo(x, H); ctx.lineTo(x + H * .5, 0); }
        ctx.stroke();
        for (let k = 0; k < 40; k++) {
          const y = r() * H, x = r() * W, l = 80 + r() * 260;
          ctx.fillStyle = k % 3 ? 'rgba(255,90,31,.35)' : 'rgba(255,212,0,.35)'; ctx.fillRect(x, y, l, 3);
        }
      },
      panel(ctx, p) {
        const c = p.w < 800 ? 9 : 13, H = TK.H;
        checker(ctx, p.x + 6, 0, c * 2, H, c, '#fff', '#111');
        checker(ctx, p.x + p.w - 6 - c * 2, 0, c * 2, H, c, '#fff', '#111');
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .025, 7, 20);
        shadowOn(ctx, 'rgba(255,90,31,.45)', 30, 0); ctx.fillStyle = '#ff5a1f'; rr(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 4 + o); ctx.fill(); shadowOff(ctx);
        ctx.fillStyle = '#111'; rr(ctx, s.x - o * .35, s.y - o * .35, s.w + o * .7, s.h + o * .7, 4 + o * .3); ctx.fill();
      },
      over(ctx, s, i) {
        const b = bmin(s), fs = clamp(b * .05, 14, 46);
        tag(ctx, 'LAP 0' + (i + 1), s.x + b * .035, s.y + b * .035, fs, { bg: '#111', color: '#ffd400', fam: BEBAS, weight: 400, ls: .12, rad: .12, padY: .25 });
      },
      stickers(ctx, s, i) {
        const b = bmin(s);
        if (i % 2 === 0) bolt(ctx, s.x + s.w - b * .03, s.y + b * .06, b * .2, '#ffd400', '#111', .2);
        else {
          const R = b * .08, x = s.x + s.w - R * .4, y = s.y + s.h - R * .4;
          burst(ctx, x, y, R, 10, '#ff5a1f', '#111', .1);
          text(ctx, 'GAS!', x, y + R * .06, { size: R * .55, fam: BEBAS, weight: 400, color: '#fff', ls: .05, rot: -.12 });
        }
      },
      header(ctx, r) {
        const cx = r.x + r.w / 2, cy = hx(r, .54);
        const res = hero(ctx, 'GAS TERUS!', cx, cy, { size: r.h * .8, maxW: r.w * (narrow(r) ? .74 : .56), fam: BEBAS, weight: 400, skew: -.22, ls: .03,
          fill: (c, s) => lin(c, 0, -s * .4, 0, s * .4, [[0, '#ffe94d'], [.55, '#ffb000'], [1, '#ff5a1f']]), stroke: '#111', strokeW: .08, ext: [.035, .05, '#a32100'] });
        const x0 = cx - res.tw / 2 - res.s * .25;
        [[-.2, .9, '#ff5a1f'], [0, 1.3, '#ffd400'], [.2, .7, '#fff']].forEach(([dy, l, c]) => { ctx.fillStyle = c; rr(ctx, x0 - res.s * l, cy + dy * res.s - res.s * .03, res.s * l, res.s * .06, res.s * .03); ctx.fill(); });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), cw = r.w * .8, c = Math.max(8, 11 * k);
        checker(ctx, cx - cw / 2, hx(r, .09), cw, c * 2, c, '#fff', '#111');
        text(ctx, T.footer, cx, hx(r, .34), { size: 34 * k, fam: POP, weight: '800 italic', color: '#fff', maxW: r.w * .86 });
        if (T.hashtag) tag(ctx, T.hashtag, cx, hx(r, .56), 21 * k, { anchor: 'c', bg: '#ff5a1f', color: '#111', fam: POP, weight: 800, rad: .15, rot: -.03 });
        brand(ctx, T, cx, hx(r, .77), r.w * .3, Math.min(r.h * .13, 40 * k), { color: '#ffffff', fam: BEBAS, weight: 400 });
        text(ctx, 'FULL SENYUM · NO REM · ' + T.date.toUpperCase(), cx, hx(r, .94), { size: 16 * k, fam: GROT, weight: 700, color: '#ffd400', ls: .2, maxW: r.w * .86 });
      } },

    /* ---------- 9. ME TIME — malam syahdu ---------- */
    { id: 't-metime', name: 'Me Time', cat: 'judul', radius: 24, shapeBorder: '#efe4ff',
      bg(ctx) {
        const W = TK.W, H = TK.H, r = rng(1901);
        ctx.fillStyle = lin(ctx, 0, 0, W * .3, H, [[0, '#17153a'], [.55, '#2f2563'], [1, '#55407f']]); ctx.fillRect(0, 0, W, H);
        glow(ctx, W * .15, H * .7, W * .7, '190,120,255', .22); glow(ctx, W * .9, H * .3, W * .6, '120,160,255', .18);
        for (let k = 0; k < 260; k++) { ctx.fillStyle = `rgba(255,255,255,${(.2 + r() * .6).toFixed(2)})`; ctx.beginPath(); ctx.arc(r() * W, r() * H, .6 + r() * 1.8, 0, TAU); ctx.fill(); }
      },
      panel(ctx, p) {
        const x0 = p.x, pw = p.w, H = TK.H, n = pw < 800, R = pw * (n ? .045 : .03), mx = x0 + pw * (n ? .08 : .1), my = H * (n ? .028 : .045);
        glow(ctx, mx, my, R * 4, '255,226,170', .35); moon(ctx, mx, my, R, '#ffe7b8', -.4);
        edge(p, 8, 1902 + p.x, (x, y, v) => sparkle(ctx, x, y, 5 + v * 9, 'rgba(255,240,210,.9)'));
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .028, 8, 24);
        shadowOn(ctx, 'rgba(170,140,255,.55)', 40, 0); ctx.fillStyle = 'rgba(255,255,255,.14)'; rr(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 24 + o); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.stroke();
      },
      stickers(ctx, s, i) {
        const b = bmin(s);
        if (i % 2 === 0) { sparkle(ctx, s.x + s.w - b * .05, s.y + b * .06, b * .05, '#ffe7b8'); sparkle(ctx, s.x + s.w - b * .12, s.y + b * .03, b * .025, '#fff'); }
        else text(ctx, 'z Z z', s.x + s.w - b * .1, s.y + b * .07, { size: b * .07, fam: CAV, weight: 700, color: '#ffe7b8', rot: -.15, shadow: 'rgba(0,0,0,.5)' });
      },
      header(ctx, r) {
        const cx = r.x + r.w / 2, n = narrow(r), cy = hx(r, .52);
        const res = hero(ctx, 'Me Time', cx, cy, { size: r.h * .86, maxW: r.w * (n ? .62 : .5), fam: CORM, weight: 'italic 600', fill: '#ffe9c7', glow: 'rgba(255,214,160,.55)' });
        [-1, 1].forEach(d => { sparkle(ctx, cx + d * (res.tw / 2 + res.s * .3), cy - res.s * .15, res.s * .13, '#ffe9c7'); sparkle(ctx, cx + d * (res.tw / 2 + res.s * .12), cy + res.s * .2, res.s * .06, '#fff'); });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), fs = 18 * k, y = hx(r, .15);
        const t = tag(ctx, '   JANGAN GANGGU DULU', cx, y, fs, { anchor: 'c', bg: 'rgba(255,255,255,.1)', color: '#e7dcff', border: 'rgba(231,220,255,.6)', bw: 2, fam: POP, weight: 700, ls: .22, rad: .5 });
        moon(ctx, cx - t.w / 2 + fs * .95, y, fs * .45, '#ffe7b8', -.4);
        foot(ctx, r, T, { pos: [.37, -9, .64, .86], fam: CORM, weight: 'italic 600', size: 40, color: '#fff3df', logo: { color: '#ffffff' }, dateColor: '#c8b8f0' });
        if (T.hashtag) text(ctx, T.hashtag, cx, hx(r, .965), { size: 16 * k, fam: POP, weight: 600, color: '#a99bd6', ls: .1, maxW: r.w * .8 });
      } },

    /* ---------- 10. OOTD CHECK — editorial fashion ---------- */
    { id: 't-ootd', name: 'OOTD Check', cat: 'judul', radius: 0, shapeBorder: '#ffffff',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = '#f2ede4'; ctx.fillRect(0, 0, W, H);
        grain(ctx, 1400, 2001, 'rgba(60,40,20,.05)', 'rgba(255,255,255,.4)');
      },
      panel(ctx, p) {
        const H = TK.H, m = p.slots[0].x - p.x, fs = clamp(m * .3, 10, 22), y0 = p.header.y + p.header.h, y1 = p.footer.y;
        [[p.x + m / 2, -Math.PI / 2], [p.x + p.w - m / 2, Math.PI / 2]].forEach(([x, a], k) => {
          ctx.save(); ctx.translate(x, (y0 + y1) / 2); ctx.rotate(a);
          text(ctx, k ? 'KOLEKSI ' + year() + ' — EDISI SPESIAL' : 'OUTFIT OF THE DAY — ELS.ID', 0, 0, { size: fs, fam: GROT, weight: 700, color: '#1a1a1a', ls: .45, maxW: (y1 - y0) * .9 });
          ctx.restore();
        });
        ctx.fillStyle = '#c8102e'; ctx.fillRect(p.x + p.w * .1, p.header.y + p.header.h - 4, p.w * .8, 0);
        void H;
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .018, 4, 14), L = o * 2.2;
        shadowOn(ctx, 'rgba(0,0,0,.2)', 18, 6); ctx.fillStyle = '#fff'; ctx.fillRect(s.x, s.y, s.w, s.h); shadowOff(ctx);
        ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 1.5; ctx.strokeRect(s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o);
        if (b < 420) return;
        ctx.lineWidth = 2; ctx.beginPath();
        [[s.x - o, s.y - o, -1, -1], [s.x + s.w + o, s.y - o, 1, -1], [s.x - o, s.y + s.h + o, -1, 1], [s.x + s.w + o, s.y + s.h + o, 1, 1]].forEach(([x, y, dx, dy]) => {
          ctx.moveTo(x + dx * o * .6, y); ctx.lineTo(x + dx * (o * .6 + L), y); ctx.moveTo(x, y + dy * o * .6); ctx.lineTo(x, y + dy * (o * .6 + L));
        });
        ctx.stroke();
      },
      stickers(ctx, s, i) {
        const b = bmin(s), w = b * .2, h = w * .5, x = s.x + s.w - w * .55, y = s.y + b * .1, rot = .35;
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
        ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = Math.max(1.5, b * .004); ctx.beginPath(); ctx.moveTo(-w / 2 + h * .32, 0); ctx.quadraticCurveTo(-w * .7, -h * 1.2, -w * .35, -h * 1.5); ctx.stroke();
        shadowOn(ctx, 'rgba(0,0,0,.3)', b * .02, b * .008);
        ctx.fillStyle = i % 2 ? '#c8102e' : '#e9dcc4'; ctx.beginPath();
        ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2 + h * .45, -h / 2); ctx.lineTo(w / 2, -h / 2); ctx.lineTo(w / 2, h / 2); ctx.lineTo(-w / 2 + h * .45, h / 2); ctx.closePath(); ctx.fill(); shadowOff(ctx);
        ctx.fillStyle = '#f2ede4'; ctx.beginPath(); ctx.arc(-w / 2 + h * .32, 0, h * .1, 0, TAU); ctx.fill();
        text(ctx, ['NEW IN', 'SOLD OUT', 'Rp ∞', 'LIMITED'][i % 4], h * .25, h * .04, { size: h * .42, fam: BEBAS, weight: 400, color: i % 2 ? '#fff' : '#1a1a1a', ls: .08, maxW: w - h * .7 });
        ctx.restore();
      },
      header(ctx, r) {
        const cx = r.x + r.w / 2, n = narrow(r);
        row(ctx, [tp('OOTD', { fam: PLAY, weight: 800, fill: '#1a1a1a', ls: .02 }),
          gp(.62, (x, y, s) => {
            const R = s * .28; ctx.fillStyle = '#c8102e'; ctx.beginPath(); ctx.arc(x, y + s * .04, R, 0, TAU); ctx.fill();
            ctx.strokeStyle = '#fff'; ctx.lineWidth = R * .22; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.beginPath(); ctx.moveTo(x - R * .45, y + s * .04); ctx.lineTo(x - R * .1, y + s * .04 + R * .35); ctx.lineTo(x + R * .5, y + s * .04 - R * .35); ctx.stroke();
          }),
          tp('check', { fam: PLAY, weight: 'italic 600', fill: '#c8102e', k: .82, dy: .06 })],
          cx, hx(r, .55), r.h * .74, r.w * (n ? .8 : .6), .12);
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), n = narrow(r);
        ctx.fillStyle = '#1a1a1a'; ctx.fillRect(cx - r.w * .4, hx(r, .05), r.w * .8, 2);
        text(ctx, 'OUTFIT ✓   POSE ✓   MOOD ✓', cx, hx(r, .2), { size: 22 * k, fam: GROT, weight: 700, color: '#1a1a1a', ls: .18, maxW: r.w * .84 });
        text(ctx, T.footer, cx, hx(r, .42), { size: 34 * k, fam: PLAY, weight: 'italic 600', color: '#1a1a1a', maxW: r.w * .86 });
        if (T.hashtag) text(ctx, T.hashtag.toUpperCase(), cx, hx(r, .6), { size: 20 * k, fam: GROT, weight: 700, color: '#c8102e', ls: .2, maxW: r.w * .8 });
        const y = hx(r, .82), lh = Math.min(r.h * .13, 42 * k);
        if (!n) {
          barcode(ctx, r.x + r.w * .1, y - lh * .5, r.w * .16, lh, 2002, '#1a1a1a');
          text(ctx, T.date.toUpperCase(), r.x + r.w * .9, y, { size: 17 * k, fam: GROT, weight: 700, color: '#1a1a1a', align: 'right', ls: .15, maxW: r.w * .22 });
          brand(ctx, T, cx, y, r.w * .3, lh, { color: '#1a1a1a', fam: PLAY, weight: 800 });
        } else {
          brand(ctx, T, cx, hx(r, .78), r.w * .34, lh, { color: '#1a1a1a', fam: PLAY, weight: 800 });
          text(ctx, T.date.toUpperCase(), cx, hx(r, .95), { size: 15 * k, fam: GROT, weight: 700, color: '#1a1a1a', ls: .15, maxW: r.w * .8 });
        }
      } },

    /* ---------- 11. GAJIAN VIBES — uang & struk ---------- */
    { id: 't-gajian', name: 'Gajian Vibes', cat: 'judul', radius: 8, shapeBorder: '#fffdf3',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = lin(ctx, 0, 0, W, H, [[0, '#22b46e'], [.6, '#129158'], [1, '#0b6e42']]); ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 2;
        for (let k = 0; k < 14; k++) { ctx.beginPath(); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H * .5 + Math.sin(x / 90 + k * .45) * 120 + (k - 7) * 40); ctx.stroke(); }
        setFont(ctx, 400, 40, BEBAS, 0); ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        for (let y = 40, j = 0; y < H; y += 110, j++) for (let x = (j % 2) * 75; x < W + 75; x += 150) ctx.fillText('Rp', x, y);
      },
      panel(ctx, p) {
        edge(p, 8, 2101 + p.x, (x, y, v) => coin(ctx, x, y, 14 + v * 12));
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .028, 8, 22);
        shadowOn(ctx, 'rgba(0,50,25,.4)', 26, 10); ctx.fillStyle = '#fffdf3'; rr(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 8 + o); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = '#d9b44a'; ctx.lineWidth = Math.max(2, o * .16); rr(ctx, s.x - o * .5, s.y - o * .5, s.w + o, s.h + o, 8 + o * .5); ctx.stroke();
      },
      stickers(ctx, s, i) {
        const b = bmin(s);
        if (i % 2 === 0) stamp(ctx, s.x + s.w - b * .17, s.y + s.h - b * .1, b * .28, ['LUNAS', 'CAIR!'][(i / 2) % 2], '#e63946', -.2);
        else { coin(ctx, s.x + s.w - b * .03, s.y + b * .04, b * .06); coin(ctx, s.x + s.w - b * .1, s.y + b * .02, b * .045); }
      },
      header(ctx, r) {
        const cx = r.x + r.w / 2, n = narrow(r);
        row(ctx, [tp('GAJIAN', { fam: BEBAS, weight: 400, ls: .04, fill: (c, s) => lin(c, 0, -s * .4, 0, s * .4, [[0, '#fff6c4'], [.5, '#f2c230'], [1, '#d89a10']]), stroke: '#0b3d24', strokeW: .1, ext: [.03, .06, '#0b3d24'] }),
          tp('vibes', { fam: PACI, weight: 400, k: .62, dy: .08, rot: -.1, fill: '#fff', stroke: '#0b3d24', strokeW: .16, shadow: 'rgba(0,0,0,.3)' })],
          cx, hx(r, .54), r.h * .8, r.w * (n ? .8 : .58), .1);
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, n = narrow(r), w = Math.min(r.w * (n ? .86 : .56), 640), h = r.h * .92, x = cx - w / 2, y = r.y + r.h * .04, z = clamp(w * .02, 6, 12);
        shadowOn(ctx, 'rgba(0,40,20,.4)', 24, 8); ctx.fillStyle = '#fffdf3'; zigzagRect(ctx, x, y, w, h, z); ctx.fill(); shadowOff(ctx);
        const fs = clamp(h * .08, 12, 26), L = x + w * .08, R = x + w * .92, ink = '#2a2a2a';
        const Y = t => y + z + (h - 2 * z) * t;
        text(ctx, 'STRUK GAJIAN · ' + ymd(), cx, Y(.1), { size: fs * .9, fam: MONO, weight: 700, color: '#777', ls: .1, maxW: w * .84 });
        const dash = t => { ctx.strokeStyle = '#999'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(L, Y(t)); ctx.lineTo(R, Y(t)); ctx.stroke(); ctx.setLineDash([]); };
        dash(.2);
        [['SENYUM x1', 'Rp 0,-', .3], ['TOTAL BAHAGIA', 'TAK TERBATAS', .42]].forEach(([a, b2, t], j) => {
          text(ctx, a, L, Y(t), { size: fs, fam: MONO, weight: 700, color: ink, align: 'left', maxW: w * .4 });
          text(ctx, b2, R, Y(t), { size: fs, fam: MONO, weight: 700, color: j ? '#129158' : ink, align: 'right', maxW: w * .42 });
        });
        dash(.51);
        text(ctx, T.footer, cx, Y(.61), { size: fs * 1.05, fam: POP, weight: 700, color: ink, maxW: w * .86 });
        if (T.hashtag) text(ctx, T.hashtag, cx, Y(.72), { size: fs * .85, fam: MONO, weight: 700, color: '#129158', maxW: w * .8 });
        brand(ctx, T, cx, Y(.87), w * .36, (h - 2 * z) * .12, { color: ink, fam: POP, weight: 800 });
      } },

    /* ---------- 12. NGOPI DULU — kafe kraft ---------- */
    { id: 't-ngopi', name: 'Ngopi Dulu', cat: 'judul', radius: 4, shapeBorder: '#fbf3e6',
      bg(ctx) {
        const W = TK.W, H = TK.H, r = rng(2201);
        ctx.fillStyle = lin(ctx, 0, 0, W, H, [[0, '#d8b48a'], [1, '#c39566']]); ctx.fillRect(0, 0, W, H);
        grain(ctx, 2200, 2202, 'rgba(80,45,15,.12)', 'rgba(255,240,215,.18)');
        for (let k = 0; k < 6; k++) {
          const x = r() * W, y = r() * H, R = 60 + r() * 70;
          ctx.strokeStyle = 'rgba(90,50,20,.16)'; ctx.lineWidth = 6 + r() * 6; ctx.beginPath(); ctx.arc(x, y, R, r() * TAU, r() * TAU + 4.5); ctx.stroke();
          ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, R * .9, 0, TAU); ctx.stroke();
        }
      },
      panel(ctx, p) {
        edge(p, 10, 2203 + p.x, (x, y, v) => bean(ctx, x, y, 16 + v * 10, v * 6));
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .03, 9, 26);
        shadowOn(ctx, 'rgba(60,30,10,.35)', 24, 10); ctx.fillStyle = '#fbf3e6'; ctx.fillRect(s.x - o, s.y - o, s.w + 2 * o, s.h + o * (b >= 420 ? 2.4 : 2)); shadowOff(ctx);
      },
      stickers(ctx, s, i) {
        const b = bmin(s);
        tape(ctx, s.x + s.w / 2, s.y - b * .01, b * .26, b * .07, (i % 2 ? .04 : -.05), 'rgba(255,236,200,.78)');
        if (i % 2 === 0) { ctx.save(); shadowOn(ctx, 'rgba(0,0,0,.25)', b * .02, b * .006); cup(ctx, s.x + s.w - b * .07, s.y + s.h - b * .05, b * .1, '#fbf3e6', '#3b2416'); ctx.restore(); }
        else if (b >= 420) text(ctx, 'kopi susu ♥', s.x + b * .05, s.y + s.h + clamp(b * .03, 9, 26) * .9, { size: clamp(b * .045, 12, 40), fam: CAV, weight: 700, color: '#6b4226', align: 'left', rot: -.03 });
      },
      header(ctx, r) {
        const cx = r.x + r.w / 2, n = narrow(r);
        row(ctx, [gp(.95, (x, y, s) => cup(ctx, x, y + s * .12, s * .58, '#fbf3e6', '#3b2416')),
          tp('Ngopi Dulu', { fam: PACI, weight: 400, fill: '#3b2416', shadow: 'rgba(255,240,215,.7)', oy: -.08 })],
          cx, hx(r, .5), r.h * .58, r.w * (n ? .86 : .6), .12);
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), n = narrow(r), w = r.w * (n ? .86 : .6), h = r.h * .88, x = cx - w / 2, y = r.y + r.h * .08;
        ctx.save(); shadowOn(ctx, 'rgba(60,30,10,.3)', 20, 6); ctx.fillStyle = '#2f241e'; rr(ctx, x, y, w, h, 14); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = Math.max(4, 8 * k); rr(ctx, x, y, w, h, 14); ctx.stroke(); ctx.restore();
        const Y = t => y + h * t, fs = Math.min(h * .12, 34 * k);
        text(ctx, '~ MENU HARI INI ~', cx, Y(.13), { size: fs * .62, fam: GROT, weight: 700, color: '#e9c9a1', ls: .3, maxW: w * .8 });
        text(ctx, 'Kopi Susu · Senyum · Foto Bareng', cx, Y(.3), { size: fs * .9, fam: CAV, weight: 700, color: '#fff8ec', maxW: w * .86 });
        text(ctx, T.footer, cx, Y(.49), { size: fs * .62, fam: POP, weight: 600, color: '#e9c9a1', maxW: w * .86 });
        if (T.hashtag) text(ctx, T.hashtag, cx, Y(.64), { size: fs * .58, fam: POP, weight: 700, color: '#ffb36b', ls: .05, maxW: w * .8 });
        brand(ctx, T, cx, Y(.83), w * .36, h * .12, { color: '#ffffff', fam: POP, weight: 800 });
      } },

    /* ---------- 13. THROWBACK — VHS 90-an ---------- */
    { id: 't-throwback', name: 'Throwback', cat: 'judul', radius: 6, shapeBorder: '#111111',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#1a1530'], [1, '#0e0c1a']]); ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,255,255,.03)'; for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 2);
      },
      panel(ctx, p) {
        const x0 = p.x, pw = p.w, H = TK.H, bw = pw * .05, cols = ['#ff4d6d', '#ff9f1c', '#ffd60a', '#2ec4b6', '#3a86ff'];
        ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, pw, H); ctx.clip(); ctx.lineWidth = bw * .92;
        cols.forEach((c, k) => {
          ctx.strokeStyle = c;
          ctx.beginPath(); ctx.moveTo(x0 + pw * .62 + k * bw, -10); ctx.lineTo(x0 + pw + 20, pw * .36 - k * bw * 1.4); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x0 - 20, H - pw * .36 + k * bw * 1.4); ctx.lineTo(x0 + pw * .38 - k * bw, H + 10); ctx.stroke();
        });
        ctx.restore();
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .022, 6, 18);
        shadowOn(ctx, 'rgba(58,134,255,.45)', 30, 0); ctx.fillStyle = '#f3efe6'; rr(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 6 + o); ctx.fill(); shadowOff(ctx);
      },
      over(ctx, s, i) {
        const b = bmin(s), fs = clamp(b * .05, 13, 46), m = b * .045;
        chroma(ctx, 'PLAY ►', s.x + m, s.y + m + fs * .5, fs, MONO, 700, { align: 'left', ls: .05 });
        if (i === 0) {
          chroma(ctx, 'REC', s.x + s.w - m - fs * .9, s.y + m + fs * .5, fs, MONO, 700, { align: 'right' });
          ctx.fillStyle = '#ff2d2d'; ctx.beginPath(); ctx.arc(s.x + s.w - m - fs * .35, s.y + m + fs * .5, fs * .32, 0, TAU); ctx.fill();
        }
        chroma(ctx, 'AM ' + hhmm(), s.x + m, s.y + s.h - m - fs * 1.6, fs * .85, MONO, 700, { align: 'left' });
        chroma(ctx, ymd().replace(/\./g, ' '), s.x + m, s.y + s.h - m - fs * .5, fs * .85, MONO, 700, { align: 'left' });
      },
      header(ctx, r) {
        const cy = hx(r, .54), n = narrow(r);
        const s = fitSize(ctx, 'THROWBACK', r.h * .78, 400, BEBAS, r.w * (n ? .6 : .5), .06);
        const cx = r.x + r.w / 2 - s * .45;
        [['rgba(0,255,255,.8)', -1], ['rgba(255,0,140,.8)', 1]].forEach(([c, d]) => hero(ctx, 'THROWBACK', cx + d * s * .035, cy, { size: s, fam: BEBAS, weight: 400, ls: .06, fill: c }));
        const res = hero(ctx, 'THROWBACK', cx, cy, { size: s, fam: BEBAS, weight: 400, ls: .06, stroke: '#fff', strokeW: .06,
          fill: (c, z) => { const g = c.createLinearGradient(0, -z * .36, 0, z * .36), cols = ['#ff4d6d', '#ff9f1c', '#ffd60a', '#2ec4b6', '#3a86ff'];
            cols.forEach((col, k) => { g.addColorStop(k / 5, col); g.addColorStop((k + 1) / 5 - .001, col); }); return g; } });
        tag(ctx, "VOL. 90-AN", cx + res.tw / 2 + s * .06, cy - s * .2, s * .15, { anchor: 'tl', bg: '#ffd60a', color: '#111', fam: GROT, rot: .08, rad: .2, ls: .1 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), n = narrow(r);
        const ch = Math.min(r.h * (n ? .6 : .72), (n ? r.w * .74 : r.w * .4) / 1.6), cw = ch * 1.6;
        if (n) {
          cassette(ctx, cx - cw / 2, r.y + r.h * .04, cw, ch, T);
          brand(ctx, T, cx, hx(r, .78), r.w * .3, Math.min(r.h * .1, 36 * k), { color: '#ffffff', fam: BEBAS, weight: 400 });
          text(ctx, (T.hashtag ? T.hashtag + '  ·  ' : '') + T.date, cx, hx(r, .94), { size: 15 * k, fam: MONO, weight: 700, color: '#ffd60a', maxW: r.w * .86 });
        } else {
          cassette(ctx, r.x + r.w * .08, r.y + (r.h - ch) / 2, cw, ch, T);
          const rx = r.x + r.w * .08 + cw + (r.w * .84 - cw) / 2;
          brand(ctx, T, rx, hx(r, .3), r.w * .3, Math.min(r.h * .2, 52 * k), { color: '#ffffff', fam: BEBAS, weight: 400 });
          if (T.hashtag) chroma(ctx, T.hashtag, rx, hx(r, .58), 26 * k, MONO, 700, {});
          text(ctx, 'SIDE A  ·  ' + T.date.toUpperCase(), rx, hx(r, .8), { size: 18 * k, fam: MONO, weight: 700, color: '#ffd60a', ls: .1, maxW: r.w * .4 });
        }
      } },

    /* ---------- 14. GOOD VIBES ONLY — groovy 70-an ---------- */
    { id: 't-goodvibes', name: 'Good Vibes Only', cat: 'judul', radius: 26, shapeBorder: '#f7b538',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = '#fff1d6'; ctx.fillRect(0, 0, W, H);
        grain(ctx, 900, 2401, 'rgba(120,60,20,.05)', 'rgba(255,255,255,.5)');
      },
      panel(ctx, p) {
        const x0 = p.x, pw = p.w, H = TK.H, cols = ['#c2462a', '#f4845f', '#f7b538', '#f497b6'], R = pw * .2, bw = R * .19;
        ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, pw, H); ctx.clip(); ctx.lineWidth = bw * .94;
        cols.forEach((c, k) => {
          ctx.strokeStyle = c;
          ctx.beginPath(); ctx.arc(x0, H, R - k * bw, -Math.PI / 2, 0); ctx.stroke();
          ctx.beginPath(); ctx.arc(x0 + pw, 0, (R - k * bw) * .75, Math.PI / 2, Math.PI); ctx.lineWidth = bw * .7; ctx.stroke(); ctx.lineWidth = bw * .94;
        });
        ctx.restore();
        edge(p, 6, 2402 + p.x, (x, y, v, k) => groovy(ctx, x, y, 16 + v * 12, ['#f4845f', '#f497b6', '#c2462a'][k % 3], '#f7b538', v));
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .03, 9, 26);
        shadowOn(ctx, 'rgba(160,70,30,.25)', 22, 8); ctx.fillStyle = '#f7b538'; rr(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 26 + o); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = '#c2462a'; ctx.lineWidth = Math.max(2, o * .18); rr(ctx, s.x - o * .5, s.y - o * .5, s.w + o, s.h + o, 26 + o * .5); ctx.stroke();
      },
      stickers(ctx, s, i) {
        const b = bmin(s);
        if (i % 2 === 0) groovy(ctx, s.x + s.w - b * .04, s.y + b * .04, b * .09, '#f497b6', '#f7b538', .3);
        else groovy(ctx, s.x + b * .04, s.y + s.h - b * .04, b * .09, '#f4845f', '#fff1d6', .1);
        starShape(ctx, s.x + (i % 2 ? s.w - b * .05 : b * .05), s.y + (i % 2 ? b * .05 : s.h - b * .05), b * .03, '#fff1d6', '#c2462a');
      },
      header(ctx, r) {
        const cx = r.x + r.w / 2, n = narrow(r);
        hero(ctx, 'Good Vibes Only', cx, hx(r, .5), { size: r.h * .56, maxW: r.w * (n ? .86 : .66), fam: PACI, weight: 400, oy: -.12,
          fill: '#c2462a', stroke: '#6b3e26', strokeW: .05, ext: [.03, .055, '#f7b538'] });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), R = 30 * k, y = hx(r, .13);
        ['#c2462a', '#f4845f', '#f7b538'].forEach((c, j) => { ctx.strokeStyle = c; ctx.lineWidth = R * .2; ctx.beginPath(); ctx.arc(cx, y + R * .5, R - j * R * .28, Math.PI, 0); ctx.stroke(); });
        foot(ctx, r, T, { pos: [.34, .55, .76, .93], fam: POP, size: 32, weight: 700, color: '#6b3e26', tag: { bg: '#c2462a', color: '#fff1d6', fam: POP }, logo: { color: '#6b3e26' } });
      } },

    /* ---------- 15. COUPLE GOALS — merah cinta ---------- */
    { id: 't-couple', name: 'Couple Goals', cat: 'judul', radius: 14, shapeBorder: '#fdf0d5',
      tilt: (i, L) => (L && L.shots > 1 ? [.012, -.012, .01, -.01][i % 4] : 0),
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = lin(ctx, 0, 0, W * .4, H, [[0, '#c1121f'], [1, '#7a0010']]); ctx.fillRect(0, 0, W, H);
        for (let y = 30, j = 0; y < H + 60; y += 96, j++) for (let x = (j % 2) * 60; x < W + 60; x += 120) heartSticker(ctx, x, y, 26, 'rgba(253,240,213,.1)', null, (j % 3 - 1) * .2);
      },
      panel(ctx, p) {
        edge(p, 8, 2501 + p.x, (x, y, v, k) => (k % 2 ? heartSticker(ctx, x, y, 18 + v * 14, '#ffb3c1', null, v - .5) : sparkle(ctx, x, y, 7 + v * 8, '#fdf0d5')));
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .03, 9, 26);
        shadowOn(ctx, 'rgba(40,0,0,.45)', 28, 10); ctx.fillStyle = '#fdf0d5'; rr(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 14 + o); ctx.fill(); shadowOff(ctx);
      },
      stickers(ctx, s, i) {
        const b = bmin(s);
        heartSticker(ctx, s.x + s.w - b * .04, s.y + b * .05, b * .12, '#e5173f', '#fdf0d5', .2);
        if (i === 0) tag(ctx, 'you & me', s.x + b * .04, s.y + s.h - b * .12, clamp(b * .05, 13, 46), { bg: '#fdf0d5', color: '#c1121f', fam: CAV, rot: -.06, rad: .1, shadow: 'rgba(0,0,0,.25)' });
      },
      header(ctx, r) {
        const cx = r.x + r.w / 2, n = narrow(r);
        const res = row(ctx, [tp('Couple', { fam: GV, weight: 400, k: 1.25, fill: '#fdf0d5', shadow: 'rgba(60,0,0,.5)', oy: .06 }),
          tp('GOALS', { fam: BEBAS, weight: 400, k: .7, ls: .12, dy: .05, fill: '#ffb3c1' })],
          cx, hx(r, .52), r.h * .6, r.w * (n ? .76 : .56), .3);
        [-1, 1].forEach(d => heartSticker(ctx, cx + d * (res.w / 2 + res.s * .4), hx(r, .5), res.s * .36, '#ffb3c1', '#fdf0d5', d * .25));
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), n = narrow(r), w = r.w * (n ? .84 : .56), h = Math.min(r.h * .62, w * .42), x = cx - w / 2, y = r.y + r.h * .04;
        shadowOn(ctx, 'rgba(40,0,0,.4)', 22, 8); ctx.fillStyle = '#fdf0d5'; ticketPath(ctx, x, y, w, h, h * .14); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = 'rgba(193,18,31,.55)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
        ticketPath(ctx, x + h * .08, y + h * .08, w - h * .16, h - h * .16, h * .1); ctx.stroke(); ctx.setLineDash([]);
        text(ctx, 'ADMIT TWO', cx, y + h * .33, { size: h * .3, fam: BEBAS, weight: 400, color: '#c1121f', ls: .15, maxW: w * .7 });
        const hw = measure(ctx, 'ADMIT TWO', Math.min(h * .3, w * .7), 400, BEBAS, .15);
        [-1, 1].forEach(d => heartSticker(ctx, cx + d * (Math.min(hw, w * .7) / 2 + h * .14), y + h * .33, h * .14, '#e5173f'));
        text(ctx, T.footer, cx, y + h * .62, { size: h * .13, fam: POP, weight: 600, color: '#7a0010', maxW: w * .78 });
        text(ctx, T.date.toUpperCase(), cx, y + h * .8, { size: h * .09, fam: GROT, weight: 700, color: '#c1121f', ls: .2, maxW: w * .7 });
        const ly = (y + h + r.y + r.h) / 2;
        brand(ctx, T, cx, ly - (T.hashtag ? r.h * .045 : 0), r.w * .3, Math.min(r.h * .11, 40 * k), { color: '#ffffff', fam: POP, weight: 800 });
        if (T.hashtag) text(ctx, T.hashtag, cx, ly + r.h * .1, { size: 17 * k, fam: POP, weight: 700, color: '#ffb3c1', ls: .08, maxW: r.w * .8 });
      } },

    /* ---------- 16. SOBAT GADGET — UI teknologi ---------- */
    { id: 't-gadget', name: 'Sobat Gadget', cat: 'judul', radius: 14, shapeBorder: '#7b5cff',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = '#0a0f1f'; ctx.fillRect(0, 0, W, H);
        glow(ctx, W * .1, H * .2, W * .7, '58,123,253', .35); glow(ctx, W * .95, H * .55, W * .6, '155,92,255', .3); glow(ctx, W * .3, H * .95, W * .6, '255,122,24', .25);
        ctx.fillStyle = 'rgba(120,200,255,.14)';
        for (let y = 15; y < H; y += 30) for (let x = 15; x < W; x += 30) ctx.fillRect(x - 1, y - 1, 2.4, 2.4);
      },
      panel(ctx, p) {
        const r = rng(2601 + p.x), H = TK.H, m = p.slots[0].x - p.x;
        ctx.strokeStyle = 'rgba(76,201,240,.45)'; ctx.fillStyle = 'rgba(76,201,240,.8)'; ctx.lineWidth = 2;
        for (let k = 0; k < 6; k++) {
          const left = k % 2 === 0, xa = left ? p.x + 6 : p.x + p.w - 6, xb = left ? p.x + m * .5 : p.x + p.w - m * .5, y0 = 200 + r() * (H - 400), y1 = y0 + (r() - .5) * 140;
          ctx.beginPath(); ctx.moveTo(xa, y0); ctx.lineTo(xb, y0); ctx.lineTo(xb, y1); ctx.stroke();
          ctx.beginPath(); ctx.arc(xb, y1, 4, 0, TAU); ctx.fill();
        }
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .026, 7, 22);
        shadowOn(ctx, 'rgba(90,120,255,.45)', 34, 0); ctx.fillStyle = '#141b2f'; rr(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 14 + o); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = lin(ctx, s.x, s.y, s.x + s.w, s.y + s.h, [[0, '#4cc9f0'], [.5, '#7b5cff'], [1, '#ff7a18']]); ctx.lineWidth = Math.max(2, o * .22);
        rr(ctx, s.x - o * .5, s.y - o * .5, s.w + o, s.h + o, 14 + o * .5); ctx.stroke();
      },
      over(ctx, s, i) {
        const b = bmin(s), bh = clamp(b * .07, 18, 60);
        ctx.save(); rr(ctx, s.x, s.y, s.w, s.h, 14); ctx.clip();
        ctx.fillStyle = 'rgba(10,15,31,.7)'; ctx.fillRect(s.x, s.y, s.w, bh);
        ['#ff5f57', '#febc2e', '#28c840'].forEach((c, k) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(s.x + bh * (.6 + k * .55), s.y + bh / 2, bh * .17, 0, TAU); ctx.fill(); });
        text(ctx, 'IMG_ELS_0' + (i + 1) + '.JPG', s.x + s.w / 2, s.y + bh / 2, { size: bh * .4, fam: GROT, weight: 700, color: 'rgba(255,255,255,.88)', ls: .08, maxW: s.w * .5 });
        battery(ctx, s.x + s.w - bh * 1.15, s.y + bh * .32, bh * .36, '#28c840');
        ctx.restore();
      },
      stickers(ctx, s, i) {
        const b = bmin(s);
        if (i % 2 === 0) {
          const x = s.x + s.w - b * .16, y = s.y + s.h - b * .16;
          tag(ctx, 'klik!', x - b * .01, y - b * .015, clamp(b * .035, 11, 32), { anchor: 'tr', bg: '#ff7a18', color: '#fff', fam: GROT, rad: .5 });
          cursor(ctx, x, y, b * .09, -.1);
        } else tag(ctx, '♥ 100%', s.x + b * .04, s.y + s.h - b * .1, clamp(b * .036, 11, 32), { bg: 'rgba(10,15,31,.75)', color: '#4cc9f0', fam: GROT, rad: .5, border: 'rgba(76,201,240,.7)', bw: 2 });
      },
      header(ctx, r) {
        const cx = r.x + r.w / 2, n = narrow(r);
        const grad = (c, s, tw) => lin(c, -tw / 2, 0, tw / 2, 0, [[0, '#4cc9f0'], [.5, '#9b7bff'], [1, '#ff8a3d']]);
        row(ctx, [tp('<', { fam: GROT, weight: 700, fill: '#4cc9f0', k: .8 }),
          tp('Sobat Gadget', { fam: ORB, weight: 800, fill: grad, glow: 'rgba(110,130,255,.55)' }),
          tp('/>', { fam: GROT, weight: 700, fill: '#ff8a3d', k: .8 })],
          cx, hx(r, .52), r.h * .5, r.w * (n ? .92 : .7), .16);
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), n = narrow(r), w = r.w * (n ? .86 : .6), h = r.h * .66, x = cx - w / 2, y = r.y + r.h * .03;
        shadowOn(ctx, 'rgba(90,120,255,.4)', 26, 0); ctx.fillStyle = 'rgba(16,22,40,.92)'; rr(ctx, x, y, w, h, 14); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = 'rgba(76,201,240,.45)'; ctx.lineWidth = 2; ctx.stroke();
        const bh = h * .18;
        ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.save(); rr(ctx, x, y, w, h, 14); ctx.clip(); ctx.fillRect(x, y, w, bh); ctx.restore();
        ['#ff5f57', '#febc2e', '#28c840'].forEach((c, j) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + bh * (.6 + j * .55), y + bh / 2, bh * .17, 0, TAU); ctx.fill(); });
        text(ctx, 'terminal — els.id', cx, y + bh / 2, { size: bh * .42, fam: MONO, weight: 700, color: 'rgba(255,255,255,.5)', maxW: w * .5 });
        const fs = Math.min(h * .13, 28 * k), L = x + w * .05;
        text(ctx, '$ els --photobooth --mode=keren', L, y + h * .36, { size: fs, fam: MONO, weight: 700, color: '#28c840', align: 'left', maxW: w * .9 });
        text(ctx, '> ' + (T.footer || 'siap!'), L, y + h * .58, { size: fs, fam: MONO, weight: 700, color: '#ffffff', align: 'left', maxW: w * .9 });
        text(ctx, '> ' + (T.hashtag || 'foto tersimpan ✓') + '  ▍', L, y + h * .8, { size: fs, fam: MONO, weight: 700, color: '#4cc9f0', align: 'left', maxW: w * .9 });
        brand(ctx, T, cx, hx(r, .83), r.w * .3, Math.min(r.h * .12, 40 * k), { color: '#ffffff', fam: ORB, weight: 800 });
        text(ctx, T.date, cx, hx(r, .965), { size: 15 * k, fam: GROT, weight: 700, color: '#8fa3c8', ls: .15, maxW: r.w * .8 });
      } }
  ];

  PB.THEMES.push(...TITLES.map(safe));
})();
