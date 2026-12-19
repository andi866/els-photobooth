/* Template tambahan #2 (dimuat setelah themes-extra.js): hari spesial, tren, elegan, tech.
   Canvas 2D murni, tanpa gambar eksternal. */
(function () {
  const PB = window.PB;
  if (!PB || !PB.TK || !PB.THEMES) return;
  const TK = PB.TK;
  const { rr, setFont, text, pill, brand, goldGrad, star, shadowOn, shadowOff, hx, fk, sparkle, heartSticker, bow, ymd } = TK;
  const TAU = Math.PI * 2;
  const POP = 'Poppins, sans-serif', PLAY = '"Playfair Display", serif', GROT = '"Space Grotesk", sans-serif',
    BEBAS = '"Bebas Neue", sans-serif', FRED = 'Fredoka, sans-serif', PACI = 'Pacifico, cursive',
    GV = '"Great Vibes", cursive', DSC = '"Dancing Script", cursive', MONO = 'Consolas, "Courier New", monospace';

  // Muat font skrip lebih awal agar thumbnail pertama tidak memakai font cadangan
  if (document.fonts && document.fonts.load) ['400 40px "Great Vibes"', '700 40px "Dancing Script"']
    .forEach(f => document.fonts.load(f).catch(() => null));

  /* ---------------- HELPER ---------------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const bmin = s => Math.min(s.w, s.h);
  const join = (arr, sep) => arr.filter(Boolean).join(sep);
  function lin(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(s => g.addColorStop(s[0], s[1])); return g;
  }
  function radG(ctx, x, y, r0, r1, stops) {
    const g = ctx.createRadialGradient(x, y, Math.max(0, r0), x, y, Math.max(1, r1));
    stops.forEach(s => g.addColorStop(s[0], s[1])); return g;
  }
  function glow(ctx, x, y, r, rgb, a) {
    ctx.fillStyle = radG(ctx, x, y, 0, r, [[0, `rgba(${rgb},${a})`], [.45, `rgba(${rgb},${(a * .35).toFixed(3)})`], [1, `rgba(${rgb},0)`]]);
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  function measure(ctx, str, size, weight, fam, ls) {
    setFont(ctx, weight, size, fam, ls); const w = ctx.measureText(str || '').width;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    return w;
  }
  function fitSize(ctx, str, size, weight, fam, maxW, ls) {
    let s = size; while (s > 8 && measure(ctx, str, s, weight, fam, ls) > maxW) s *= .93; return s;
  }
  const yearNow = () => new Date().getFullYear();
  const shortDate = () => new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/\./g, '').toUpperCase();
  function hhmm() { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  /* Titik acak di tepi kiri/kanan panel (agar hiasan tidak menimpa teks di tengah) */
  function edgeScatter(p, n, seed, fn) {
    const r = PB.rng(seed), H = TK.H, m = Math.max(28, p.w * .09);
    for (let k = 0; k < n; k++) { const left = k % 2 === 0, x = left ? p.x + 14 + r() * m : p.x + p.w - 14 - r() * m; fn(x, 30 + r() * (H - 60), r()); }
  }
  // Bungkus setiap hook dengan save/restore agar state kanvas selalu seimbang
  function safe(t) {
    ['bg', 'panel', 'under', 'over', 'stickers', 'header', 'footer'].forEach(k => {
      const f = t[k]; if (!f) return;
      t[k] = function (ctx, a, b, c) { ctx.save(); try { return f.call(this, ctx, a, b, c); } finally { ctx.restore(); } };
    });
    return t;
  }
  /* Bayangan lembut untuk bentuk semi-transparan (bentuk digambar jauh di luar, hanya bayangannya yang tampak) */
  function softShadow(ctx, pathFn, color, blur, dy) {
    const m = ctx.getTransform ? ctx.getTransform() : { a: 1 }, k = m.a || 1;
    ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = blur * k; ctx.shadowOffsetX = 20000 * k; ctx.shadowOffsetY = (dy || 0) * k;
    ctx.translate(-20000, 0); pathFn(); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore();
  }
  function card(ctx, x, y, w, h, rad, fill, sh, blur, dy) {
    if (sh) shadowOn(ctx, sh, blur || 28, dy == null ? 10 : dy);
    ctx.fillStyle = fill; rr(ctx, x, y, w, h, rad); ctx.fill(); shadowOff(ctx);
  }

  /* ---------------- ORNAMEN & DOODLE ---------------- */
  function star8(ctx, x, y, R, fill, stroke, lw) { // bintang segi-8 (dua persegi bertumpuk)
    ctx.beginPath();
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 - Math.PI / 2, d = k % 2 ? R * .765 : R; ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.5; ctx.stroke(); }
  }
  function ornament(ctx, cx, y, half, color, s) { // garis — bintang — garis
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.2, s * .14);
    ctx.beginPath(); ctx.moveTo(cx - half, y); ctx.lineTo(cx - s * 1.7, y); ctx.moveTo(cx + s * 1.7, y); ctx.lineTo(cx + half, y); ctx.stroke();
    star8(ctx, cx, y, s, color);
    ctx.fillStyle = color; [-1, 1].forEach(d => { ctx.beginPath(); ctx.arc(cx + d * half, y, s * .24, 0, TAU); ctx.fill(); });
  }
  function diamondRule(ctx, cx, y, half, color, s) { // garis — belah ketupat — garis
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, s * .16);
    ctx.beginPath(); ctx.moveTo(cx - half, y); ctx.lineTo(cx - s * 1.8, y); ctx.moveTo(cx + s * 1.8, y); ctx.lineTo(cx + half, y); ctx.stroke();
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(cx, y - s); ctx.lineTo(cx + s, y); ctx.lineTo(cx, y + s); ctx.lineTo(cx - s, y); ctx.closePath(); ctx.fill();
    [-1, 1].forEach(d => { ctx.beginPath(); ctx.moveTo(cx + d * s * 1.35, y - s * .4); ctx.lineTo(cx + d * s * 1.75, y); ctx.lineTo(cx + d * s * 1.35, y + s * .4); ctx.lineTo(cx + d * s * .95, y); ctx.closePath(); ctx.fill(); });
  }
  function crescent(ctx, x, y, R, fill, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.clip();
    ctx.beginPath(); ctx.rect(-R - 2, -R - 2, 2 * R + 4, 2 * R + 4); ctx.arc(R * .4, -R * .2, R * .84, 0, TAU);
    ctx.fillStyle = fill; ctx.fill('evenodd');
    ctx.restore();
  }
  function balloon(ctx, x, y, w, c) { // c = [terang, gelap]
    const h = w * 1.18;
    ctx.strokeStyle = 'rgba(110,90,140,.5)'; ctx.lineWidth = Math.max(1, w * .02);
    ctx.beginPath(); ctx.moveTo(x, y + h / 2 + w * .07);
    ctx.bezierCurveTo(x - w * .12, y + h * .62, x + w * .12, y + h * .72, x - w * .02, y + h * .85); ctx.stroke();
    shadowOn(ctx, 'rgba(110,80,150,.25)', w * .14, w * .06);
    ctx.fillStyle = radG(ctx, x - w * .16, y - h * .2, w * .03, w * .75, [[0, '#ffffff'], [.28, c[0]], [1, c[1]]]);
    ctx.beginPath(); ctx.ellipse(x, y, w / 2, h / 2, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, y + h / 2 - w * .02); ctx.lineTo(x - w * .07, y + h / 2 + w * .08); ctx.lineTo(x + w * .07, y + h / 2 + w * .08); ctx.closePath(); ctx.fillStyle = c[1]; ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(x - w * .2, y - h * .24, w * .07, w * .13, -.5, 0, TAU); ctx.fill();
  }
  function partyHat(ctx, x, y, h, rot, c1, c2) { // (x,y) = tengah alas
    const w = h * .62;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    const cone = () => { ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(0, -h); ctx.lineTo(w / 2, 0); ctx.quadraticCurveTo(0, h * .12, -w / 2, 0); ctx.closePath(); };
    shadowOn(ctx, 'rgba(90,60,120,.3)', h * .1, h * .04); cone(); ctx.fillStyle = c1; ctx.fill(); shadowOff(ctx);
    ctx.save(); cone(); ctx.clip(); ctx.fillStyle = c2;
    for (let k = 0; k < 7; k++) { ctx.beginPath(); ctx.arc((k % 2 ? .18 : -.15) * w, -h * (.18 + k * .12), h * .045, 0, TAU); ctx.fill(); }
    ctx.restore();
    cone(); ctx.lineWidth = Math.max(1.5, h * .03); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.fillStyle = c2; [-1, 0, 1].forEach(d => { ctx.beginPath(); ctx.arc(d * h * .06, -h - h * .04 + Math.abs(d) * h * .03, h * .07, 0, TAU); ctx.fill(); });
    ctx.restore();
  }
  function candle(ctx, x, yb, w, h, col) {
    ctx.fillStyle = col; rr(ctx, x - w / 2, yb - h, w, h, w * .2); ctx.fill();
    ctx.save(); rr(ctx, x - w / 2, yb - h, w, h, w * .2); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = w * .32;
    for (let yy = yb - h - w; yy < yb + w; yy += w * 1.2) { ctx.beginPath(); ctx.moveTo(x - w, yy + w * .8); ctx.lineTo(x + w, yy - w * .8); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = '#5b3a2a'; ctx.lineWidth = Math.max(1, w * .12);
    ctx.beginPath(); ctx.moveTo(x, yb - h); ctx.lineTo(x, yb - h - w * .35); ctx.stroke();
    const fy = yb - h - w * .3;
    glow(ctx, x, fy - w * .5, w * 2.2, '255,200,80', .45);
    ctx.fillStyle = radG(ctx, x, fy - w * .3, 0, w * .9, [[0, '#fffbe0'], [.5, '#ffd23f'], [1, '#ff8a00']]);
    ctx.beginPath(); ctx.moveTo(x, fy - w * 1.5); ctx.quadraticCurveTo(x + w * .7, fy - w * .35, x, fy); ctx.quadraticCurveTo(x - w * .7, fy - w * .35, x, fy - w * 1.5); ctx.fill();
  }
  function drip(ctx, x, y, w, h, col, seed) { // lapisan krim meleleh
    const n = Math.max(5, Math.round(w / (h * .9))), step = w / n, r = PB.rng(seed || 3), base = h * .3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y);
    for (let i = n - 1; i >= 0; i--) {
      const xm = x + (i + .5) * step, ext = h * (.45 + r() * .55);
      ctx.lineTo(x + (i + 1) * step, y + base); ctx.lineTo(x + (i + 1) * step, y + ext); ctx.arc(xm, y + ext, step / 2, 0, Math.PI); ctx.lineTo(x + i * step, y + base);
    }
    ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  }
  function cake(ctx, cx, by, w) { // (cx, by) = tengah piring bawah
    const h1 = w * .34, h2 = w * .26, w1 = w * .9, w2 = w * .62;
    shadowOn(ctx, 'rgba(140,60,100,.25)', w * .1, w * .03);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(cx, by, w * .58, w * .075, 0, 0, TAU); ctx.fill(); shadowOff(ctx);
    ctx.strokeStyle = '#ecd3df'; ctx.lineWidth = Math.max(1, w * .015); ctx.stroke();
    const y1 = by - w * .03 - h1;
    ctx.fillStyle = lin(ctx, cx - w1 / 2, 0, cx + w1 / 2, 0, [[0, '#f5a8bd'], [.5, '#ffcfdc'], [1, '#f19ab2']]); rr(ctx, cx - w1 / 2, y1, w1, h1, w * .05); ctx.fill();
    drip(ctx, cx - w1 / 2, y1, w1, h1 * .45, '#fffaf3', 5);
    ctx.fillStyle = '#ff6f91'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(cx - w1 * .36 + k * w1 * .18, y1 + h1 * .76, w * .022, 0, TAU); ctx.fill(); }
    const y2 = y1 - h2;
    ctx.fillStyle = lin(ctx, cx - w2 / 2, 0, cx + w2 / 2, 0, [[0, '#f9d56e'], [.5, '#fff0b5'], [1, '#f3c74f']]); rr(ctx, cx - w2 / 2, y2, w2, h2 + w * .02, w * .05); ctx.fill();
    drip(ctx, cx - w2 / 2, y2, w2, h2 * .5, '#ff8fab', 9);
    ['#7cc6ff', '#ff6f91', '#5fd3b3'].forEach((c, k) => candle(ctx, cx + (k - 1) * w2 * .3, y2 + w * .01, w * .055, w * .2, c));
  }
  function gift(ctx, cx, by, w, c1, c2) {
    const h = w * .72, lid = w * .2;
    shadowOn(ctx, 'rgba(110,60,120,.25)', w * .1, w * .04);
    ctx.fillStyle = c1; rr(ctx, cx - w * .44, by - h, w * .88, h, w * .05); ctx.fill(); shadowOff(ctx);
    ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(cx - w * .44, by - h + lid, w * .88, w * .04);
    ctx.fillStyle = c1; rr(ctx, cx - w / 2, by - h - lid * .2, w, lid, w * .05); ctx.fill();
    ctx.fillStyle = c2; ctx.fillRect(cx - w * .07, by - h - lid * .2, w * .14, h + lid * .2);
    ctx.fillRect(cx - w / 2, by - h - lid * .2 + lid * .35, w, lid * .3);
    bow(ctx, cx, by - h - lid * .2, w * .42, c2, 0);
  }
  function envelope(ctx, cx, cy, w, rot, seal) {
    const h = w * .66;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0);
    shadowOn(ctx, 'rgba(140,20,50,.28)', w * .1, w * .04);
    ctx.fillStyle = '#fffaf7'; rr(ctx, -w / 2, -h / 2, w, h, w * .04); ctx.fill(); shadowOff(ctx);
    ctx.fillStyle = '#ffe9ee'; ctx.beginPath(); ctx.moveTo(-w / 2, h / 2); ctx.lineTo(0, h * .02); ctx.lineTo(w / 2, h / 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffdce4'; ctx.beginPath(); ctx.moveTo(-w / 2 + 1, -h / 2 + 1); ctx.lineTo(0, h * .12); ctx.lineTo(w / 2 - 1, -h / 2 + 1); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f1a9b9'; ctx.lineWidth = Math.max(1, w * .015); ctx.lineJoin = 'round'; ctx.stroke();
    heartSticker(ctx, 0, h * .1, w * .24, seal || '#e5173f', '#ffffff', 0);
    ctx.restore();
  }
  function candyHeart(ctx, cx, cy, size, fill, ink, word, rot) { // permen hati bertulisan
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0);
    ctx.save(); shadowOn(ctx, 'rgba(150,30,70,.3)', size * .12, size * .05); heartSticker(ctx, 0, 0, size, fill, '#ffffff', 0); ctx.restore();
    const parts = word.split(' '), fs = size * (parts.length > 1 ? .2 : .24);
    parts.forEach((p, k) => text(ctx, p, 0, -size * .06 + (k - (parts.length - 1) / 2) * fs * 1.02, { size: fs, fam: BEBAS, weight: 400, color: ink, ls: .06, maxW: size * .62 }));
    ctx.restore();
  }
  function fanous(ctx, x, y0, h) { // lentera Ramadan; y0 = titik gantung, h = tinggi total
    const lineL = h * .16, w = h * .36, gold = goldGrad(ctx, x - w / 2, 0, x + w / 2, 0);
    ctx.strokeStyle = 'rgba(230,194,122,.8)'; ctx.lineWidth = Math.max(1, h * .008);
    ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + lineL); ctx.stroke();
    let y = y0 + lineL;
    ctx.lineWidth = Math.max(1.2, h * .012); ctx.strokeStyle = gold; ctx.beginPath(); ctx.arc(x, y + h * .02, h * .02, 0, TAU); ctx.stroke();
    y += h * .04;
    ctx.fillStyle = gold; ctx.beginPath(); ctx.moveTo(x - w * .38, y + h * .1); ctx.quadraticCurveTo(x - w * .32, y, x, y); ctx.quadraticCurveTo(x + w * .32, y, x + w * .38, y + h * .1); ctx.closePath(); ctx.fill();
    y += h * .1;
    ctx.fillRect(x - w * .46, y - h * .005, w * .92, h * .03); y += h * .025;
    const bh = h * .38, yb = y;
    glow(ctx, x, yb + bh * .5, w * 1.35, '255,190,90', .38);
    const P = [[-.4, 0], [.4, 0], [.5, .3], [.36, 1], [-.36, 1], [-.5, .3]];
    const body = () => { ctx.beginPath(); P.forEach(([u, v], i) => (i ? ctx.lineTo(x + u * w, yb + v * bh) : ctx.moveTo(x + u * w, yb + v * bh))); ctx.closePath(); };
    body(); ctx.fillStyle = radG(ctx, x, yb + bh * .45, w * .05, w * .7, [[0, '#fff6cf'], [.45, '#ffcf6b'], [1, '#d9822b']]); ctx.fill();
    ctx.strokeStyle = gold; ctx.lineWidth = Math.max(1.2, h * .012); body(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - w * .5, yb + bh * .3); ctx.lineTo(x + w * .5, yb + bh * .3);
    [-.2, .2].forEach(u => { ctx.moveTo(x + u * w, yb); ctx.lineTo(x + u * w * 1.25, yb + bh * .3); ctx.lineTo(x + u * w * .9, yb + bh); });
    ctx.stroke();
    star8(ctx, x, yb + bh * .64, w * .13, null, 'rgba(160,90,20,.75)', Math.max(1, h * .008));
    y = yb + bh; ctx.fillStyle = gold; ctx.fillRect(x - w * .4, y, w * .8, h * .03); y += h * .03;
    ctx.beginPath(); ctx.moveTo(x - w * .3, y); ctx.lineTo(x + w * .3, y); ctx.lineTo(x, y + h * .12); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y + h * .14, h * .018, 0, TAU); ctx.fill();
  }
  function ketupat(ctx, cx, cy, s, rot) { // s = tinggi diagonal badan
    const a = s / Math.SQRT2, n = 4, c = a / n;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0);
    // ekor janur
    ctx.lineCap = 'round';
    [-1, 1].forEach(d => {
      ctx.strokeStyle = '#4f8f2c'; ctx.lineWidth = s * .075;
      ctx.beginPath(); ctx.moveTo(0, -s * .45); ctx.quadraticCurveTo(d * s * .2, -s * .72, d * s * .1, -s * 1.02); ctx.stroke();
      ctx.strokeStyle = '#9ad05a'; ctx.lineWidth = s * .03;
      ctx.beginPath(); ctx.moveTo(0, -s * .47); ctx.quadraticCurveTo(d * s * .19, -s * .72, d * s * .1, -s * 1.0); ctx.stroke();
    });
    ctx.save(); ctx.rotate(Math.PI / 4);
    shadowOn(ctx, 'rgba(0,30,10,.35)', s * .12, s * .05); ctx.fillStyle = '#5a9e34'; ctx.fillRect(-a / 2, -a / 2, a, a); shadowOff(ctx);
    ctx.save(); ctx.beginPath(); ctx.rect(-a / 2, -a / 2, a, a); ctx.clip();
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = -a / 2 + i * c, y = -a / 2 + j * c, lt = (i + j) % 2 === 0;
      ctx.fillStyle = lt ? '#a7d65f' : '#6aad3a'; ctx.fillRect(x, y, c, c);
      ctx.strokeStyle = lt ? 'rgba(255,255,220,.55)' : 'rgba(30,80,20,.35)'; ctx.lineWidth = c * .07; ctx.beginPath();
      if (lt) { ctx.moveTo(x + c * .15, y + c * .5); ctx.lineTo(x + c * .85, y + c * .5); } else { ctx.moveTo(x + c * .5, y + c * .15); ctx.lineTo(x + c * .5, y + c * .85); }
      ctx.stroke();
    }
    ctx.fillStyle = lin(ctx, -a / 2, -a / 2, a / 2, a / 2, [[0, 'rgba(255,255,220,.25)'], [.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,40,10,.3)']]); ctx.fillRect(-a / 2, -a / 2, a, a);
    ctx.restore();
    ctx.strokeStyle = '#2f5f1a'; ctx.lineWidth = Math.max(1, s * .025); ctx.strokeRect(-a / 2, -a / 2, a, a);
    ctx.lineWidth = Math.max(1, s * .012); ctx.beginPath();
    for (let k = 1; k < n; k++) { ctx.moveTo(-a / 2 + k * c, -a / 2); ctx.lineTo(-a / 2 + k * c, a / 2); ctx.moveTo(-a / 2, -a / 2 + k * c); ctx.lineTo(a / 2, -a / 2 + k * c); }
    ctx.stroke();
    ctx.restore(); ctx.restore();
  }
  function mosque(ctx, cx, baseY, w, color) {
    const u = w / 10; ctx.fillStyle = color; ctx.beginPath();
    ctx.rect(cx - u * 3.2, baseY - u * 1.6, u * 6.4, u * 1.6);
    ctx.moveTo(cx - u * 1.8, baseY - u * 1.6); ctx.bezierCurveTo(cx - u * 1.9, baseY - u * 3.4, cx - u * .2, baseY - u * 3.6, cx, baseY - u * 4.1);
    ctx.bezierCurveTo(cx + u * .2, baseY - u * 3.6, cx + u * 1.9, baseY - u * 3.4, cx + u * 1.8, baseY - u * 1.6); ctx.closePath();
    [-1, 1].forEach(d => { const x = cx + d * u * 2.6; ctx.moveTo(x - u * .7, baseY - u * 1.6); ctx.quadraticCurveTo(x, baseY - u * 3, x + u * .7, baseY - u * 1.6); ctx.closePath(); });
    [-1, 1].forEach(d => {
      const x = cx + d * u * 4.2;
      ctx.rect(x - u * .3, baseY - u * 4.2, u * .6, u * 4.2);
      ctx.moveTo(x - u * .38, baseY - u * 4.2); ctx.lineTo(x, baseY - u * 5); ctx.lineTo(x + u * .38, baseY - u * 4.2); ctx.closePath();
      ctx.rect(x - u * .42, baseY - u * 3.2, u * .84, u * .18);
    });
    ctx.fill();
  }
  function bunting(ctx, x0, x1, y, ph, cols) { // umbul-umbul segitiga
    const w = x1 - x0, n = Math.max(6, Math.round(w / (ph * 1.05))), sg = ph * .45;
    const yAt = t => y + sg * 4 * t * (1 - t);
    ctx.strokeStyle = 'rgba(90,60,60,.5)'; ctx.lineWidth = Math.max(1, ph * .05);
    ctx.beginPath(); for (let k = 0; k <= 30; k++) { const t = k / 30; ctx.lineTo(x0 + w * t, yAt(t)); } ctx.stroke();
    for (let k = 0; k < n; k++) {
      const t0 = (k + .08) / n, t1 = (k + .92) / n, tm = (k + .5) / n, col = cols[k % cols.length];
      ctx.beginPath(); ctx.moveTo(x0 + w * t0, yAt(t0)); ctx.lineTo(x0 + w * t1, yAt(t1)); ctx.lineTo(x0 + w * tm, yAt(tm) + ph); ctx.closePath();
      shadowOn(ctx, 'rgba(0,0,0,.18)', ph * .15, ph * .06); ctx.fillStyle = col; ctx.fill(); shadowOff(ctx);
      if (col === '#ffffff') { ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 1; ctx.stroke(); }
    }
  }
  function flagPole(ctx, x, yb, h, rot) { // bendera merah putih berkibar
    ctx.save(); ctx.translate(x, yb); ctx.rotate(rot || 0);
    ctx.strokeStyle = '#9a9a9a'; ctx.lineWidth = Math.max(2, h * .035); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
    ctx.fillStyle = '#e8b64c'; ctx.beginPath(); ctx.arc(0, -h, h * .045, 0, TAU); ctx.fill();
    const fw = h * .64, fh = h * .42, y0 = -h + h * .05, wv = fh * .13;
    const half = (top, bot, col) => {
      ctx.beginPath(); ctx.moveTo(0, y0 + top); ctx.bezierCurveTo(fw * .35, y0 + top - wv, fw * .65, y0 + top + wv, fw, y0 + top);
      ctx.lineTo(fw, y0 + bot); ctx.bezierCurveTo(fw * .65, y0 + bot + wv, fw * .35, y0 + bot - wv, 0, y0 + bot); ctx.closePath();
      ctx.fillStyle = col; ctx.fill();
    };
    shadowOn(ctx, 'rgba(0,0,0,.25)', h * .06, h * .02); half(0, fh / 2, '#d71920'); half(fh / 2, fh, '#ffffff'); shadowOff(ctx);
    ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, y0 + fh); ctx.bezierCurveTo(fw * .35, y0 + fh - wv, fw * .65, y0 + fh + wv, fw, y0 + fh); ctx.lineTo(fw, y0 + fh / 2); ctx.stroke();
    ctx.restore();
  }
  function gradCap(ctx, cx, cy, w, rot) { // topi toga
    const h = w * .5, col = '#151b30';
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0);
    shadowOn(ctx, 'rgba(0,0,0,.35)', w * .08, w * .03);
    ctx.fillStyle = '#1d2540'; ctx.beginPath(); ctx.moveTo(-w * .3, 0); ctx.lineTo(-w * .27, h * .55); ctx.quadraticCurveTo(0, h * .75, w * .27, h * .55); ctx.lineTo(w * .3, 0); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -h * .42); ctx.lineTo(w * .5, -h * .04); ctx.lineTo(0, h * .34); ctx.lineTo(-w * .5, -h * .04); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); shadowOff(ctx);
    ctx.strokeStyle = 'rgba(233,196,106,.85)'; ctx.lineWidth = Math.max(1, w * .015); ctx.lineJoin = 'round'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.beginPath(); ctx.moveTo(0, -h * .42); ctx.lineTo(w * .5, -h * .04); ctx.lineTo(0, -h * .04); ctx.lineTo(-w * .5, -h * .04); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e9c46a'; ctx.lineWidth = Math.max(1.5, w * .022); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -h * .04); ctx.quadraticCurveTo(w * .24, -h * .02, w * .36, h * .06); ctx.lineTo(w * .36, h * .55); ctx.stroke();
    ctx.fillStyle = '#e9c46a'; ctx.beginPath(); ctx.arc(0, -h * .04, w * .035, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(w * .33, h * .52); ctx.lineTo(w * .39, h * .52); ctx.lineTo(w * .42, h * .84); ctx.lineTo(w * .3, h * .84); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function diploma(ctx, cx, cy, w, rot) { // gulungan ijazah berpita
    const h = w * .22;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0);
    shadowOn(ctx, 'rgba(0,0,0,.35)', w * .06, w * .025);
    ctx.fillStyle = lin(ctx, 0, -h / 2, 0, h / 2, [[0, '#fffaf0'], [.5, '#f3e6c8'], [1, '#d6bf93']]); ctx.fillRect(-w / 2, -h / 2, w, h); shadowOff(ctx);
    ctx.strokeStyle = '#b89a62'; ctx.lineWidth = Math.max(1, h * .05);
    ctx.fillStyle = '#efdfbb'; ctx.beginPath(); ctx.ellipse(-w / 2, 0, h * .22, h / 2, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e6d1a5'; ctx.beginPath(); ctx.ellipse(w / 2, 0, h * .22, h / 2, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(w / 2, 0, h * .08, h * .22, 0, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#b3203a'; ctx.fillRect(-w * .08, -h / 2, w * .09, h);
    bow(ctx, -w * .035, -h * .05, h * .95, '#c62c47', 0);
    ctx.restore();
  }
  function laurel(ctx, cx, cy, R, mirror, color) { // ranting daun salam; (cx,cy) = pusat lengkung
    ctx.save(); ctx.translate(cx, cy); if (mirror) ctx.scale(-1, 1);
    const a0 = Math.PI * .62, a1 = Math.PI * 1.3, n = 7;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = Math.max(1.2, R * .035); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, R, a0, a1); ctx.stroke();
    for (let k = 0; k < n; k++) {
      const a = a0 + (a1 - a0) * (k + .5) / n, px = Math.cos(a) * R, py = Math.sin(a) * R, len = R * (.3 - k * .012);
      [-.55, .55].forEach(off => {
        ctx.save(); ctx.translate(px, py); ctx.rotate(a + Math.PI / 2 + off);
        ctx.beginPath(); ctx.ellipse(len / 2, 0, len / 2, len * .2, 0, 0, TAU); ctx.fill(); ctx.restore();
      });
    }
    ctx.save(); ctx.translate(Math.cos(a1) * R, Math.sin(a1) * R); ctx.rotate(a1 + Math.PI / 2);
    ctx.beginPath(); ctx.ellipse(R * .14, 0, R * .14, R * .055, 0, 0, TAU); ctx.fill(); ctx.restore();
    ctx.restore();
  }
  function barcode(ctx, x, y, w, h, seed, color) {
    const r = PB.rng(seed), u = w / 95; ctx.fillStyle = color;
    ctx.fillRect(x, y, u, h); ctx.fillRect(x + 2 * u, y, u, h);
    let xx = x + 4 * u;
    while (xx < x + w - 5 * u) { const bw = (1 + Math.floor(r() * 3)) * u; if (xx + bw > x + w - 4 * u) break; ctx.fillRect(xx, y, bw, h * .9); xx += bw + u * (1 + Math.floor(r() * 2)); }
    ctx.fillRect(x + w - 3 * u, y, u, h); ctx.fillRect(x + w - u, y, u, h);
  }
  function plane(ctx, x, y, s, rot, color) { // pesawat tampak atas, menghadap kanan
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s / 100, s / 100); ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(48, 0); ctx.quadraticCurveTo(48, -5, 38, -6); ctx.lineTo(-38, -5); ctx.quadraticCurveTo(-46, -4, -48, 0); ctx.quadraticCurveTo(-46, 4, -38, 5); ctx.lineTo(38, 6); ctx.quadraticCurveTo(48, 5, 48, 0); ctx.closePath();
    ctx.moveTo(10, -5); ctx.lineTo(-12, -44); ctx.lineTo(-22, -44); ctx.lineTo(-8, -5); ctx.closePath();
    ctx.moveTo(10, 5); ctx.lineTo(-8, 5); ctx.lineTo(-22, 44); ctx.lineTo(-12, 44); ctx.closePath();
    ctx.moveTo(-34, -4); ctx.lineTo(-44, -18); ctx.lineTo(-49, -18); ctx.lineTo(-44, -3); ctx.closePath();
    ctx.moveTo(-34, 4); ctx.lineTo(-44, 3); ctx.lineTo(-49, 18); ctx.lineTo(-44, 18); ctx.closePath();
    ctx.fill(); ctx.restore();
  }
  function qrDeco(ctx, x, y, size, seed, color, paper) { // pola mirip QR (dekorasi saja)
    const n = 21, m = size / n, r = PB.rng(seed);
    ctx.fillStyle = color;
    const inF = (i, j) => (i < 8 && j < 8) || (i > n - 9 && j < 8) || (i < 8 && j > n - 9);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!inF(i, j) && r() > .5) ctx.fillRect(x + i * m, y + j * m, m + .3, m + .3);
    [[0, 0], [n - 7, 0], [0, n - 7]].forEach(([i, j]) => {
      ctx.fillStyle = color; ctx.fillRect(x + i * m, y + j * m, 7 * m, 7 * m);
      ctx.fillStyle = paper; ctx.fillRect(x + (i + 1) * m, y + (j + 1) * m, 5 * m, 5 * m);
      ctx.fillStyle = color; ctx.fillRect(x + (i + 2) * m, y + (j + 2) * m, 3 * m, 3 * m);
    });
  }
  function stamp(ctx, cx, cy, R, color, top, mid, bot, rot) { // stempel bulat
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0); ctx.globalAlpha = .88;
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.5, R * .07); ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
    ctx.lineWidth = Math.max(1, R * .03); ctx.beginPath(); ctx.arc(0, 0, R * .8, 0, TAU); ctx.stroke();
    ctx.fillStyle = color; ctx.fillRect(-R * .68, -R * .27, R * 1.36, Math.max(1, R * .03)); ctx.fillRect(-R * .68, R * .25, R * 1.36, Math.max(1, R * .03));
    text(ctx, mid, 0, R * .01, { size: R * .4, fam: BEBAS, weight: 400, color, maxW: R * 1.3, ls: .04 });
    text(ctx, top, 0, -R * .5, { size: R * .16, fam: GROT, weight: 700, color, maxW: R * 1.05, ls: .12 });
    text(ctx, bot, 0, R * .5, { size: R * .16, fam: GROT, weight: 700, color, maxW: R * 1.05, ls: .12 });
    [-1, 1].forEach(d => star(ctx, d * R * .9, 0, R * .07, color));
    ctx.restore();
  }
  // Kartu tiket dengan takik setengah lingkaran di sisi kiri & kanan (ny) atau atas & bawah (nx)
  function ticketPathV(ctx, x, y, w, h, rad, nr, ny) {
    ctx.beginPath(); ctx.moveTo(x + rad, y); ctx.lineTo(x + w - rad, y); ctx.arcTo(x + w, y, x + w, y + rad, rad);
    ctx.lineTo(x + w, ny - nr); ctx.arc(x + w, ny, nr, -Math.PI / 2, Math.PI / 2, true);
    ctx.lineTo(x + w, y + h - rad); ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad); ctx.lineTo(x + rad, y + h); ctx.arcTo(x, y + h, x, y + h - rad, rad);
    ctx.lineTo(x, ny + nr); ctx.arc(x, ny, nr, Math.PI / 2, -Math.PI / 2, true);
    ctx.lineTo(x, y + rad); ctx.arcTo(x, y, x + rad, y, rad); ctx.closePath();
  }
  function ticketPathH(ctx, x, y, w, h, rad, nr, nx) {
    ctx.beginPath(); ctx.moveTo(x + rad, y); ctx.lineTo(nx - nr, y); ctx.arc(nx, y, nr, Math.PI, 0, true);
    ctx.lineTo(x + w - rad, y); ctx.arcTo(x + w, y, x + w, y + rad, rad); ctx.lineTo(x + w, y + h - rad); ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
    ctx.lineTo(nx + nr, y + h); ctx.arc(nx, y + h, nr, 0, Math.PI, true);
    ctx.lineTo(x + rad, y + h); ctx.arcTo(x, y + h, x, y + h - rad, rad); ctx.lineTo(x, y + rad); ctx.arcTo(x, y, x + rad, y, rad); ctx.closePath();
  }
  function leader(ctx, left, right, x0, x1, y, size, weight, color) { // "ITEM ........ HARGA"
    setFont(ctx, weight, size, MONO); ctx.fillStyle = color; ctx.textBaseline = 'middle';
    ctx.textAlign = 'left'; ctx.fillText(left, x0, y);
    ctx.textAlign = 'right'; ctx.fillText(right, x1, y);
    const lw = ctx.measureText(left).width, rw = ctx.measureText(right).width, dw = ctx.measureText('.').width;
    const n = Math.max(0, Math.floor((x1 - x0 - lw - rw - size) / dw));
    ctx.textAlign = 'left'; ctx.fillText('.'.repeat(n), x0 + lw + size * .5, y);
  }
  function blob(ctx, x, y, R, seed, fill) { // bentuk organik
    const r = PB.rng(seed), n = 9, P = [];
    for (let k = 0; k < n; k++) { const a = k / n * TAU, d = R * (.78 + r() * .4); P.push([x + Math.cos(a) * d, y + Math.sin(a) * d]); }
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    ctx.beginPath(); const m0 = mid(P[n - 1], P[0]); ctx.moveTo(m0[0], m0[1]);
    for (let k = 0; k < n; k++) { const m = mid(P[k], P[(k + 1) % n]); ctx.quadraticCurveTo(P[k][0], P[k][1], m[0], m[1]); }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }
  function rainbowArch(ctx, cx, by, R, cols, band) { // pelangi boho
    ctx.lineCap = 'butt';
    cols.forEach((c, k) => { const rad = R - k * band - band / 2; if (rad <= 0) return; ctx.strokeStyle = c; ctx.lineWidth = band * .84; ctx.beginPath(); ctx.arc(cx, by, rad, Math.PI, TAU); ctx.stroke(); });
  }
  function bohoSun(ctx, x, y, R, col) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, R * .55, 0, TAU); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5, R * .12); ctx.lineCap = 'round'; ctx.beginPath();
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; ctx.moveTo(x + Math.cos(a) * R * .75, y + Math.sin(a) * R * .75); ctx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); }
    ctx.stroke();
  }
  function sprig(ctx, x, y, len, rot, col) { // ranting daun
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.2, len * .03); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * .5, -len * .08, len, 0); ctx.stroke();
    ctx.fillStyle = col;
    for (let k = 0; k < 4; k++) {
      const t = .25 + k * .2, px = len * t, py = -len * .06 * Math.sin(t * Math.PI), L = len * (.26 - k * .03);
      [-1, 1].forEach(d => { ctx.save(); ctx.translate(px, py); ctx.rotate(d * .85); ctx.beginPath(); ctx.ellipse(L / 2, 0, L / 2, L * .22, 0, 0, TAU); ctx.fill(); ctx.restore(); });
    }
    ctx.beginPath(); ctx.ellipse(len * 1.08, 0, len * .1, len * .045, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function arrowHead(ctx, x, y, ang, s) {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(ang - .32) * s, y - Math.sin(ang - .32) * s); ctx.lineTo(x - Math.cos(ang + .32) * s, y - Math.sin(ang + .32) * s); ctx.closePath(); ctx.fill();
  }
  function dimLine(ctx, x0, y0, x1, y1, label, fs, color) { // garis ukur teknik dengan celah untuk teks
    const L = Math.hypot(x1 - x0, y1 - y0), ang = Math.atan2(y1 - y0, x1 - x0);
    const tw = measure(ctx, label, fs, 500, GROT, .05) + fs * .9;
    ctx.save(); ctx.translate(x0, y0); ctx.rotate(ang);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = Math.max(1, fs * .08);
    const g0 = L / 2 - tw / 2, g1 = L / 2 + tw / 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.max(0, g0), 0); ctx.moveTo(Math.min(L, g1), 0); ctx.lineTo(L, 0); ctx.stroke();
    const ah = fs * .6; arrowHead(ctx, 0, 0, Math.PI, ah); arrowHead(ctx, L, 0, 0, ah);
    text(ctx, label, L / 2, 0, { size: fs, fam: GROT, weight: 500, color, ls: .05 });
    ctx.restore();
  }
  function keycap(ctx, x, y, w, h, c, legend, o) { // c = [atas, sisi, tinta]
    o = o || {};
    const m = Math.min(w, h), d = m * .14, rad = m * .2;
    shadowOn(ctx, 'rgba(70,50,110,.28)', d * 1.6, d * .7); ctx.fillStyle = c[1]; rr(ctx, x, y, w, h, rad); ctx.fill(); shadowOff(ctx);
    const tx = x + d * .5, ty = y + d * .22, tw = w - d, th = h - d * 1.2;
    ctx.fillStyle = c[0]; rr(ctx, tx, ty, tw, th, rad * .8); ctx.fill();
    ctx.fillStyle = lin(ctx, 0, ty, 0, ty + th, [[0, 'rgba(255,255,255,.5)'], [.35, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.05)']]); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = Math.max(1, d * .12); ctx.stroke();
    if (legend) text(ctx, legend, tx + tw / 2, ty + th / 2 + th * .02, { size: th * (o.fs || .52), fam: o.fam || FRED, weight: 700, color: c[2], maxW: tw * .82, ls: o.ls || 0 });
  }
  function glassPanel(ctx, x, y, w, h, rad, a) { // panel kaca buram
    softShadow(ctx, () => rr(ctx, x, y, w, h, rad), 'rgba(25,5,70,.32)', 40, 14);
    ctx.fillStyle = `rgba(255,255,255,${a || .14})`; rr(ctx, x, y, w, h, rad); ctx.fill();
    ctx.save(); rr(ctx, x, y, w, h, rad); ctx.clip();
    ctx.fillStyle = lin(ctx, x, y, x + w * .7, y + h, [[0, 'rgba(255,255,255,.26)'], [.45, 'rgba(255,255,255,.05)'], [1, 'rgba(255,255,255,0)']]); ctx.fillRect(x, y, w, h);
    ctx.restore();
    ctx.strokeStyle = lin(ctx, x, y, x + w, y + h, [[0, 'rgba(255,255,255,.95)'], [.5, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,.75)']]);
    ctx.lineWidth = 2; rr(ctx, x, y, w, h, rad); ctx.stroke();
  }
  function orb(ctx, x, y, R) { // gelembung kaca
    ctx.fillStyle = radG(ctx, x - R * .3, y - R * .35, R * .05, R * 1.05, [[0, 'rgba(255,255,255,.9)'], [.35, 'rgba(255,255,255,.28)'], [1, 'rgba(255,255,255,.08)']]);
    ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(1, R * .05); ctx.stroke();
  }

  /* ================= TEMPLATE ================= */
  const BD_BAL = [['#ff9db5', '#e84d77'], ['#ffe08a', '#f0a92b'], ['#9be8d0', '#33b38c'], ['#c9b6ff', '#7d5cf0'], ['#a8dcff', '#3d9be0']];
  const RM = { gold: '#e6c27a', gold2: '#f6dfa4', cream: '#f7eedb', mute: '#b9a77c' };
  const MR = { red: '#d71920', red2: '#b3121a', ink: '#2b1a1a' };
  const MG_LINES = [
    { tag: 'EKSKLUSIF', a: 'Senyum Paling Jujur', b: 'Rahasia tampil pede di depan kamera' },
    { tag: 'TREN ' + yearNow(), a: 'Gaya Kekinian', b: '10 pose andalan yang wajib dicoba' },
    { tag: 'SPESIAL', a: 'Momen Bareng Bestie', b: 'Cerita seru di balik setiap jepretan' },
    { tag: 'HOT!', a: 'Si Paling Fotogenik', b: 'Bukti kamera tidak pernah bohong' }];
  const RC = { ink: '#262321', grey: '#6f6a64', paper: '#fffef9' };
  const ET_BLOCK = ['#a3b18a', '#c8694a', '#d9a441', '#d9a07b'];
  const KC = [['#ffd6e0', '#f0a6bb', '#8a3b55'], ['#cdf3e3', '#8fd3b8', '#2f6b55'], ['#ded6ff', '#ab9cf0', '#4b3f8a'], ['#fff0b5', '#ecd06e', '#7a6420'], ['#cfe7ff', '#93c2ef', '#2c5a85']];

  const MORE = [
    /* ---------- 1. ULANG TAHUN ---------- */
    { id: 'ulang-tahun', name: 'Ulang Tahun', cat: 'spesial', radius: 22, shapeBorder: '#ffffff',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = lin(ctx, 0, 0, W, H, [[0, '#fff3e6'], [.5, '#ffe6ee'], [1, '#eee6ff']]); ctx.fillRect(0, 0, W, H);
        glow(ctx, W * .1, H * .05, W * .55, '255,205,130', .35); glow(ctx, W * .95, H * .92, W * .6, '200,170,255', .35);
        const r = PB.rng(401), cols = ['#ff6f91', '#ffc75f', '#5fd3b3', '#a78bfa', '#6cc4ff'];
        for (let k = 0; k < 170; k++) {
          ctx.save(); ctx.translate(r() * W, r() * H); ctx.rotate(r() * Math.PI); ctx.globalAlpha = .35 + r() * .4; ctx.fillStyle = cols[k % 5];
          const t = r();
          if (t < .45) ctx.fillRect(-9, -3.5, 18, 7);
          else if (t < .85) { ctx.beginPath(); ctx.arc(0, 0, 5, 0, TAU); ctx.fill(); }
          else { ctx.strokeStyle = cols[k % 5]; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.quadraticCurveTo(-9, -10, 0, 0); ctx.quadraticCurveTo(9, 10, 18, 0); ctx.stroke(); }
          ctx.restore();
        }
      },
      under(ctx, s) { const o = clamp(bmin(s) * .024, 6, 18); card(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 22 + o, '#ffffff', 'rgba(200,90,130,.28)', 30, 10); },
      stickers(ctx, s, i) {
        const b = bmin(s);
        if (i % 2 === 0) {
          partyHat(ctx, s.x + b * .08, s.y + b * .05, b * .18, -.4, '#ff6f91', '#ffe08a');
          sparkle(ctx, s.x + s.w - b * .05, s.y + s.h - b * .06, b * .06, '#ffc75f', '#ffffff');
          sparkle(ctx, s.x + s.w - b * .14, s.y + s.h - b * .02, b * .03, '#6cc4ff', '#ffffff');
        } else {
          cake(ctx, s.x + s.w - b * .1, s.y + s.h - b * .015, b * .17);
          sparkle(ctx, s.x + b * .05, s.y + b * .06, b * .06, '#a78bfa', '#ffffff');
          sparkle(ctx, s.x + b * .14, s.y + b * .02, b * .03, '#ff6f91', '#ffffff');
        }
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2, bw = Math.min(r.h * .34, r.w * .075);
        brand(ctx, T, cx, hx(r, .24), r.w * .4, r.h * .3, { fam: FRED, weight: 700, color: '#5b3a6b' });
        text(ctx, 'Happy Birthday', cx, hx(r, .7), { size: r.h * .5, fam: GV, weight: 400, color: lin(ctx, cx - r.w * .25, 0, cx + r.w * .25, 0, [[0, '#ff5f8a'], [.5, '#e64a9a'], [1, '#9b5cf0']]), maxW: r.w * .6, shadow: 'rgba(255,255,255,.9)' });
        [-1, 1].forEach(sd => {
          const x = cx + sd * r.w * .4;
          balloon(ctx, x - sd * bw * .5, hx(r, .34), bw, BD_BAL[sd < 0 ? 0 : 3]);
          balloon(ctx, x + sd * bw * .45, hx(r, .46), bw * .86, BD_BAL[sd < 0 ? 1 : 4]);
        });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), cs = Math.min(r.h * .42, r.w * .13);
        cake(ctx, r.x + r.w * .1, hx(r, .5) + cs * .45, cs);
        gift(ctx, r.x + r.w * .9, hx(r, .5) + cs * .45, cs * .8, '#a78bfa', '#ffd166');
        text(ctx, T.footer, cx, hx(r, .24), { size: 40 * k, fam: FRED, weight: 700, color: '#5b3a6b', maxW: r.w * .66 });
        if (T.hashtag) pill(ctx, T.hashtag, cx, hx(r, .54), { size: 26 * k, bg: '#ff6f91', color: '#ffffff', fam: FRED, weight: 700, maxW: r.w * .62 });
        text(ctx, T.date, cx, hx(r, .82), { size: 22 * k, fam: FRED, weight: 600, color: '#8c6f9c', ls: .06, maxW: r.w * .62 });
      } },

    /* ---------- 2. VALENTINE ---------- */
    { id: 'valentine', name: 'Valentine', cat: 'spesial', season: [201, 215], radius: 24, shapeBorder: '#ffffff',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#ffe5ea'], [.55, '#ffd0da'], [1, '#ffb9c9']]); ctx.fillRect(0, 0, W, H);
        glow(ctx, W / 2, H * .3, W * .8, '255,255,255', .5);
        const r = PB.rng(411);
        for (let k = 0; k < 10; k++) heartSticker(ctx, r() * W, r() * H, 140 + r() * 220, `rgba(255,77,109,${(.05 + r() * .06).toFixed(3)})`, null, (r() - .5) * .6);
        let row = 0;
        for (let y = 30; y < H; y += 84, row++) for (let x = (row % 2) * 56 + 28; x < W; x += 112) heartSticker(ctx, x, y, 15, 'rgba(255,255,255,.6)', null, (r() - .5) * .5);
      },
      under(ctx, s) {
        const o = clamp(bmin(s) * .024, 6, 18);
        card(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 24 + o, '#ffffff', 'rgba(179,18,58,.25)', 30, 10);
        ctx.strokeStyle = 'rgba(229,23,63,.35)'; ctx.lineWidth = 2; ctx.setLineDash([3, 7]); ctx.lineCap = 'round';
        rr(ctx, s.x - o * .5, s.y - o * .5, s.w + o, s.h + o, 24 + o * .5); ctx.stroke(); ctx.setLineDash([]);
      },
      stickers(ctx, s, i) {
        const b = bmin(s), C = [['#ffc2d1', '#c2185b'], ['#ffe9a8', '#d9480f'], ['#d6f5e3', '#2b8a3e'], ['#e3dcff', '#6741d9']][i % 4];
        candyHeart(ctx, s.x + b * .1, s.y + s.h - b * .08, b * .21, C[0], C[1], ['BE MINE', 'LOVE YOU', 'XOXO', 'SWEET HEART'][i % 4], -.18);
        if (i % 2 === 0) {
          heartSticker(ctx, s.x + s.w - b * .05, s.y + b * .05, b * .14, '#e5173f', '#ffffff', .25);
          heartSticker(ctx, s.x + s.w - b * .17, s.y - b * .01, b * .07, '#ff8fab', '#ffffff', -.2);
        } else envelope(ctx, s.x + s.w - b * .07, s.y + b * .05, b * .2, .2);
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .24), r.w * .4, r.h * .3, { fam: PLAY, weight: 800, color: '#b3123a' });
        const sz = text(ctx, 'Be Mine', cx, hx(r, .7), { size: r.h * .56, fam: GV, weight: 400, color: lin(ctx, cx - r.w * .2, 0, cx + r.w * .2, 0, [[0, '#e5173f'], [1, '#b3123a']]), maxW: r.w * .6, shadow: 'rgba(255,255,255,.9)' });
        const tw = measure(ctx, 'Be Mine', sz, 400, GV);
        [-1, 1].forEach(sd => {
          const x = cx + sd * (tw / 2 + sz * .45);
          heartSticker(ctx, x, hx(r, .66), sz * .38, '#e5173f', '#ffffff', sd * .25);
          heartSticker(ctx, x + sd * sz * .32, hx(r, .5), sz * .2, '#ff8fab', '#ffffff', -sd * .2);
        });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), es = Math.min(r.h * .38, r.w * .13);
        envelope(ctx, r.x + r.w * .1, hx(r, .46), es, -.18);
        envelope(ctx, r.x + r.w * .9, hx(r, .46), es, .18, '#ff8fab');
        text(ctx, 'Happy Valentine’s Day', cx, hx(r, .2), { size: 40 * k, fam: PLAY, weight: '600 italic', color: '#b3123a', maxW: r.w * .66 });
        text(ctx, T.footer, cx, hx(r, .44), { size: 26 * k, fam: POP, weight: 600, color: '#8c2240', maxW: r.w * .64 });
        if (T.hashtag) pill(ctx, T.hashtag, cx, hx(r, .67), { size: 24 * k, bg: '#e5173f', color: '#ffffff', maxW: r.w * .6 });
        text(ctx, T.date, cx, hx(r, .88), { size: 20 * k, fam: POP, weight: 600, color: '#b8546f', ls: .08, maxW: r.w * .62 });
      } },

    /* ---------- 3. RAMADAN KAREEM ---------- */
    { id: 'ramadan', name: 'Ramadan Kareem', cat: 'spesial', season: [205, 310], radius: 8, shapeBorder: '#e6c27a',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#051a2c'], [.5, '#0b3447'], [1, '#061d2e']]); ctx.fillRect(0, 0, W, H);
        glow(ctx, W / 2, H * .45, Math.max(W, H) * .6, '40,140,150', .22);
        const g = 120;
        ctx.lineWidth = 1.5;
        for (let y = 0, row = 0; y <= H + g; y += g, row++) for (let x = 0; x <= W + g; x += g) {
          star8(ctx, x, y, g * .34, null, 'rgba(230,194,122,.09)', 1.5);
          star8(ctx, x, y, g * .2, null, 'rgba(230,194,122,.06)', 1.2);
          ctx.strokeStyle = 'rgba(230,194,122,.06)'; ctx.beginPath(); ctx.moveTo(x + g * .34, y); ctx.lineTo(x + g * .66, y); ctx.moveTo(x, y + g * .34); ctx.lineTo(x, y + g * .66); ctx.stroke();
          const mx = x + g / 2, my = y + g / 2;
          ctx.beginPath(); ctx.moveTo(mx, my - g * .12); ctx.lineTo(mx + g * .12, my); ctx.lineTo(mx, my + g * .12); ctx.lineTo(mx - g * .12, my); ctx.closePath(); ctx.stroke();
        }
        const r = PB.rng(421);
        for (let k = 0; k < 120; k++) { ctx.fillStyle = `rgba(255,240,200,${(.2 + r() * .6).toFixed(2)})`; ctx.beginPath(); ctx.arc(r() * W, r() * H, .8 + r() * 2, 0, TAU); ctx.fill(); }
      },
      panel(ctx, p) {
        const H = TK.H, gg = goldGrad(ctx, p.x, 0, p.x + p.w, H), a = 12, b = 19;
        edgeScatter(p, 10, 422 + p.x, (x, y, t) => sparkle(ctx, x, y, 6 + t * 10, 'rgba(246,223,164,.7)'));
        ctx.strokeStyle = gg; ctx.lineWidth = 2.5; ctx.strokeRect(p.x + a, a, p.w - a * 2, H - a * 2);
        ctx.lineWidth = 1; ctx.strokeRect(p.x + b, b, p.w - b * 2, H - b * 2);
        [[p.x + a, a], [p.x + p.w - a, a], [p.x + a, H - a], [p.x + p.w - a, H - a]].forEach(([x, y]) => star8(ctx, x, y, 11, '#e6c27a', '#061d2e', 2));
      },
      under(ctx, s) {
        const o = clamp(bmin(s) * .026, 7, 18), gg = goldGrad(ctx, s.x - o, s.y - o, s.x + s.w + o, s.y + s.h + o);
        card(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 8 + o, '#0a2536', 'rgba(0,0,0,.55)', 30, 10);
        ctx.strokeStyle = gg; ctx.lineWidth = 2.5; rr(ctx, s.x - o * .55, s.y - o * .55, s.w + o * 1.1, s.h + o * 1.1, 8 + o * .55); ctx.stroke();
        [[s.x - o * .55, s.y - o * .55], [s.x + s.w + o * .55, s.y - o * .55], [s.x - o * .55, s.y + s.h + o * .55], [s.x + s.w + o * .55, s.y + s.h + o * .55]]
          .forEach(([x, y]) => star8(ctx, x, y, o * .75, '#e6c27a'));
      },
      stickers(ctx, s, i) {
        const b = bmin(s);
        if (i % 2 === 0) {
          ctx.save(); shadowOn(ctx, 'rgba(255,210,120,.55)', b * .05); crescent(ctx, s.x + s.w - b * .08, s.y + b * .08, b * .07, '#f6dfa4', -.5); ctx.restore();
          star(ctx, s.x + s.w - b * .15, s.y + b * .12, b * .025, '#f6dfa4');
        } else {
          fanous(ctx, s.x + b * .07, s.y - b * .02, b * .26);
          sparkle(ctx, s.x + s.w - b * .05, s.y + s.h - b * .05, b * .04, '#f6dfa4');
        }
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2, y0 = Math.max(0, r.y - 24), lh = r.y + r.h * .95 - y0;
        brand(ctx, T, cx, hx(r, .22), r.w * .4, r.h * .28, { fam: PLAY, weight: 800, color: RM.gold2 });
        text(ctx, 'Ramadan Kareem', cx, hx(r, .68), { size: r.h * .5, fam: GV, weight: 400, color: goldGrad(ctx, cx - r.w * .25, 0, cx + r.w * .25, 0), maxW: r.w * .6, shadow: 'rgba(0,0,0,.5)' });
        fanous(ctx, r.x + r.w * .09, y0, lh); fanous(ctx, r.x + r.w * .91, y0, lh * .82);
        if (r.w >= 900) { fanous(ctx, r.x + r.w * .17, y0, lh * .7); fanous(ctx, r.x + r.w * .83, y0, lh * .92); }
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, 'Selamat Menunaikan Ibadah Puasa', cx, hx(r, .2), { size: 36 * k, fam: PLAY, weight: '600 italic', color: RM.gold2, maxW: r.w * .86 });
        ornament(ctx, cx, hx(r, .42), Math.min(r.w * .24, 180 * k), RM.gold, 10 * k);
        text(ctx, T.footer, cx, hx(r, .61), { size: 26 * k, fam: POP, weight: 600, color: RM.cream, maxW: r.w * .84 });
        text(ctx, join([T.date, T.hashtag], '  ✦  '), cx, hx(r, .84), { size: 20 * k, fam: POP, weight: 600, color: RM.mute, ls: .08, maxW: r.w * .86 });
      } },

    /* ---------- 4. IDUL FITRI ---------- */
    { id: 'lebaran', name: 'Idul Fitri', cat: 'spesial', season: [305, 325], radius: 10, shapeBorder: '#fff9ea',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = lin(ctx, 0, 0, W, H, [[0, '#0f6b45'], [.5, '#0a4f33'], [1, '#063a25']]); ctx.fillRect(0, 0, W, H);
        glow(ctx, W / 2, H * .4, Math.max(W, H) * .6, '255,220,140', .14);
        ctx.strokeStyle = 'rgba(240,210,130,.075)'; ctx.lineWidth = 2; ctx.beginPath();
        for (let c = -H; c < W + H; c += 76) { ctx.moveTo(c, 0); ctx.lineTo(c + H, H); ctx.moveTo(c, 0); ctx.lineTo(c - H, H); }
        ctx.stroke();
        mosque(ctx, W * .5, H, W * .7, 'rgba(3,40,24,.55)');
        mosque(ctx, W * .12, H, W * .3, 'rgba(3,40,24,.4)'); mosque(ctx, W * .88, H, W * .32, 'rgba(3,40,24,.4)');
        const r = PB.rng(431);
        for (let k = 0; k < 90; k++) { ctx.fillStyle = `rgba(255,236,180,${(.2 + r() * .55).toFixed(2)})`; ctx.beginPath(); ctx.arc(r() * W, r() * H * .9, .8 + r() * 2, 0, TAU); ctx.fill(); }
      },
      panel(ctx, p) {
        const H = TK.H, gg = goldGrad(ctx, p.x, 0, p.x + p.w, H), a = 12;
        edgeScatter(p, 10, 432 + p.x, (x, y, t) => star(ctx, x, y, 6 + t * 10, 'rgba(246,223,164,.7)'));
        ctx.strokeStyle = gg; ctx.lineWidth = 2; ctx.strokeRect(p.x + a, a, p.w - a * 2, H - a * 2);
        ctx.fillStyle = '#e6c27a';
        [[p.x + a, a], [p.x + p.w - a, a], [p.x + a, H - a], [p.x + p.w - a, H - a]].forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x + 10, y); ctx.lineTo(x, y + 10); ctx.lineTo(x - 10, y); ctx.closePath(); ctx.fill(); });
      },
      under(ctx, s) {
        const o = clamp(bmin(s) * .026, 7, 18);
        card(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 10 + o, '#fff9ea', 'rgba(0,25,10,.5)', 30, 10);
        ctx.strokeStyle = goldGrad(ctx, s.x, s.y, s.x + s.w, s.y + s.h); ctx.lineWidth = 2; rr(ctx, s.x - o * .5, s.y - o * .5, s.w + o, s.h + o, 10 + o * .5); ctx.stroke();
      },
      stickers(ctx, s, i) {
        const b = bmin(s), ks = b * .13, right = i % 2 === 0, x = right ? s.x + s.w - b * .08 : s.x + b * .08;
        ctx.strokeStyle = 'rgba(230,194,122,.9)'; ctx.lineWidth = Math.max(1, b * .004);
        ctx.beginPath(); ctx.moveTo(x, s.y - b * .03); ctx.lineTo(x, s.y + b * .02); ctx.stroke();
        ketupat(ctx, x, s.y + b * .025 + ks * 1.02, ks, 0);
        sparkle(ctx, right ? s.x + b * .05 : s.x + s.w - b * .05, s.y + s.h - b * .05, b * .045, '#f6dfa4');
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2, ks = Math.min(r.h * .38, r.w * .075);
        brand(ctx, T, cx, hx(r, .17), r.w * .4, r.h * .24, { fam: PLAY, weight: 800, color: RM.gold2 });
        text(ctx, 'SELAMAT HARI RAYA', cx, hx(r, .45), { size: r.h * .12, fam: POP, weight: 600, color: '#f3e3b0', ls: .4, maxW: r.w * .6 });
        text(ctx, 'Idul Fitri', cx, hx(r, .76), { size: r.h * .46, fam: GV, weight: 400, color: goldGrad(ctx, cx - r.w * .2, 0, cx + r.w * .2, 0), maxW: r.w * .6, shadow: 'rgba(0,0,0,.45)' });
        const pairs = r.w >= 900 ? [[.08, .42], [.16, .3]] : [[.09, .38]];
        pairs.forEach(([u, v], n) => [-1, 1].forEach(sd => {
          const x = cx + sd * r.w * (.5 - u), y = hx(r, v + (sd > 0 ? .06 : 0));
          ctx.strokeStyle = 'rgba(230,194,122,.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, Math.max(0, r.y - 20)); ctx.lineTo(x, y - ks * 1.02); ctx.stroke();
          ketupat(ctx, x, y, ks * (n ? .82 : 1), sd * .08);
        }));
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, 'Mohon Maaf Lahir & Batin', cx, hx(r, .2), { size: 40 * k, fam: PLAY, weight: '600 italic', color: goldGrad(ctx, cx - r.w * .3, 0, cx + r.w * .3, 0), maxW: r.w * .86, shadow: 'rgba(0,0,0,.4)' });
        diamondRule(ctx, cx, hx(r, .42), Math.min(r.w * .24, 180 * k), RM.gold, 7 * k);
        text(ctx, T.footer, cx, hx(r, .61), { size: 26 * k, fam: POP, weight: 600, color: '#fff6dc', maxW: r.w * .84 });
        text(ctx, join([T.date, T.hashtag], '  ◆  '), cx, hx(r, .84), { size: 20 * k, fam: POP, weight: 600, color: '#cfe3c8', ls: .08, maxW: r.w * .86 });
      } },

    /* ---------- 5. HUT RI 17 AGUSTUS ---------- */
    { id: 'merdeka', name: 'HUT RI 17 Agustus', cat: 'spesial', season: [801, 831], radius: 10, shapeBorder: '#ffffff',
      bg(ctx) {
        const W = TK.W, H = TK.H, gap = 26;
        ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#ffffff'], [1, '#f7efe9']]); ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(215,25,32,.16)';
        const D = Math.hypot(W, H) * .55;
        for (let y = gap / 2; y < H; y += gap) for (let x = gap / 2; x < W; x += gap) {
          const t = Math.max(0, 1 - Math.min(Math.hypot(x, y), Math.hypot(W - x, H - y)) / D), rad = t * t * 7;
          if (rad > .6) { ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill(); }
        }
        glow(ctx, W / 2, H / 2, Math.max(W, H) * .5, '255,255,255', .7);
      },
      panel(ctx, p) { ctx.strokeStyle = MR.red; ctx.lineWidth = 4; ctx.strokeRect(p.x + 8, 8, p.w - 16, TK.H - 16); },
      under(ctx, s) {
        const o = clamp(bmin(s) * .024, 7, 18), rad = 10 + o, x = s.x - o, y = s.y - o, w = s.w + 2 * o, h = s.h + 2 * o;
        card(ctx, x, y, w, h, rad, '#ffffff', 'rgba(120,10,15,.25)', 28, 10);
        ctx.save(); ctx.beginPath(); ctx.rect(x - 2, y - 2, w + 4, h / 2 + 2); ctx.clip(); ctx.fillStyle = MR.red; rr(ctx, x, y, w, h, rad); ctx.fill(); ctx.restore();
        ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.lineWidth = 1.5; rr(ctx, x, y, w, h, rad); ctx.stroke();
      },
      stickers(ctx, s, i) {
        const b = bmin(s);
        if (i % 2 === 0) flagPole(ctx, s.x + s.w - b * .19, s.y + b * .17, b * .2, .1);
        else pill(ctx, 'MERDEKA!', s.x + b * .15, s.y + s.h - b * .03, { size: b * .05, bg: MR.red, color: '#ffffff', fam: BEBAS, weight: 400, square: true, border: '#ffffff', rot: -.08, maxW: b * .5 });
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2, ph = clamp(r.h * .22, 18, 44), top = r.y + ph * .9, hh = r.y + r.h - top, n = yearNow() - 1945;
        bunting(ctx, r.x + r.w * .03, r.x + r.w * .97, r.y + 2, ph, [MR.red, '#ffffff']);
        brand(ctx, T, cx, top + hh * .28, r.w * .4, hh * .3, { fam: BEBAS, weight: 400, color: MR.ink });
        text(ctx, 'HUT RI KE-' + n, cx, top + hh * .74, { size: hh * .48, fam: BEBAS, weight: 400, color: MR.red, ls: .08, maxW: r.w * .8 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, 'Dirgahayu Republik Indonesia', cx, hx(r, .2), { size: 40 * k, fam: PLAY, weight: '600 italic', color: MR.red2, maxW: r.w * .86 });
        text(ctx, T.footer, cx, hx(r, .43), { size: 26 * k, fam: POP, weight: 600, color: '#3b2a2a', maxW: r.w * .84 });
        if (T.hashtag) pill(ctx, T.hashtag, cx, hx(r, .65), { size: 24 * k, bg: MR.red, color: '#ffffff', maxW: r.w * .7 });
        text(ctx, join([T.date, 'Merdeka!'], '  ·  ').toUpperCase(), cx, hx(r, .87), { size: 19 * k, fam: POP, weight: 600, color: '#8b6b6b', ls: .16, maxW: r.w * .86 });
      } },

    /* ---------- 6. WISUDA ---------- */
    { id: 'wisuda', name: 'Wisuda', cat: 'spesial', radius: 0, shapeBorder: '#d9b45a',
      bg(ctx) {
        const W = TK.W, H = TK.H, cx = W / 2, cy = -H * .1;
        ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#0a1531'], [.5, '#12244f'], [1, '#0b1838']]); ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,225,160,.035)';
        for (let k = 0; k < 18; k++) { const a0 = Math.PI * .12 + k * Math.PI * .76 / 18; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, H * 1.4, a0, a0 + Math.PI * .76 / 36); ctx.closePath(); ctx.fill(); }
        glow(ctx, W / 2, H * .35, Math.max(W, H) * .55, '217,180,90', .16);
        const r = PB.rng(441), golds = ['#f7e08a', '#d9b45a', '#fff4c8'];
        for (let k = 0; k < 140; k++) {
          ctx.globalAlpha = .12 + r() * .25; ctx.fillStyle = golds[k % 3];
          ctx.save(); ctx.translate(r() * W, r() * H); ctx.rotate(r() * Math.PI);
          if (k % 3) ctx.fillRect(-2.5, -7, 5, 14); else { ctx.beginPath(); ctx.arc(0, 0, 3, 0, TAU); ctx.fill(); }
          ctx.restore();
        }
        ctx.globalAlpha = .14;
        for (let k = 0; k < 7; k++) gradCap(ctx, r() * W, r() * H, 70 + r() * 60, (r() - .5) * 1.2);
        ctx.globalAlpha = 1;
      },
      panel(ctx, p) {
        const H = TK.H, gg = goldGrad(ctx, p.x, 0, p.x + p.w, H);
        edgeScatter(p, 26, 442 + p.x, (x, y, t) => {
          ctx.save(); ctx.translate(x, y); ctx.rotate(t * 6); ctx.globalAlpha = .45 + t * .4; ctx.fillStyle = ['#f7e08a', '#d9b45a', '#fff4c8'][Math.floor(t * 3)];
          ctx.fillRect(-3, -8, 6, 16); ctx.restore();
        });
        ctx.strokeStyle = gg; ctx.lineWidth = 3; ctx.strokeRect(p.x + 12, 12, p.w - 24, H - 24);
        ctx.lineWidth = 1; ctx.strokeRect(p.x + 19, 19, p.w - 38, H - 38);
      },
      under(ctx, s) {
        const o = clamp(bmin(s) * .02, 6, 12), gg = goldGrad(ctx, s.x - o, s.y - o, s.x + s.w + o, s.y + s.h + o);
        shadowOn(ctx, 'rgba(0,0,0,.6)', 30, 10); ctx.fillStyle = gg; ctx.fillRect(s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o); shadowOff(ctx);
        ctx.fillStyle = '#0d1a3a'; ctx.fillRect(s.x - o * .55, s.y - o * .55, s.w + o * 1.1, s.h + o * 1.1);
        ctx.fillStyle = gg; ctx.fillRect(s.x - o * .25, s.y - o * .25, s.w + o * .5, s.h + o * .5);
      },
      stickers(ctx, s, i) {
        const b = bmin(s);
        if (i % 2 === 0) {
          gradCap(ctx, s.x + b * .06, s.y + b * .01, b * .26, -.32);
          star(ctx, s.x + s.w - b * .04, s.y + s.h - b * .04, b * .05, '#f7e08a');
        } else {
          diploma(ctx, s.x + s.w - b * .14, s.y + s.h - b * .04, b * .3, -.45);
          star(ctx, s.x + b * .04, s.y + b * .05, b * .05, '#f7e08a'); star(ctx, s.x + b * .12, s.y + b * .02, b * .025, '#fff4c8');
        }
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2, cs = Math.min(r.h * .55, r.w * .12);
        brand(ctx, T, cx, hx(r, .22), r.w * .4, r.h * .28, { fam: PLAY, weight: 800, color: goldGrad(ctx, cx - r.w * .2, 0, cx + r.w * .2, 0) });
        text(ctx, 'Congratulations, Graduate!', cx, hx(r, .7), { size: r.h * .46, fam: GV, weight: 400, color: goldGrad(ctx, cx - r.w * .3, 0, cx + r.w * .3, 0), maxW: r.w * .7, shadow: 'rgba(0,0,0,.5)' });
        gradCap(ctx, r.x + r.w * .08, hx(r, .42), cs, -.25);
        gradCap(ctx, r.x + r.w * .92, hx(r, .36), cs * .85, .3);
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), str = 'CLASS OF ' + yearNow();
        const sz = text(ctx, str, cx, hx(r, .24), { size: 54 * k, fam: BEBAS, weight: 400, color: goldGrad(ctx, cx - r.w * .2, 0, cx + r.w * .2, 0), ls: .14, maxW: r.w * .6 });
        const tw = measure(ctx, str, sz, 400, BEBAS, .14), R = sz * .75;
        laurel(ctx, cx - tw / 2 - sz * .12, hx(r, .25), R, false, '#d9b45a');
        laurel(ctx, cx + tw / 2 + sz * .12, hx(r, .25), R, true, '#d9b45a');
        text(ctx, T.footer, cx, hx(r, .55), { size: 30 * k, fam: PLAY, weight: '600 italic', color: '#f3e3b0', maxW: r.w * .84 });
        text(ctx, join([T.date, T.hashtag], '  ◆  ').toUpperCase(), cx, hx(r, .82), { size: 19 * k, fam: POP, weight: 600, color: '#c9a85a', ls: .2, maxW: r.w * .86 });
      } },

    /* ---------- 7. COVER MAJALAH ---------- */
    { id: 'magazine', name: 'Cover Majalah', cat: 'tren', radius: 0, shapeBorder: '#ffffff',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = lin(ctx, 0, 0, W, H, [[0, '#f6f2ec'], [1, '#ece5dc']]); ctx.fillRect(0, 0, W, H);
        const r = PB.rng(451);
        for (let k = 0; k < 1600; k++) { ctx.fillStyle = r() > .5 ? 'rgba(60,40,20,.05)' : 'rgba(255,255,255,.3)'; ctx.fillRect(r() * W, r() * H, 2, 2); }
      },
      under(ctx, s) { shadowOn(ctx, 'rgba(30,20,10,.32)', 26, 10); ctx.fillStyle = '#111'; ctx.fillRect(s.x, s.y, s.w, s.h); shadowOff(ctx); },
      over(ctx, s, i) {
        if (i % 2) return; // judul sampul selang-seling agar tidak ramai
        const b = bmin(s), fs = clamp(b * .062, 14, 56), L = MG_LINES[(i / 2) % 4], x = s.x + b * .05, bot = s.y + s.h - b * .045;
        ctx.fillStyle = lin(ctx, 0, bot - fs * 3.6, 0, s.y + s.h, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.55)']]); ctx.fillRect(s.x, bot - fs * 3.6, s.w, s.y + s.h - bot + fs * 3.6);
        const ts = fs * .5, tw = measure(ctx, L.tag, ts, 400, BEBAS, .12) + ts * .9, ty = bot - fs * 2.3;
        ctx.fillStyle = '#e63946'; ctx.fillRect(x, ty - ts * .62, tw, ts * 1.24);
        text(ctx, L.tag, x + ts * .45, ty + ts * .04, { size: ts, fam: BEBAS, weight: 400, color: '#ffffff', align: 'left', ls: .12 });
        text(ctx, L.a, x, bot - fs * 1.15, { size: fs, fam: PLAY, weight: 800, color: '#ffffff', align: 'left', maxW: s.w * .66, shadow: 'rgba(0,0,0,.5)' });
        text(ctx, L.b, x, bot - fs * .2, { size: fs * .42, fam: POP, weight: 600, color: 'rgba(255,255,255,.92)', align: 'left', maxW: s.w * .66, shadow: 'rgba(0,0,0,.5)' });
      },
      stickers(ctx, s, i) {
        const b = bmin(s), R = b * .1, x = s.x + s.w - R * .9, y = s.y + R * 1.1, red = i % 2 === 0;
        ctx.save(); ctx.translate(x, y); ctx.rotate(.18);
        shadowOn(ctx, 'rgba(0,0,0,.3)', R * .3, R * .08); ctx.fillStyle = red ? '#e63946' : '#ffd60a'; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill(); shadowOff(ctx);
        const ink = red ? '#ffffff' : '#111111';
        text(ctx, red ? '100%' : 'EDISI', 0, -R * .2, { size: R * .62, fam: BEBAS, weight: 400, color: ink, maxW: R * 1.6 });
        text(ctx, red ? 'BAHAGIA' : 'SPESIAL', 0, R * .38, { size: R * .3, fam: POP, weight: 800, color: ink, ls: .06, maxW: R * 1.6 });
        ctx.restore();
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2, mast = (T.title || 'ELS MAG').toUpperCase();
        const ed = new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }).toUpperCase();
        text(ctx, 'EDISI ' + ed + '   ·   ' + (T.brand || 'ELS').toUpperCase() + ' ISSUE   ·   Rp 0,-', cx, r.y + r.h * .08, { size: r.h * .095, fam: GROT, weight: 700, color: '#6d6762', ls: .3, maxW: r.w * .9 });
        text(ctx, mast, cx, hx(r, .6), { size: r.h * .86, fam: PLAY, weight: 800, color: '#111111', maxW: r.w * .92 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), y = hx(r, .78), bh = r.h * .24, bw = Math.min(r.w * .2, bh * 2.6);
        text(ctx, T.footer, cx, hx(r, .2), { size: 44 * k, fam: PLAY, weight: '600 italic', color: '#111111', maxW: r.w * .9 });
        if (T.hashtag) text(ctx, T.hashtag.toUpperCase(), cx, hx(r, .45), { size: 34 * k, fam: BEBAS, weight: 400, color: '#e63946', ls: .1, maxW: r.w * .8 });
        const bx = r.x + r.w * .06;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(bx - 6, y - bh / 2 - 6, bw + 12, bh + 12);
        barcode(ctx, bx, y - bh / 2, bw, bh * .78, 452, '#111111');
        text(ctx, '9 771234 ' + ymd().replace(/\./g, '').slice(2), bx + bw / 2, y + bh * .4, { size: bh * .17, fam: MONO, weight: 700, color: '#111', maxW: bw });
        text(ctx, T.date.toUpperCase(), cx, y, { size: 18 * k, fam: GROT, weight: 700, color: '#6d6762', ls: .2, maxW: r.w * .34 });
        brand(ctx, T, r.x + r.w * .82, y, r.w * .26, bh * .7, { fam: PLAY, weight: 800, color: '#111111' });
      } },

    /* ---------- 8. TIKET PERJALANAN ---------- */
    { id: 'boarding-pass', name: 'Tiket Perjalanan', cat: 'tren', radius: 14, shapeBorder: '#ffffff',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = lin(ctx, 0, 0, W, H, [[0, '#d7ebff'], [.55, '#eef6ff'], [1, '#fde7d4']]); ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(29,53,87,.08)';
        for (let y = 14; y < H; y += 28) for (let x = 14 + (y / 28 % 2) * 14; x < W; x += 28) { ctx.beginPath(); ctx.arc(x, y, 2.4, 0, TAU); ctx.fill(); }
        const r = PB.rng(461);
        for (let k = 0; k < 7; k++) glow(ctx, r() * W, r() * H, 160 + r() * 200, '255,255,255', .7);
        ctx.strokeStyle = 'rgba(47,111,237,.35)'; ctx.lineWidth = 3; ctx.setLineDash([12, 12]); ctx.lineCap = 'round';
        [[.05, .3, .6, .05, .95, .25], [.95, .62, .45, .85, .05, .7]].forEach(([a, b, c, d, e, f]) => { ctx.beginPath(); ctx.moveTo(a * W, b * H); ctx.quadraticCurveTo(c * W, d * H, e * W, f * H); ctx.stroke(); });
        ctx.setLineDash([]);
        plane(ctx, W * .95, H * .25, 60, -.35, 'rgba(47,111,237,.55)'); plane(ctx, W * .05, H * .7, 60, 3.0, 'rgba(47,111,237,.55)');
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .026, 7, 20), nr = o * .7;
        softShadow(ctx, () => ticketPathV(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 14 + o, nr, s.y + s.h * .5), 'rgba(29,53,87,.28)', 26, 10);
        ctx.fillStyle = '#ffffff'; ticketPathV(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 14 + o, nr, s.y + s.h * .5); ctx.fill();
      },
      over(ctx, s, i) {
        const b = bmin(s), fs = clamp(b * .032, 11, 26), str = 'GATE A' + (i + 1) + '  ·  SEAT 0' + (i + 1) + 'K';
        const tw = measure(ctx, str, fs, 700, GROT, .12) + fs * 1.4;
        ctx.fillStyle = 'rgba(255,255,255,.88)'; rr(ctx, s.x + b * .035, s.y + b * .035, tw, fs * 1.9, fs * .95); ctx.fill();
        text(ctx, str, s.x + b * .035 + tw / 2, s.y + b * .035 + fs * .97, { size: fs, fam: GROT, weight: 700, color: '#1d3557', ls: .12 });
      },
      stickers(ctx, s, i) {
        const b = bmin(s);
        if (i % 2 === 0) stamp(ctx, s.x + s.w - b * .1, s.y + s.h - b * .1, b * .11, '#d62839', 'ELS.ID', 'APPROVED', shortDate(), -.22);
        else {
          ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(2, b * .007); ctx.setLineDash([b * .02, b * .016]); ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(s.x + s.w - b * .4, s.y + b * .2); ctx.quadraticCurveTo(s.x + s.w - b * .22, s.y + b * .2, s.x + s.w - b * .12, s.y + b * .09); ctx.stroke(); ctx.setLineDash([]);
          ctx.save(); shadowOn(ctx, 'rgba(0,0,0,.35)', b * .02, b * .008); plane(ctx, s.x + s.w - b * .08, s.y + b * .06, b * .13, -.75, '#ffffff'); ctx.restore();
        }
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .3), r.w * .4, r.h * .36, { fam: GROT, weight: 700, color: '#1d3557' });
        const sz = text(ctx, 'BOARDING PASS', cx, hx(r, .8), { size: r.h * .2, fam: GROT, weight: 700, color: '#2f6fed', ls: .4, maxW: r.w * .6 });
        const tw = measure(ctx, 'BOARDING PASS', sz, 700, GROT, .4);
        plane(ctx, cx - tw / 2 - sz * 1.1, hx(r, .8), sz * 1.4, 0, '#2f6fed');
        plane(ctx, cx + tw / 2 + sz * .9, hx(r, .8), sz * 1.4, 0, '#2f6fed');
      },
      footer(ctx, r, T) {
        const ch = Math.min(r.h * .86, r.w * .3), cw = r.w * .9, x0 = r.x + (r.w - cw) / 2, y0 = r.y + (r.h - ch) / 2;
        const nx = x0 + cw * .76, nr = ch * .09, navy = '#1d3557', grey = '#8a94a6', u = ch;
        softShadow(ctx, () => ticketPathH(ctx, x0, y0, cw, ch, ch * .1, nr, nx), 'rgba(29,53,87,.28)', 26, 10);
        ctx.fillStyle = '#ffffff'; ticketPathH(ctx, x0, y0, cw, ch, ch * .1, nr, nx); ctx.fill();
        ctx.fillStyle = '#2f6fed'; ctx.save(); ticketPathH(ctx, x0, y0, cw, ch, ch * .1, nr, nx); ctx.clip(); ctx.fillRect(x0, y0, cw, ch * .06); ctx.restore();
        ctx.strokeStyle = 'rgba(29,53,87,.35)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.moveTo(nx, y0 + nr * 1.3); ctx.lineTo(nx, y0 + ch - nr * 1.3); ctx.stroke(); ctx.setLineDash([]);
        const L = x0 + cw * .05, R = nx - cw * .04, lw = R - L;
        text(ctx, 'DARI', L, y0 + u * .16, { size: u * .07, fam: GROT, weight: 700, color: grey, align: 'left', ls: .2 });
        text(ctx, 'KE', R, y0 + u * .16, { size: u * .07, fam: GROT, weight: 700, color: grey, align: 'right', ls: .2 });
        const cs = Math.min(u * .26, lw * .16);
        text(ctx, 'ELS', L, y0 + u * .33, { size: cs, fam: BEBAS, weight: 400, color: navy, align: 'left', ls: .04 });
        text(ctx, 'MOMEN', R, y0 + u * .33, { size: cs, fam: BEBAS, weight: 400, color: navy, align: 'right', ls: .04 });
        const mx = (L + R) / 2 - lw * .04;
        ctx.strokeStyle = 'rgba(47,111,237,.5)'; ctx.lineWidth = 2; ctx.setLineDash([5, 6]);
        ctx.beginPath(); ctx.moveTo(L + lw * .28, y0 + u * .33); ctx.lineTo(R - lw * .38, y0 + u * .33); ctx.stroke(); ctx.setLineDash([]);
        plane(ctx, mx, y0 + u * .33, cs * .8, 0, '#2f6fed');
        const pax = (T.title || 'Tamu Spesial').toUpperCase(), paxS = pax.length > 14 ? pax.slice(0, 13).trim() + '…' : pax;
        const F = [['PENUMPANG', paxS, .34], ['TANGGAL', shortDate(), .3], ['GATE', 'A1', .16], ['KURSI', '4R', .2]];
        let fx = L;
        F.forEach(([lab, val, wf]) => {
          const fw = lw * wf;
          text(ctx, lab, fx, y0 + u * .56, { size: u * .062, fam: GROT, weight: 700, color: grey, align: 'left', ls: .15, maxW: fw * .92 });
          text(ctx, val, fx, y0 + u * .67, { size: u * .09, fam: GROT, weight: 700, color: navy, align: 'left', maxW: fw * .92 });
          fx += fw;
        });
        text(ctx, T.footer, L, y0 + u * .86, { size: u * .085, fam: POP, weight: 600, color: '#2f6fed', align: 'left', maxW: lw });
        const sx0 = nx + cw * .02, sw = x0 + cw - sx0 - cw * .02, q = Math.min(u * .5, sw * .7);
        qrDeco(ctx, sx0 + (sw - q) / 2, y0 + u * .16, q, 463, navy, '#ffffff');
        text(ctx, T.hashtag || 'BOARDING', sx0 + sw / 2, y0 + u * .8, { size: u * .075, fam: GROT, weight: 700, color: navy, maxW: sw * .92 });
      } },

    /* ---------- 9. STRUK BELANJA ---------- */
    { id: 'receipt', name: 'Struk Belanja', cat: 'tren', radius: 2, shapeBorder: '#f5f2ea',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = lin(ctx, 0, 0, W, H, [[0, '#ffb36b'], [.55, '#ff8a3c'], [1, '#ff7a18']]); ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,255,255,.14)'; const g = 40;
        for (let y = 0; y < H; y += g) for (let x = (y / g % 2) * g / 2; x < W; x += g) { ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill(); }
      },
      panel(ctx, p) {
        const H = TK.H, ins = p.w >= 1000 ? 46 : 20, x = p.x + ins, w = p.w - ins * 2, z = p.w >= 1000 ? 14 : 10, y0 = 8, y1 = H - 8;
        const n = Math.round(w / (z * 2)), st = w / n;
        const path = () => {
          ctx.beginPath(); ctx.moveTo(x, y0 + z);
          for (let k = 0; k < n; k++) { ctx.lineTo(x + k * st + st / 2, y0); ctx.lineTo(x + (k + 1) * st, y0 + z); }
          ctx.lineTo(x + w, y1 - z);
          for (let k = n - 1; k >= 0; k--) { ctx.lineTo(x + k * st + st / 2, y1); ctx.lineTo(x + k * st, y1 - z); }
          ctx.closePath();
        };
        shadowOn(ctx, 'rgba(110,40,0,.35)', 26, 10); ctx.fillStyle = RC.paper; path(); ctx.fill(); shadowOff(ctx);
        ctx.save(); path(); ctx.clip();
        ctx.fillStyle = lin(ctx, x, 0, x + w, 0, [[0, 'rgba(0,0,0,.05)'], [.08, 'rgba(0,0,0,0)'], [.92, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.05)']]); ctx.fillRect(x, 0, w, H);
        ctx.fillStyle = 'rgba(0,0,0,.018)'; for (let y = y0; y < y1; y += 7) ctx.fillRect(x, y, w, 2);
        ctx.restore();
      },
      under(ctx, s) {
        const o = clamp(bmin(s) * .016, 5, 10);
        ctx.strokeStyle = 'rgba(38,35,33,.55)'; ctx.lineWidth = 2; ctx.setLineDash([7, 5]); ctx.strokeRect(s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o); ctx.setLineDash([]);
      },
      over(ctx, s, i) {
        const fs = clamp(bmin(s) * .034, 11, 26), str = 'ITEM #00' + (i + 1), tw = measure(ctx, str, fs, 700, MONO) + fs;
        ctx.fillStyle = RC.ink; ctx.fillRect(s.x, s.y, tw, fs * 1.7);
        text(ctx, str, s.x + fs * .5, s.y + fs * .87, { size: fs, fam: MONO, weight: 700, color: '#ffffff', align: 'left' });
      },
      stickers(ctx, s, i) {
        if (i !== 0) return;
        const b = bmin(s), x = s.x + s.w - b * .17, y = s.y + s.h - b * .1, fs = b * .07;
        ctx.save(); ctx.translate(x, y); ctx.rotate(-.2); ctx.globalAlpha = .9;
        const w = measure(ctx, 'LUNAS ✓', fs, 400, BEBAS, .12) + fs * 1.2, h = fs * 1.5;
        ctx.strokeStyle = '#d62839'; ctx.lineWidth = Math.max(2, fs * .12); rr(ctx, -w / 2, -h / 2, w, h, fs * .25); ctx.stroke();
        ctx.lineWidth = Math.max(1, fs * .04); rr(ctx, -w / 2 + fs * .18, -h / 2 + fs * .18, w - fs * .36, h - fs * .36, fs * .15); ctx.stroke();
        text(ctx, 'LUNAS ✓', 0, fs * .04, { size: fs, fam: BEBAS, weight: 400, color: '#d62839', ls: .12 });
        ctx.restore();
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .32), r.w * .4, r.h * .38, { fam: MONO, weight: 700, color: RC.ink });
        text(ctx, '*** ' + (T.title || 'Photobooth').toUpperCase() + ' ***', cx, hx(r, .74), { size: r.h * .16, fam: MONO, weight: 700, color: RC.ink, ls: .08, maxW: r.w * .74 });
        if (r.h >= 150) text(ctx, 'TGL ' + ymd() + '  JAM ' + hhmm() + '  KASIR: ELS', cx, hx(r, .92), { size: r.h * .085, fam: MONO, weight: 700, color: RC.grey, maxW: r.w * .74 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, ink = RC.ink, wide = r.w >= 900;
        const items = [['1x SENYUM', 'GRATIS'], ['1x KENANGAN', 'GRATIS'], ['1x TAWA LEPAS', 'GRATIS']];
        ctx.strokeStyle = 'rgba(38,35,33,.6)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
        const dash = y => { ctx.beginPath(); ctx.moveTo(r.x + r.w * .08, y); ctx.lineTo(r.x + r.w * .92, y); ctx.stroke(); };
        if (wide) {
          const u = Math.min(r.h / 5.4, r.h >= 400 ? 64 : 50), oy = r.y + (r.h - u * 5.2) / 2, fs = u * .5, x0 = r.x + r.w * .1, x1 = r.x + r.w * .54, rc = r.x + r.w * .77, rw = r.w * .3;
          dash(r.y + 4); ctx.setLineDash([]);
          items.forEach(([a, b], k) => leader(ctx, a, b, x0, x1, oy + u * (.7 + k * .85), fs, 700, ink));
          ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(x0, oy + u * 3.15); ctx.lineTo(x1, oy + u * 3.15); ctx.stroke(); ctx.setLineDash([]);
          leader(ctx, 'TOTAL', 'BAHAGIA', x0, x1, oy + u * 3.75, fs * 1.3, 700, ink);
          leader(ctx, 'TUNAI', 'CINTA', x0, x1, oy + u * 4.55, fs * .85, 700, RC.grey);
          text(ctx, (T.footer || '').toUpperCase(), rc, oy + u * .7, { size: fs * 1.05, fam: MONO, weight: 700, color: ink, maxW: rw });
          barcode(ctx, rc - rw * .42, oy + u * 1.4, rw * .84, u * 1.6, 471, ink);
          text(ctx, ymd().replace(/\./g, '') + hhmm().replace(':', '') + '0001', rc, oy + u * 3.3, { size: fs * .7, fam: MONO, weight: 700, color: RC.grey, ls: .2, maxW: rw });
          text(ctx, join([T.hashtag, T.date], '  ·  '), rc, oy + u * 4.2, { size: fs * .85, fam: MONO, weight: 700, color: ink, maxW: rw });
        } else {
          const u = Math.min(r.h / 6.6, 44), oy = r.y + (r.h - u * 6.4) / 2, fs = u * .5, x0 = r.x + r.w * .1, x1 = r.x + r.w * .9;
          dash(r.y + 4); ctx.setLineDash([]);
          items.slice(0, 2).forEach(([a, b], k) => leader(ctx, a, b, x0, x1, oy + u * (.75 + k * .8), fs, 700, ink));
          ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(x0, oy + u * 2.15); ctx.lineTo(x1, oy + u * 2.15); ctx.stroke(); ctx.setLineDash([]);
          leader(ctx, 'TOTAL', 'BAHAGIA', x0, x1, oy + u * 2.7, fs * 1.25, 700, ink);
          barcode(ctx, cx - r.w * .3, oy + u * 3.25, r.w * .6, u * 1.1, 471, ink);
          text(ctx, (T.footer || '').toUpperCase(), cx, oy + u * 4.95, { size: fs * .95, fam: MONO, weight: 700, color: ink, maxW: r.w * .84 });
          text(ctx, join([T.hashtag, ymd()], '  ·  '), cx, oy + u * 5.75, { size: fs * .85, fam: MONO, weight: 700, color: RC.grey, maxW: r.w * .84 });
        }
      } },

    /* ---------- 10. KACA ESTETIK ---------- */
    { id: 'glass', name: 'Kaca Estetik', cat: 'tren', radius: 22, shapeBorder: 'rgba(255,255,255,.85)',
      bg(ctx) {
        const W = TK.W, H = TK.H, M = Math.max(W, H);
        ctx.fillStyle = lin(ctx, 0, 0, W, H, [[0, '#2b1a5e'], [.5, '#3b1d6e'], [1, '#18286a']]); ctx.fillRect(0, 0, W, H);
        [[.12, .1, .5, '255,110,199'], [.92, .28, .5, '0,212,255'], [.1, .6, .48, '255,184,107'], [.88, .86, .55, '123,97,255'], [.5, .45, .36, '255,90,150'], [.45, .98, .4, '0,230,200']]
          .forEach(([x, y, R, c]) => { ctx.fillStyle = radG(ctx, x * W, y * H, 0, R * M, [[0, `rgba(${c},.9)`], [.45, `rgba(${c},.38)`], [1, `rgba(${c},0)`]]); ctx.fillRect(0, 0, W, H); });
        const r = PB.rng(481);
        for (let k = 0; k < 2200; k++) { ctx.fillStyle = r() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)'; ctx.fillRect(r() * W, r() * H, 2, 2); }
      },
      under(ctx, s) { const o = clamp(bmin(s) * .03, 8, 26); glassPanel(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 22 + o, .16); },
      over(ctx, s) { ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; rr(ctx, s.x + 1, s.y + 1, s.w - 2, s.h - 2, 21); ctx.stroke(); },
      stickers(ctx, s, i) {
        const b = bmin(s);
        if (i % 2 === 0) { orb(ctx, s.x + s.w - b * .02, s.y + b * .02, b * .06); orb(ctx, s.x + s.w - b * .1, s.y - b * .025, b * .028); }
        else { orb(ctx, s.x + b * .02, s.y + s.h - b * .02, b * .065); orb(ctx, s.x + b * .11, s.y + s.h + b * .02, b * .03); }
        sparkle(ctx, i % 2 ? s.x + s.w - b * .03 : s.x + b * .03, i % 2 ? s.y + b * .04 : s.y + s.h - b * .04, b * .04, '#ffffff');
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2, ph = r.h * .84, pw = Math.min(r.w * .84, ph * 6.5), y0 = r.y + (r.h - ph) / 2;
        glassPanel(ctx, cx - pw / 2, y0, pw, ph, ph * .32, .16);
        brand(ctx, T, cx, y0 + ph * .4, pw * .6, ph * .46, { weight: 800, color: '#ffffff', ls: .15 });
        text(ctx, (T.title || '').toUpperCase(), cx, y0 + ph * .8, { size: ph * .16, fam: POP, weight: 600, color: 'rgba(255,255,255,.92)', ls: .45, maxW: pw * .82 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), ph = Math.min(r.h * .86, Math.max(r.w * .24 + 40, 230)), pw = r.w * .86, y0 = r.y + (r.h - ph) / 2;
        glassPanel(ctx, cx - pw / 2, y0, pw, ph, Math.min(40, ph * .2), .16);
        text(ctx, T.footer, cx, y0 + ph * .27, { size: 40 * k, fam: POP, weight: 700, color: '#ffffff', maxW: pw * .86, shadow: 'rgba(40,0,80,.35)' });
        if (T.hashtag) pill(ctx, T.hashtag, cx, y0 + ph * .56, { size: 26 * k, bg: 'rgba(255,255,255,.88)', color: '#5b2bb5', maxW: pw * .7 });
        text(ctx, T.date, cx, y0 + ph * .82, { size: 21 * k, fam: POP, weight: 600, color: 'rgba(255,255,255,.85)', ls: .12, maxW: pw * .8 });
      } },

    /* ---------- 11. MARMER EMAS ---------- */
    { id: 'marble-gold', name: 'Marmer Emas', cat: 'elegan', radius: 0, shapeBorder: '#fffdf9',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = lin(ctx, 0, 0, W, H, [[0, '#f8f6f3'], [.5, '#efebe6'], [1, '#f6f3ee']]); ctx.fillRect(0, 0, W, H);
        const r = PB.rng(491);
        for (let k = 0; k < 16; k++) { const x = r() * W, y = r() * H; ctx.fillStyle = radG(ctx, x, y, 0, 180 + r() * 260, [[0, 'rgba(150,140,130,.07)'], [1, 'rgba(150,140,130,0)']]); ctx.fillRect(0, 0, W, H); }
        // urat marmer: kurva panjang yang mengalir diagonal, tebal-tipis bervariasi + halo lembut
        const vein = (x, y, ang, steps, gold, w0) => {
          const pts = [[x, y]]; let drift = (r() - .5) * .03;
          for (let k = 0; k < steps; k++) {
            drift = clamp(drift + (r() - .5) * .016, -.045, .045); ang += drift + (r() - .5) * .1;
            x += Math.cos(ang) * 22; y += Math.sin(ang) * 22; pts.push([x, y]);
          }
          ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          ctx.strokeStyle = gold ? 'rgba(214,170,80,.16)' : 'rgba(120,112,105,.06)'; ctx.lineWidth = w0 * 6;
          ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke();
          ctx.strokeStyle = gold ? 'rgba(190,145,55,.78)' : 'rgba(95,88,82,.34)';
          const ph = r() * 6;
          for (let k = 1; k < pts.length; k++) {
            ctx.lineWidth = w0 * (.25 + .75 * Math.abs(Math.sin(k * .09 + ph)));
            ctx.beginPath(); ctx.moveTo(pts[k - 1][0], pts[k - 1][1]); ctx.lineTo(pts[k][0], pts[k][1]); ctx.stroke();
          }
          return pts;
        };
        for (let v = 0; v < 11; v++) {
          const gold = v % 4 === 1, fromLeft = r() < .5;
          const pts = vein(fromLeft ? -30 : r() * W, fromLeft ? r() * H : -30, .45 + r() * .5, 90 + Math.floor(r() * 30), gold, gold ? 2.2 : 1.6 + r() * 1.6);
          const p = pts[10 + Math.floor(r() * (pts.length - 20))];
          vein(p[0], p[1], .45 + (r() > .5 ? .7 : -.7), 14 + Math.floor(r() * 18), gold, gold ? 1.4 : 1.1);
        }
      },
      panel(ctx, p) {
        const H = TK.H, gg = goldGrad(ctx, p.x, 0, p.x + p.w, H), a = 14, b = 21;
        ctx.strokeStyle = gg; ctx.lineWidth = 3; ctx.strokeRect(p.x + a, a, p.w - a * 2, H - a * 2);
        ctx.lineWidth = 1; ctx.strokeRect(p.x + b, b, p.w - b * 2, H - b * 2);
        ctx.fillStyle = '#c9a24d';
        [[p.x + a, a], [p.x + p.w - a, a], [p.x + a, H - a], [p.x + p.w - a, H - a]].forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x + 8, y); ctx.lineTo(x, y + 8); ctx.lineTo(x - 8, y); ctx.closePath(); ctx.fill(); });
      },
      under(ctx, s) {
        const o = clamp(bmin(s) * .028, 8, 26), gg = goldGrad(ctx, s.x - o, s.y - o, s.x + s.w + o, s.y + s.h + o);
        shadowOn(ctx, 'rgba(70,55,35,.28)', 30, 10); ctx.fillStyle = '#fffdf9'; ctx.fillRect(s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o); shadowOff(ctx);
        ctx.strokeStyle = gg; ctx.lineWidth = 2.5; ctx.strokeRect(s.x - o * .5, s.y - o * .5, s.w + o, s.h + o);
        ctx.lineWidth = 1; ctx.strokeRect(s.x - 2, s.y - 2, s.w + 4, s.h + 4);
      },
      stickers(ctx, s, i) {
        const b = bmin(s), o = clamp(b * .028, 8, 26);
        ctx.fillStyle = '#c9a24d';
        [[s.x + s.w / 2, s.y - o * .5], [s.x + s.w / 2, s.y + s.h + o * .5]].forEach(([x, y]) => { const d = o * .45; ctx.beginPath(); ctx.moveTo(x, y - d); ctx.lineTo(x + d * 1.6, y); ctx.lineTo(x, y + d); ctx.lineTo(x - d * 1.6, y); ctx.closePath(); ctx.fill(); });
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .36), r.w * .5, r.h * .42, { fam: PLAY, weight: 800, color: '#2b2723', ls: .15 });
        const g = lin(ctx, cx - r.w * .25, 0, cx + r.w * .25, 0, [[0, '#8a6a2a'], [.5, '#c9a24d'], [1, '#8a6a2a']]);
        const sz = text(ctx, T.title, cx, hx(r, .82), { size: r.h * .26, fam: PLAY, weight: '600 italic', color: g, maxW: r.w * .6 });
        if (T.title) {
          const tw = measure(ctx, T.title, sz, '600 italic', PLAY);
          ctx.strokeStyle = 'rgba(176,138,60,.7)'; ctx.lineWidth = 1.5;
          [-1, 1].forEach(sd => { const a = cx + sd * (tw / 2 + sz * .4), e = cx + sd * Math.min(r.w * .4, tw / 2 + sz * .4 + r.w * .12); ctx.beginPath(); ctx.moveTo(a, hx(r, .83)); ctx.lineTo(e, hx(r, .83)); ctx.stroke(); });
        }
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, T.footer, cx, hx(r, .27), { size: 46 * k, fam: PLAY, weight: '600 italic', color: '#2b2723', maxW: r.w * .8 });
        diamondRule(ctx, cx, hx(r, .5), Math.min(r.w * .22, 150 * k), '#c9a24d', 6 * k);
        text(ctx, join([T.date, T.hashtag], '  ·  ').toUpperCase(), cx, hx(r, .73), { size: 19 * k, fam: POP, weight: 600, color: '#8a8178', ls: .25, maxW: r.w * .8 });
      } },

    /* ---------- 12. EARTH TONE ---------- */
    { id: 'earth-tone', name: 'Earth Tone', cat: 'elegan', radius: 18, shapeBorder: '#fbf6ef',
      bg(ctx) {
        const W = TK.W, H = TK.H, m = Math.min(W, H);
        ctx.fillStyle = '#efe4d5'; ctx.fillRect(0, 0, W, H);
        blob(ctx, W * .02, H * .3, m * .34, 5, 'rgba(200,105,74,.26)');
        blob(ctx, W, H * .6, m * .38, 7, 'rgba(156,175,136,.36)');
        blob(ctx, W * .14, H * .97, m * .3, 9, 'rgba(217,164,65,.24)');
        blob(ctx, W * .9, H * .04, m * .26, 11, 'rgba(217,160,123,.32)');
        const r = PB.rng(501);
        for (let k = 0; k < 40; k++) { ctx.fillStyle = ['rgba(200,105,74,.35)', 'rgba(111,125,92,.35)', 'rgba(217,164,65,.4)'][k % 3]; ctx.beginPath(); ctx.arc(r() * W, r() * H, 3 + r() * 5, 0, TAU); ctx.fill(); }
        for (let k = 0; k < 2000; k++) { ctx.fillStyle = r() > .5 ? 'rgba(110,70,40,.05)' : 'rgba(255,255,255,.14)'; ctx.fillRect(r() * W, r() * H, 2, 2); }
      },
      panel(ctx, p) { // pelangi boho mengintip dari sudut panel
        const H = TK.H, R = Math.min(p.w * .15, 150);
        ctx.beginPath(); ctx.rect(p.x, 0, p.w, H); ctx.clip();
        ctx.globalAlpha = .6;
        rainbowArch(ctx, p.x + p.w + R * .15, H + 2, R, ['#c8694a', '#d9a07b', '#d9a441', '#9caf88'], R * .2);
        rainbowArch(ctx, p.x - R * .1, H * .56, R * .75, ['#9caf88', '#d9a441', '#c8694a'], R * .17);
        ctx.globalAlpha = 1;
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .02, 6, 20), d = o * .75, rad = 18 + o;
        ctx.fillStyle = ET_BLOCK[s.shot % 4]; rr(ctx, s.x - o + d, s.y - o + d, s.w + 2 * o, s.h + 2 * o, rad); ctx.fill();
        card(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, rad, '#fbf6ef', 'rgba(90,60,40,.16)', 16, 5);
      },
      stickers(ctx, s, i) {
        const b = bmin(s);
        if (i % 2 === 0) { bohoSun(ctx, s.x + s.w - b * .03, s.y + b * .03, b * .08, '#d9a441'); sprig(ctx, s.x - b * .03, s.y + s.h - b * .05, b * .2, -.5, '#6f7d5c'); }
        else { rainbowArch(ctx, s.x + b * .1, s.y + s.h + b * .01, b * .1, ['#c8694a', '#d9a07b', '#9caf88'], b * .025); sprig(ctx, s.x + s.w + b * .03, s.y + b * .06, b * .2, Math.PI + .5, '#6f7d5c'); }
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .3), r.w * .44, r.h * .38, { fam: POP, weight: 700, color: '#5a3e2b', ls: .2 });
        text(ctx, T.title, cx, hx(r, .8), { size: r.h * .32, fam: DSC, weight: 700, color: '#c0603f', maxW: r.w * .6 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), y = hx(r, .5);
        text(ctx, T.footer, cx, hx(r, .25), { size: 48 * k, fam: DSC, weight: 700, color: '#5a3e2b', maxW: r.w * .84 });
        ctx.strokeStyle = 'rgba(138,111,90,.55)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(cx - 110 * k, y); ctx.lineTo(cx - 30 * k, y); ctx.moveTo(cx + 30 * k, y); ctx.lineTo(cx + 110 * k, y); ctx.stroke();
        rainbowArch(ctx, cx, y + 8 * k, 18 * k, ['#c8694a', '#d9a441', '#9caf88'], 5 * k);
        text(ctx, join([T.date, T.hashtag], '  ·  ').toUpperCase(), cx, hx(r, .75), { size: 19 * k, fam: POP, weight: 600, color: '#8a6f5a', ls: .22, maxW: r.w * .86 });
      } },

    /* ---------- 13. BLUEPRINT ---------- */
    { id: 'blueprint', name: 'Blueprint', cat: 'tech', radius: 0, shapeBorder: '#eaf4ff',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = lin(ctx, 0, 0, W, H, [[0, '#0f5294'], [.5, '#0c477f'], [1, '#093b6c']]); ctx.fillRect(0, 0, W, H);
        ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.beginPath();
        for (let x = 0; x <= W; x += 24) { ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, H); }
        for (let y = 0; y <= H; y += 24) { ctx.moveTo(0, y + .5); ctx.lineTo(W, y + .5); }
        ctx.stroke();
        ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.beginPath();
        for (let x = 0; x <= W; x += 120) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
        for (let y = 0; y <= H; y += 120) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
        ctx.stroke();
        const r = PB.rng(511);
        ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1.5;
        for (let k = 0; k < 9; k++) {
          const x = r() * W, y = r() * H, R = 40 + r() * 140;
          ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke();
          ctx.setLineDash([14, 6, 3, 6]); ctx.beginPath(); ctx.moveTo(x - R * 1.25, y); ctx.lineTo(x + R * 1.25, y); ctx.moveTo(x, y - R * 1.25); ctx.lineTo(x, y + R * 1.25); ctx.stroke(); ctx.setLineDash([]);
        }
        setFont(ctx, 500, 15, GROT); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        for (let k = 0; k < 16; k++) ctx.fillText(['Ø ', 'R', '⌀ ', '∠ '][k % 4] + (5 + Math.floor(r() * 90)) + (k % 4 === 3 ? '°' : ''), r() * W, r() * H);
      },
      panel(ctx, p) {
        const H = TK.H;
        ctx.strokeStyle = 'rgba(235,245,255,.75)'; ctx.lineWidth = 2; ctx.strokeRect(p.x + 8, 8, p.w - 16, H - 16);
        ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(235,245,255,.45)'; ctx.strokeRect(p.x + 13, 13, p.w - 26, H - 26);
        ctx.beginPath();
        for (let x = p.x + 60; x < p.x + p.w - 20; x += 120) { ctx.moveTo(x, 8); ctx.lineTo(x, 13); ctx.moveTo(x, H - 8); ctx.lineTo(x, H - 13); }
        for (let y = 60; y < H - 20; y += 120) { ctx.moveTo(p.x + 8, y); ctx.lineTo(p.x + 13, y); ctx.moveTo(p.x + p.w - 8, y); ctx.lineTo(p.x + p.w - 13, y); }
        ctx.stroke();
      },
      under(ctx, s) {
        const o = clamp(bmin(s) * .012, 4, 9), c = 'rgba(235,245,255,.92)';
        shadowOn(ctx, 'rgba(0,20,50,.45)', 24, 8); ctx.fillStyle = '#0b3a68'; ctx.fillRect(s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o); shadowOff(ctx);
        ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o);
        ctx.lineWidth = 1.5; ctx.beginPath();
        const my = s.y + s.h / 2, t = o + 7;
        ctx.moveTo(s.x - t, my); ctx.lineTo(s.x + 6, my); ctx.moveTo(s.x + s.w - 6, my); ctx.lineTo(s.x + s.w + t, my);
        ctx.stroke();
      },
      over(ctx, s, i) {
        const fs = clamp(bmin(s) * .03, 10, 22), str = 'FIG. 0' + (i + 1), tw = measure(ctx, str, fs, 700, GROT, .15) + fs * 1.1, h = fs * 1.8;
        ctx.fillStyle = 'rgba(10,60,110,.85)'; ctx.fillRect(s.x, s.y + s.h - h, tw, h);
        ctx.strokeStyle = 'rgba(235,245,255,.9)'; ctx.lineWidth = 1.5; ctx.strokeRect(s.x, s.y + s.h - h, tw, h);
        text(ctx, str, s.x + fs * .55, s.y + s.h - h / 2, { size: fs, fam: GROT, weight: 700, color: '#eaf4ff', align: 'left', ls: .15 });
      },
      stickers(ctx, s, i, L) {
        const b = bmin(s), col = 'rgba(235,245,255,.92)', fs = clamp(b * .03, 10, 22);
        const unit = px => (L && L.story) ? px + ' px' : (px * 25.4 / 300).toFixed(1) + ' mm';
        const panels = (L && L.panels) || [], p = panels.find(q => s.x >= q.x && s.x < q.x + q.w) || { x: 0, w: TK.W, footer: { y: TK.H } };
        const leftSide = s.x + s.w / 2 <= p.x + p.w / 2, space = leftSide ? s.x - p.x : p.x + p.w - (s.x + s.w);
        const off = Math.min(space * .5, fs * 1.7), xd = leftSide ? s.x - off : s.x + s.w + off;
        ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath();
        [s.y, s.y + s.h].forEach(y => { ctx.moveTo(leftSide ? s.x - 4 : s.x + s.w + 4, y); ctx.lineTo(xd + (leftSide ? -4 : 4), y); });
        ctx.stroke();
        dimLine(ctx, xd, s.y + s.h, xd, s.y, unit(s.h), fs, col);
        const below = panels.reduce((a, q) => a.concat(q.slots), []).filter(q => q !== s && q.y >= s.y + s.h && q.x < s.x + s.w && q.x + q.w > s.x).map(q => q.y);
        const gap = (below.length ? Math.min.apply(null, below) : p.footer.y) - (s.y + s.h);
        if (gap >= 14) {
          const yd = s.y + s.h + gap * .5, f2 = Math.min(fs, gap * .48);
          dimLine(ctx, s.x, yd, s.x + s.w, yd, unit(s.w), f2, col);
        }
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2, d = new Date(), no = 'ELS-' + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
        brand(ctx, T, cx, hx(r, .34), r.w * .44, r.h * .4, { fam: GROT, weight: 700, color: '#eaf4ff', ls: .12 });
        text(ctx, join([(T.title || '').toUpperCase(), 'DWG NO. ' + no], '   ·   '), cx, hx(r, .82), { size: r.h * .15, fam: GROT, weight: 500, color: '#bcdcff', ls: .25, maxW: r.w * .84 });
        if (r.w >= 900) [-1, 1].forEach(sd => {
          const x = cx + sd * r.w * .38, y = hx(r, .45), R = r.h * .22;
          ctx.strokeStyle = 'rgba(235,245,255,.7)'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, R * .45, 0, TAU); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x - R * 1.4, y); ctx.lineTo(x + R * 1.4, y); ctx.moveTo(x, y - R * 1.4); ctx.lineTo(x, y + R * 1.4); ctx.stroke();
        });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), col = 'rgba(235,245,255,.85)';
        text(ctx, T.footer, cx, hx(r, .2), { size: 36 * k, fam: GROT, weight: 700, color: '#ffffff', maxW: r.w * .86 });
        const tw = r.w * .8, th = Math.min(r.h * .28, 80), x0 = cx - tw / 2, y0 = hx(r, .52) - th / 2;
        const cells = [['TANGGAL', T.date, .46], ['SKALA', '1 : 1', .2], ['DIGAMBAR', (T.brand || 'ELS').toUpperCase(), .34]];
        ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.strokeRect(x0, y0, tw, th);
        let x = x0;
        cells.forEach(([lab, val, wf], n) => {
          const w = tw * wf, pad = th * .18;
          if (n) { ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + th); ctx.stroke(); }
          text(ctx, lab, x + pad, y0 + th * .28, { size: th * .2, fam: GROT, weight: 700, color: 'rgba(188,220,255,.85)', align: 'left', ls: .15, maxW: w - pad * 2 });
          text(ctx, val, x + pad, y0 + th * .67, { size: th * .32, fam: GROT, weight: 700, color: '#ffffff', align: 'left', maxW: w - pad * 2 });
          x += w;
        });
        text(ctx, T.hashtag, cx, hx(r, .84), { size: 24 * k, fam: GROT, weight: 700, color: '#bcdcff', ls: .1, maxW: r.w * .8 });
      } },

    /* ---------- 14. KEYBOARD KEYCAP ---------- */
    { id: 'keycap', name: 'Keyboard Keycap', cat: 'tech', radius: 14, shapeBorder: '#ffffff',
      bg(ctx) {
        const W = TK.W, H = TK.H, u = 66, g = 12;
        ctx.fillStyle = lin(ctx, 0, 0, W, H, [[0, '#ece6fa'], [.5, '#f6eff6'], [1, '#fdf2e6']]); ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(110,90,170,.055)';
        for (let row = 0, y = 10; y < H; y += u + g, row++) for (let x = -((row * 27) % (u + g)); x < W; x += u + g) { rr(ctx, x, y, u, u, 14); ctx.fill(); }
        const r = PB.rng(521);
        for (let k = 0; k < 24; k++) sparkle(ctx, r() * W, r() * H, 6 + r() * 10, ['rgba(255,166,190,.7)', 'rgba(150,200,255,.7)', 'rgba(255,214,102,.7)'][k % 3]);
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .022, 6, 26), d = clamp(b * .016, 4, 18), c = KC[s.shot % KC.length], rad = 14 + o;
        shadowOn(ctx, 'rgba(70,50,110,.3)', 26, 10); ctx.fillStyle = c[1]; rr(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o + d, rad); ctx.fill(); shadowOff(ctx);
        const tx = s.x - o + d * .35, ty = s.y - o, tw = s.w + 2 * o - d * .7, th = s.h + 2 * o - d * .2;
        ctx.fillStyle = c[0]; rr(ctx, tx, ty, tw, th, rad * .92); ctx.fill();
        ctx.fillStyle = lin(ctx, 0, ty, 0, ty + th, [[0, 'rgba(255,255,255,.5)'], [.2, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.04)']]); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2; ctx.stroke();
      },
      over(ctx, s) { ctx.strokeStyle = 'rgba(40,20,80,.1)'; ctx.lineWidth = 3; rr(ctx, s.x + 1.5, s.y + 1.5, s.w - 3, s.h - 3, 13); ctx.stroke(); },
      stickers(ctx, s, i, L) {
        const b = bmin(s), ks = clamp(b * .14, 34, 120), many = L && L.shots >= 3;
        keycap(ctx, s.x + s.w - ks * .72, s.y + s.h - ks * .72, ks, ks, KC[(i + 2) % KC.length], ['♥', '★', 'OK', ':)'][i % 4]);
        if (many || i === 0) keycap(ctx, s.x - ks * .26, s.y - ks * .26, ks * .74, ks * .74, KC[(i + 4) % KC.length], many ? 'ELS!'[i % 4] : 'Hi', { fs: .46 });
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2, word = 'SMILE', n = word.length;
        brand(ctx, T, cx, hx(r, .2), r.w * .4, r.h * .28, { fam: FRED, weight: 700, color: '#3d3554' });
        const ks = Math.min(r.h * .52, r.w * .62 / (n + (n - 1) * .15)), gap = ks * .15, total = n * ks + (n - 1) * gap;
        for (let k = 0; k < n; k++) keycap(ctx, cx - total / 2 + k * (ks + gap), hx(r, .68) - ks / 2, ks, ks, KC[k % KC.length], word[k]);
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), sh = Math.min(r.h * .3, 80 * k), sw = Math.min(r.w * (r.w >= 900 ? .5 : .62), sh * 9);
        text(ctx, T.footer, cx, hx(r, .2), { size: 38 * k, fam: FRED, weight: 700, color: '#3d3554', maxW: r.w * .86 });
        const y = hx(r, .54) - sh / 2;
        keycap(ctx, cx - sw / 2, y, sw, sh, ['#fbf8f3', '#d9d1c4', '#5a4e3c'], T.hashtag || 'SPACE', { fs: .4, ls: .04 });
        if (r.w >= 900) {
          keycap(ctx, cx - sw / 2 - sh * 1.6 - sh * .2, y, sh * 1.6, sh, KC[0], 'ESC', { fs: .36 });
          keycap(ctx, cx + sw / 2 + sh * .2, y, sh * 1.9, sh, KC[1], 'ENTER ↵', { fs: .32 });
        }
        text(ctx, T.date, cx, hx(r, .86), { size: 21 * k, fam: FRED, weight: 600, color: '#7a6f96', ls: .08, maxW: r.w * .8 });
      } }
  ];

  PB.THEMES.push(...MORE.map(safe));
})();
