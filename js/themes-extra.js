/* Template tambahan (dimuat setelah themes.js). Canvas 2D murni, tanpa gambar eksternal. */
(function () {
  const PB = window.PB;
  if (!PB || !PB.TK || !PB.THEMES) return;
  const TK = PB.TK;
  const { rr, setFont, text, pill, brand, goldGrad, star, shadowOn, shadowOff, hx, fk, sparkle, starShape, squiggle, ymd } = TK;
  const TAU = Math.PI * 2;
  const POP = 'Poppins, sans-serif', PLAY = '"Playfair Display", serif', GROT = '"Space Grotesk", sans-serif',
    BEBAS = '"Bebas Neue", sans-serif', ORB = 'Orbitron, sans-serif', FRED = 'Fredoka, sans-serif', PACI = 'Pacifico, cursive',
    MONO = 'Consolas, "Courier New", monospace';

  /* ---------------- HELPER ---------------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const bmin = s => Math.min(s.w, s.h);
  function lin(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(s => g.addColorStop(s[0], s[1])); return g;
  }
  function radG(ctx, x, y, r0, r1, stops) {
    const g = ctx.createRadialGradient(x, y, Math.max(0, r0), x, y, Math.max(1, r1));
    stops.forEach(s => g.addColorStop(s[0], s[1])); return g;
  }
  function silverGrad(ctx, x0, y0, x1, y1) {
    return lin(ctx, x0, y0, x1, y1, [[0, '#8f949c'], [.3, '#f5f6f8'], [.5, '#aeb3bb'], [.75, '#ffffff'], [1, '#878c95']]);
  }
  const RGB = ['#ff2d55', '#ff9f0a', '#ffe600', '#30d158', '#00c7ff', '#7d5cff', '#ff2df2'];
  const rgbGrad = (ctx, x0, y0, x1, y1) => lin(ctx, x0, y0, x1, y1, RGB.map((c, k) => [k / (RGB.length - 1), c]));
  function glow(ctx, x, y, r, rgb, a) {
    ctx.fillStyle = radG(ctx, x, y, 0, r, [[0, `rgba(${rgb},${a})`], [.45, `rgba(${rgb},${(a * .3).toFixed(3)})`], [1, `rgba(${rgb},0)`]]);
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  function vignette(ctx, a) {
    const W = TK.W, H = TK.H;
    ctx.fillStyle = radG(ctx, W / 2, H / 2, Math.min(W, H) * .35, Math.hypot(W, H) * .6, [[0, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${a})`]]);
    ctx.fillRect(0, 0, W, H);
  }
  function measure(ctx, str, size, weight, fam, ls) {
    setFont(ctx, weight, size, fam, ls); const w = ctx.measureText(str || '').width;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    return w;
  }
  function fitSize(ctx, str, size, weight, fam, maxW, ls) {
    let s = size; while (s > 8 && measure(ctx, str, s, weight, fam, ls) > maxW) s *= .93; return s;
  }
  function logoSize(T, maxW, maxH) {
    if (T.logo && T.logo.width) { const k = Math.min(maxW / T.logo.width, maxH / T.logo.height); return [T.logo.width * k, T.logo.height * k]; }
    return [Math.min(maxW, maxH * 3.24), maxH];
  }
  // Tahun baru yang akan datang: Desember -> tahun depan
  function nyYear() { const d = new Date(); return d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear(); }
  function hhmm() { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  const join = (arr, sep) => arr.filter(Boolean).join(sep);
  // Bungkus setiap hook dengan save/restore agar state kanvas selalu seimbang
  function safe(t) {
    ['bg', 'panel', 'under', 'over', 'stickers', 'header', 'footer'].forEach(k => {
      const f = t[k]; if (!f) return;
      t[k] = function (ctx, a, b, c) { ctx.save(); try { return f.call(this, ctx, a, b, c); } finally { ctx.restore(); } };
    });
    return t;
  }

  /* ---------- Font piksel 5x7 (untuk tema 8-bit) ---------- */
  const PXF = {
    A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [28, 18, 17, 17, 17, 18, 28],
    E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
    I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
    M: [17, 27, 21, 21, 17, 17, 17], N: [17, 17, 25, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
    Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
    U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
    Y: [17, 17, 17, 10, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
    0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31], 3: [31, 2, 4, 2, 1, 17, 14],
    4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8],
    8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
    '.': [0, 0, 0, 0, 0, 12, 12], ',': [0, 0, 0, 0, 12, 4, 8], ':': [0, 12, 12, 0, 12, 12, 0], '-': [0, 0, 0, 31, 0, 0, 0],
    '!': [4, 4, 4, 4, 4, 0, 4], '?': [14, 17, 1, 2, 4, 0, 4], '#': [10, 10, 31, 10, 31, 10, 10], '/': [0, 1, 2, 4, 8, 16, 0],
    "'": [4, 4, 8, 0, 0, 0, 0], '&': [12, 18, 20, 8, 21, 18, 13], '(': [2, 4, 8, 8, 8, 4, 2], ')': [8, 4, 2, 2, 2, 4, 8],
    '+': [0, 4, 4, 31, 4, 4, 0], '@': [14, 17, 1, 13, 21, 21, 14], '_': [0, 0, 0, 0, 0, 0, 31], '*': [0, 4, 21, 14, 21, 4, 0],
    '=': [0, 0, 31, 0, 31, 0, 0], '♥': [0, 10, 31, 31, 14, 4, 0], '"': [10, 10, 0, 0, 0, 0, 0], '%': [24, 25, 2, 4, 8, 19, 3]
  };
  const pxPrep = str => String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  function pxScale(str, size, maxW) {
    const n = str.length; let p = size / 7;
    if (maxW && (6 * n - 1) * p > maxW) p = maxW / (6 * n - 1);
    return p;
  }
  /* Teks piksel: size = tinggi huruf. Mengembalikan lebar yang digambar. */
  function pxText(ctx, str, x, y, o) {
    str = pxPrep(str); if (!str) return 0;
    const n = str.length, p = pxScale(str, o.size || 28, o.maxW), w = (6 * n - 1) * p;
    const x0 = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2, y0 = y - 3.5 * p;
    const draw = (dx, dy, col) => {
      ctx.fillStyle = col;
      for (let c = 0; c < n; c++) {
        const g = PXF[str[c]]; if (!g) continue;
        const gx = x0 + c * 6 * p + dx;
        for (let j = 0; j < 7; j++) {
          const bits = g[j]; if (!bits) continue;
          let run = -1;
          for (let k = 0; k <= 5; k++) {
            const on = k < 5 && ((bits >> (4 - k)) & 1);
            if (on && run < 0) run = k;
            else if (!on && run >= 0) { ctx.fillRect(gx + run * p, y0 + j * p + dy, (k - run) * p + .4, p + .4); run = -1; }
          }
        }
      }
    };
    if (o.shadow) draw(p * .9, p * .9, o.shadow);
    draw(0, 0, o.color || '#fff');
    return w;
  }
  /* Sprite piksel dari baris string; '.' = transparan */
  function sprite(ctx, rows, cx, cy, p, pal) {
    const w = rows[0].length * p, h = rows.length * p, x0 = cx - w / 2, y0 = cy - h / 2;
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
      const c = pal[rows[j][i]]; if (!c) continue;
      ctx.fillStyle = c; ctx.fillRect(x0 + i * p, y0 + j * p, p + .4, p + .4);
    }
  }
  const SPR_HEART = ['.KK.KK.', 'KRRKRRK', 'KRWRRRK', 'KRRRRRK', '.KRRRK.', '..KRK..', '...K...'];
  const SPR_COIN = ['..KKKK..', '.KYYYYK.', 'KYYWYYOK', 'KYYWYYOK', 'KYYWYYOK', 'KYYWYYOK', '.KOYYOK.', '..KKKK..'];
  const SPR_STAR = ['....Y....', '...YYY...', 'YYYYYYYYY', '.YYYYYYY.', '..YYYYY..', '.YYY.YYY.', '.YY...YY.'];
  const SPR_PLUS = ['.W.', 'WWW', '.W.'];
  const PAL_HEART = { K: '#111', R: '#ff3b5c', W: '#ffd1da' };
  const PAL_COIN = { K: '#111', Y: '#ffd23f', O: '#e09a00', W: '#fff6b0' };
  function notch(ctx, x, y, w, h, n, color) { ctx.fillStyle = color; ctx.fillRect(x + n, y, w - 2 * n, h); ctx.fillRect(x, y + n, w, h - 2 * n); }

  /* ---------- Doodle tambahan ---------- */
  function floppy(ctx, cx, cy, s, rot, body) {
    const h = s / 2;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0);
    shadowOn(ctx, 'rgba(40,30,20,.3)', s * .12, s * .04);
    ctx.beginPath(); ctx.moveTo(-h, -h); ctx.lineTo(h - s * .12, -h); ctx.lineTo(h, -h + s * .12); ctx.lineTo(h, h); ctx.lineTo(-h, h); ctx.closePath();
    ctx.fillStyle = body; ctx.fill(); shadowOff(ctx);
    ctx.lineWidth = Math.max(1.5, s * .03); ctx.strokeStyle = '#1d2b33'; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.fillStyle = '#d3d7dc'; ctx.fillRect(-s * .26, -h, s * .5, s * .34);
    ctx.fillStyle = '#2b2b2b'; ctx.fillRect(s * .08, -h + s * .06, s * .1, s * .22);
    ctx.fillStyle = '#fbf7ee'; rr(ctx, -s * .36, s * .02, s * .72, h - s * .08, s * .03); ctx.fill();
    ctx.fillStyle = '#e76f51'; ctx.fillRect(-s * .28, s * .12, s * .56, s * .035);
    ctx.fillStyle = '#2a9d8f'; ctx.fillRect(-s * .28, s * .24, s * .4, s * .035);
    ctx.restore();
  }
  function cursorArrow(ctx, x, y, size, rot) {
    const k = size / 19, P = [[0, 0], [0, 16], [4, 12], [7, 19], [10, 18], [7, 11], [12, 11]];
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    shadowOn(ctx, 'rgba(0,0,0,.35)', size * .12, size * .05);
    ctx.beginPath(); P.forEach(([px, py], i) => (i ? ctx.lineTo(px * k, py * k) : ctx.moveTo(px * k, py * k))); ctx.closePath();
    ctx.fillStyle = '#fff'; ctx.fill(); shadowOff(ctx);
    ctx.lineWidth = Math.max(1.5, size * .06); ctx.lineJoin = 'round'; ctx.strokeStyle = '#111'; ctx.stroke();
    ctx.restore();
  }
  function flute(ctx, x, y, h, rot) { // (x,y) = dasar kaki gelas
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    const bw = h * .15, bh = h * .52, top = -h, bot = -h + bh;
    ctx.lineWidth = Math.max(1.5, h * .025); ctx.strokeStyle = '#f7e08a'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-bw * .9, top + bh * .24); ctx.quadraticCurveTo(-bw * .95, bot - bh * .05, 0, bot);
    ctx.quadraticCurveTo(bw * .95, bot - bh * .05, bw * .9, top + bh * .24); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, top, 0, bot, [[0, 'rgba(255,236,160,.95)'], [1, 'rgba(212,160,40,.95)']]); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-bw, top); ctx.quadraticCurveTo(-bw, bot - bh * .05, 0, bot); ctx.quadraticCurveTo(bw, bot - bh * .05, bw, top); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, bot); ctx.lineTo(0, 0); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, h * .13, h * .032, 0, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#fff8dc';
    [[-.35, .45, .05], [.2, .6, .04], [-.05, .75, .035], [.35, .35, .03]].forEach(([u, v, rad]) => { ctx.beginPath(); ctx.arc(u * bw, top + v * bh, h * rad * .6, 0, TAU); ctx.fill(); });
    ctx.restore();
  }
  function clinkGlasses(ctx, cx, cy, h) {
    ctx.save(); shadowOn(ctx, 'rgba(0,0,0,.55)', h * .08, h * .02);
    flute(ctx, cx - h * .32, cy + h * .5, h, .28);
    flute(ctx, cx + h * .32, cy + h * .5, h, -.28);
    shadowOff(ctx); star(ctx, cx, cy - h * .52, h * .16, '#fff4c8'); star(ctx, cx + h * .2, cy - h * .66, h * .07, '#f7e08a');
    ctx.restore();
  }
  function burst(ctx, x, y, R, rgb, seed) {
    const r = PB.rng(seed);
    glow(ctx, x, y, R * 1.05, rgb, .22);
    ctx.lineCap = 'round';
    const n = 26, col = `rgba(${rgb},.85)`;
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5, R * .018); ctx.beginPath();
    const tips = [];
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU + (r() - .5) * .08, r1 = R * (.72 + r() * .28);
      ctx.moveTo(x + Math.cos(a) * R * .16, y + Math.sin(a) * R * .16); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
      tips.push([x + Math.cos(a) * r1, y + Math.sin(a) * r1]);
    }
    ctx.stroke();
    ctx.fillStyle = '#fff';
    tips.forEach(([tx, ty]) => { ctx.beginPath(); ctx.arc(tx, ty, R * .022, 0, TAU); ctx.fill(); });
    ctx.fillStyle = `rgba(${rgb},.9)`;
    for (let k = 0; k < 14; k++) { const a = k / 14 * TAU + .1, d = R * .48; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, R * .018, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, R * .05, 0, TAU); ctx.fill();
  }
  function streamer(ctx, x0, y0, len, ang, amp, waves, lw, color) {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    ctx.beginPath();
    for (let k = 0; k <= 40; k++) {
      const t = k / 40, d = t * len, off = Math.sin(t * waves * TAU) * amp * (.4 + t * .6);
      const px = x0 + ca * d - sa * off, py = y0 + sa * d + ca * off;
      k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  }
  function clockFace(ctx, x, y, R) {
    shadowOn(ctx, 'rgba(60,45,20,.35)', R * .3, R * .08);
    ctx.fillStyle = '#fffdf8'; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill(); shadowOff(ctx);
    ctx.strokeStyle = silverGrad(ctx, x - R, y - R, x + R, y + R); ctx.lineWidth = R * .16; ctx.beginPath(); ctx.arc(x, y, R * .92, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#3b3a40'; ctx.lineCap = 'round';
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * TAU, r0 = k % 3 ? R * .66 : R * .58;
      ctx.lineWidth = k % 3 ? R * .04 : R * .07;
      ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * R * .74, y + Math.sin(a) * R * .74); ctx.stroke();
    }
    ctx.lineWidth = R * .09; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + R * .04, y - R * .4); ctx.stroke();
    ctx.lineWidth = R * .06; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - R * .02, y - R * .6); ctx.stroke();
    ctx.fillStyle = '#cfae7a'; ctx.beginPath(); ctx.arc(x, y, R * .09, 0, TAU); ctx.fill();
  }
  function balloon(ctx, x, y, w, c, digit) { // c = [terang, gelap]
    const h = w * 1.18;
    ctx.strokeStyle = 'rgba(110,90,140,.55)'; ctx.lineWidth = Math.max(1.5, w * .02);
    ctx.beginPath(); ctx.moveTo(x, y + h / 2 + w * .07);
    ctx.bezierCurveTo(x - w * .12, y + h * .62, x + w * .12, y + h * .72, x - w * .02, y + h * .85); ctx.stroke();
    shadowOn(ctx, 'rgba(110,80,150,.25)', w * .14, w * .06);
    ctx.fillStyle = radG(ctx, x - w * .16, y - h * .2, w * .03, w * .75, [[0, '#ffffff'], [.28, c[0]], [1, c[1]]]);
    ctx.beginPath(); ctx.ellipse(x, y, w / 2, h / 2, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, y + h / 2 - w * .02); ctx.lineTo(x - w * .07, y + h / 2 + w * .08); ctx.lineTo(x + w * .07, y + h / 2 + w * .08); ctx.closePath(); ctx.fillStyle = c[1]; ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(x - w * .2, y - h * .24, w * .07, w * .13, -.5, 0, TAU); ctx.fill();
    if (digit) text(ctx, digit, x, y + h * .03, { size: h * .5, fam: FRED, weight: 700, color: '#ffffff', stroke: c[1], strokeW: h * .07 });
  }
  function partyHat(ctx, x, y, h, rot, c1, c2) { // (x,y) = tengah alas
    const w = h * .62;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    shadowOn(ctx, 'rgba(90,60,120,.3)', h * .1, h * .04);
    ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(0, -h); ctx.lineTo(w / 2, 0); ctx.quadraticCurveTo(0, h * .12, -w / 2, 0); ctx.closePath();
    ctx.fillStyle = c1; ctx.fill(); shadowOff(ctx);
    ctx.save(); ctx.clip(); ctx.strokeStyle = c2; ctx.lineWidth = h * .09; ctx.beginPath();
    for (let yy = -h; yy < h * .3; yy += h * .26) { ctx.moveTo(-w, yy + w * .45); ctx.lineTo(w, yy - w * .45); }
    ctx.stroke(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(0, -h); ctx.lineTo(w / 2, 0); ctx.quadraticCurveTo(0, h * .12, -w / 2, 0); ctx.closePath();
    ctx.lineWidth = Math.max(1.5, h * .03); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, -h, h * .11, 0, TAU); ctx.fill();
    ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(0, -h, h * .06, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function lantern(ctx, x, y0, H_) {
    const sh = H_ * .16, bh = H_ * .5, bw = bh * 1.15, capH = H_ * .06, tas = H_ * .2;
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = Math.max(1.5, H_ * .012);
    ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + sh); ctx.stroke();
    let y = y0 + sh;
    ctx.fillStyle = goldGrad(ctx, x - bw * .3, 0, x + bw * .3, 0); ctx.fillRect(x - bw * .28, y, bw * .56, capH);
    y += capH;
    shadowOn(ctx, 'rgba(255,110,50,.6)', H_ * .14);
    ctx.fillStyle = radG(ctx, x - bw * .1, y + bh * .42, bh * .05, bw * .62, [[0, '#ff7a4f'], [.6, '#e3262f'], [1, '#a50d18']]);
    ctx.beginPath(); ctx.ellipse(x, y + bh / 2, bw / 2, bh / 2, 0, 0, TAU); ctx.fill(); shadowOff(ctx);
    ctx.strokeStyle = 'rgba(255,205,100,.6)'; ctx.lineWidth = Math.max(1, H_ * .008);
    [.35, .7].forEach(a => { ctx.beginPath(); ctx.ellipse(x, y + bh / 2, bw / 2 * a, bh / 2, 0, 0, TAU); ctx.stroke(); });
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + bh); ctx.stroke();
    y += bh;
    ctx.fillStyle = goldGrad(ctx, x - bw * .25, 0, x + bw * .25, 0); ctx.fillRect(x - bw * .22, y - capH * .3, bw * .44, capH);
    y += capH * .7;
    ctx.fillStyle = '#e8b64c'; ctx.beginPath(); ctx.arc(x, y + H_ * .015, H_ * .02, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = Math.max(1, H_ * .008); ctx.beginPath();
    for (let t = -2; t <= 2; t++) { ctx.moveTo(x + t * bw * .025, y + H_ * .02); ctx.lineTo(x + t * bw * .045, y + tas); }
    ctx.stroke();
  }
  function coin(ctx, x, y, R, hole) {
    ctx.fillStyle = goldGrad(ctx, x - R, y - R, x + R, y + R); ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#a87822'; ctx.lineWidth = Math.max(1, R * .07); ctx.beginPath(); ctx.arc(x, y, R * .8, 0, TAU); ctx.stroke();
    ctx.fillStyle = hole; ctx.fillRect(x - R * .24, y - R * .24, R * .48, R * .48);
    ctx.strokeRect(x - R * .24, y - R * .24, R * .48, R * .48);
    ctx.fillStyle = '#a87822';
    [[0, -.53], [0, .53], [-.53, 0], [.53, 0]].forEach(([u, v]) => { ctx.beginPath(); ctx.arc(x + u * R, y + v * R, R * .07, 0, TAU); ctx.fill(); });
  }
  function blossom(ctx, x, y, r) {
    ctx.fillStyle = '#ffd3de'; ctx.strokeStyle = '#f08aa5'; ctx.lineWidth = Math.max(1, r * .07);
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + k * TAU / 5;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, r * .48, 0, TAU); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#ffd3de'; ctx.beginPath(); ctx.arc(x, y, r * .5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f6c343'; ctx.beginPath(); ctx.arc(x, y, r * .22, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c2185b';
    for (let k = 0; k < 5; k++) { const a = k * TAU / 5; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * .34, y + Math.sin(a) * r * .34, r * .05, 0, TAU); ctx.fill(); }
  }
  function plumBranch(ctx, x, y, s, rot, mirror) {
    ctx.save(); ctx.translate(x, y); if (mirror) ctx.scale(-1, 1); ctx.rotate(rot);
    shadowOn(ctx, 'rgba(60,0,0,.35)', s * .05, s * .015);
    ctx.strokeStyle = '#3d1610'; ctx.lineCap = 'round'; ctx.lineWidth = s * .04;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * .4, -s * .12, s, -s * .05); ctx.stroke();
    ctx.lineWidth = s * .026; ctx.beginPath(); ctx.moveTo(s * .45, -s * .1); ctx.quadraticCurveTo(s * .6, -s * .3, s * .72, -s * .38); ctx.stroke();
    shadowOff(ctx);
    blossom(ctx, s * .98, -s * .05, s * .12);
    blossom(ctx, s * .72, -s * .38, s * .1);
    blossom(ctx, s * .3, -s * .1, s * .085);
    ctx.fillStyle = '#f49ab3';
    [[.56, -.02, .035], [.86, -.2, .03], [.16, -.03, .028]].forEach(([u, v, rad]) => { ctx.beginPath(); ctx.arc(u * s, v * s, rad * s, 0, TAU); ctx.fill(); });
    ctx.restore();
  }
  function bloom(ctx, x, y, R, col, rot, alpha) { // bunga cat air: col = [tepi, tengah]
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    const a0 = alpha || .8;
    for (let layer = 0; layer < 2; layer++) {
      const r = R * (layer ? .62 : 1), off = layer ? Math.PI / 5 : 0;
      ctx.fillStyle = radG(ctx, 0, 0, r * .05, r, [[0, col[1]], [.55, col[0]], [1, col[0]]]);
      ctx.globalAlpha = layer ? Math.min(1, a0 + .12) : a0;
      for (let k = 0; k < 5; k++) {
        ctx.save(); ctx.rotate(off + k * TAU / 5);
        ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-r * .62, -r * .22, -r * .5, -r * .98, 0, -r);
        ctx.bezierCurveTo(r * .5, -r * .98, r * .62, -r * .22, 0, 0); ctx.fill();
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#e8b85c'; ctx.beginPath(); ctx.arc(0, 0, R * .13, 0, TAU); ctx.fill();
    ctx.fillStyle = '#9a6a3a';
    for (let k = 0; k < 6; k++) { const a = k * TAU / 6; ctx.beginPath(); ctx.arc(Math.cos(a) * R * .2, Math.sin(a) * R * .2, R * .03, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  function leaf(ctx, x, y, len, rot, color, alpha) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = alpha || .75;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * .5, -len * .3, len, 0); ctx.quadraticCurveTo(len * .5, len * .3, 0, 0);
    ctx.fillStyle = color; ctx.fill();
    ctx.globalAlpha = .5; ctx.strokeStyle = '#eef5ea'; ctx.lineWidth = Math.max(1, len * .025);
    ctx.beginPath(); ctx.moveTo(len * .05, 0); ctx.lineTo(len * .85, 0); ctx.stroke();
    ctx.restore();
  }
  const FLOWERS = [['#fde4e1', '#e88a95'], ['#fff1e0', '#f2a477'], ['#efe8fb', '#a993d6'], ['#fff6f0', '#f4b6b6']];
  function floralCluster(ctx, x, y, R, seed, alpha) {
    const r = PB.rng(seed);
    glow(ctx, x, y, R * 1.7, '242,181,181', .18);
    for (let k = 0; k < 5; k++) leaf(ctx, x, y, R * (1.1 + r() * .6), r() * TAU, k % 2 ? '#9cb89a' : '#7c9f86', alpha ? Math.min(1, alpha) : .7);
    bloom(ctx, x + R * .62, y + R * .28, R * .58, FLOWERS[(seed + 1) % 4], r(), alpha);
    bloom(ctx, x - R * .45, y + R * .5, R * .42, FLOWERS[(seed + 2) % 4], r(), alpha);
    bloom(ctx, x, y, R * .8, FLOWERS[seed % 4], r(), alpha);
    ctx.fillStyle = '#e88a95';
    for (let k = 0; k < 3; k++) { const a = r() * TAU, d = R * (1 + r() * .4); ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, R * .08, 0, TAU); ctx.fill(); }
  }
  function cloud(ctx, x, y, w, a) {
    const P = [[-.32, .05, .2], [-.13, -.1, .26], [.13, -.07, .24], [.34, .06, .19], [0, .09, .25]];
    const path = dy => { ctx.beginPath(); P.forEach(([px, py, pr]) => { ctx.moveTo(x + px * w + pr * w, y + py * w + dy); ctx.arc(x + px * w, y + py * w + dy, pr * w, 0, TAU); }); };
    path(w * .05); ctx.fillStyle = `rgba(176,160,235,${(.35 * a).toFixed(3)})`; ctx.fill();
    path(0); ctx.fillStyle = `rgba(255,255,255,${(.96 * a).toFixed(3)})`; ctx.fill();
  }
  function moon(ctx, x, y, r, color, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, true); ctx.quadraticCurveTo(-r * .95, 0, 0, -r); ctx.closePath();
    shadowOn(ctx, 'rgba(140,120,220,.35)', r * .3, r * .06); ctx.fillStyle = color; ctx.fill(); shadowOff(ctx);
    ctx.lineWidth = Math.max(1.5, r * .08); ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.restore();
  }
  let dotTile = null;
  function halftone(ctx) {
    if (!dotTile) {
      dotTile = document.createElement('canvas'); dotTile.width = dotTile.height = 24;
      const x = dotTile.getContext('2d'); x.fillStyle = 'rgba(239,35,60,.24)';
      [[6, 6], [18, 18]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 4.2, 0, TAU); x.fill(); });
    }
    return ctx.createPattern(dotTile, 'repeat');
  }
  function speechBubble(ctx, cx, cy, w, h, str) {
    const tail = () => { ctx.beginPath(); ctx.moveTo(cx - w * .2, cy + h * .3); ctx.lineTo(cx - w * .36, cy + h * .88); ctx.lineTo(cx - w * .02, cy + h * .42); ctx.closePath(); };
    const ell = () => { ctx.beginPath(); ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, TAU); };
    const d = h * .07;
    ctx.save(); ctx.translate(d, d); ctx.fillStyle = '#111'; tail(); ctx.fill(); ell(); ctx.fill(); ctx.restore();
    ctx.lineWidth = Math.max(2.5, h * .06); ctx.strokeStyle = '#111'; ctx.lineJoin = 'round';
    tail(); ctx.stroke(); ell(); ctx.stroke();
    ctx.fillStyle = '#fff'; tail(); ctx.fill(); ell(); ctx.fill();
    text(ctx, str, cx, cy + h * .04, { size: h * .52, fam: BEBAS, weight: 400, color: '#ef233c', maxW: w * .74, ls: .04 });
  }
  function burstBubble(ctx, cx, cy, R, str, seed) {
    const r = PB.rng(seed), n = 16, pts = [];
    for (let k = 0; k < n * 2; k++) { const a = k / (n * 2) * TAU, d = (k % 2 ? R * .66 : R) * (.92 + r() * .16); pts.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d]); }
    const path = (dx) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x + dx, y + dx) : ctx.moveTo(x + dx, y + dx))); ctx.closePath(); };
    path(R * .07); ctx.fillStyle = '#111'; ctx.fill();
    path(0); ctx.fillStyle = '#ef233c'; ctx.fill(); ctx.lineWidth = Math.max(2.5, R * .06); ctx.strokeStyle = '#111'; ctx.lineJoin = 'round'; ctx.stroke();
    text(ctx, str, cx, cy + R * .05, { size: R * .55, fam: BEBAS, weight: 400, color: '#ffd60a', stroke: '#111', strokeW: R * .09, maxW: R * 1.25, ls: .04 });
  }

  /* Tampilan digital 7-segmen. ctx=null -> hanya mengukur lebar. */
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  function seg7(ctx, str, cx, cy, dh, color, glowC) {
    const dw = dh * .56, t = dh * .14, gap = dh * .16, colW = dh * .3;
    const total = [...str].reduce((a, ch) => a + (ch === ':' ? colW : dw) + gap, -gap);
    if (!ctx) return total;
    const g = t * .16, hseg = (x1, x2, y) => { ctx.moveTo(x1, y); ctx.lineTo(x1 + t / 2, y - t / 2); ctx.lineTo(x2 - t / 2, y - t / 2); ctx.lineTo(x2, y); ctx.lineTo(x2 - t / 2, y + t / 2); ctx.lineTo(x1 + t / 2, y + t / 2); ctx.closePath(); };
    const vseg = (x, y1, y2) => { ctx.moveTo(x, y1); ctx.lineTo(x + t / 2, y1 + t / 2); ctx.lineTo(x + t / 2, y2 - t / 2); ctx.lineTo(x, y2); ctx.lineTo(x - t / 2, y2 - t / 2); ctx.lineTo(x - t / 2, y1 + t / 2); ctx.closePath(); };
    const draw = (on) => {
      let x = cx - total / 2; const y = cy - dh / 2;
      ctx.beginPath();
      for (const ch of str) {
        if (ch === ':') { if (on) { ctx.rect(x + colW / 2 - t / 2, cy - dh * .22 - t / 2, t, t); ctx.rect(x + colW / 2 - t / 2, cy + dh * .22 - t / 2, t, t); } x += colW + gap; continue; }
        const segs = on ? (SEG[ch] || '') : 'abcdefg', xl = x + t / 2, xr = x + dw - t / 2, yt = y + t / 2, ym = cy, yb = y + dh - t / 2;
        for (const sg of segs) {
          if (sg === 'a') hseg(xl + g, xr - g, yt); else if (sg === 'g') hseg(xl + g, xr - g, ym); else if (sg === 'd') hseg(xl + g, xr - g, yb);
          else if (sg === 'b') vseg(xr, yt + g, ym - g); else if (sg === 'c') vseg(xr, ym + g, yb - g);
          else if (sg === 'e') vseg(xl, ym + g, yb - g); else if (sg === 'f') vseg(xl, yt + g, ym - g);
        }
        x += dw + gap;
      }
    };
    ctx.save();
    draw(false); ctx.fillStyle = 'rgba(243,217,164,.08)'; ctx.fill();
    draw(true); if (glowC) { ctx.shadowColor = glowC; ctx.shadowBlur = dh * .25; } ctx.fillStyle = color; ctx.fill();
    ctx.restore();
    return total;
  }

  /* ================= TEMPLATE ================= */
  const TERM = { green: '#39ff8c', amber: '#ffb000', dim: '#5f7a6a', light: '#e8fff1' };

  const EXTRA = [
    /* ---------- 1. TERMINAL ---------- */
    { id: 'terminal', name: 'Kode Terminal', cat: 'tech', radius: 4, shapeBorder: '#1c2420',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#0b0e0c'], [1, '#111814']]); ctx.fillRect(0, 0, W, H);
        const r = PB.rng(201);
        for (let c0 = 0; c0 < W; c0 += 300) for (let y = 14; y < H; y += 26) {
          if (r() < .2) continue;
          let x = c0 + 20 + Math.floor(r() * 4) * 18; const n = 1 + Math.floor(r() * 3);
          for (let k = 0; k < n; k++) {
            const w = 16 + r() * 80; if (x + w > c0 + 285) break;
            const q = r(); ctx.fillStyle = q > .82 ? 'rgba(255,176,0,.08)' : q > .62 ? 'rgba(120,200,255,.06)' : 'rgba(57,255,140,.07)';
            ctx.fillRect(x, y, w, 7); x += w + 10;
          }
        }
        vignette(ctx, .55);
      },
      under(ctx, s) {
        const m = clamp(bmin(s) * .022, 6, 14);
        shadowOn(ctx, 'rgba(0,0,0,.65)', 30, 10);
        ctx.fillStyle = '#161d19'; rr(ctx, s.x - m, s.y - m, s.w + 2 * m, s.h + 2 * m, 10); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = 'rgba(57,255,140,.55)'; ctx.lineWidth = 2; ctx.stroke();
      },
      over(ctx, s, i) {
        const b = bmin(s), tb = clamp(b * .075, 22, 58), fs = tb * .42;
        ctx.fillStyle = 'rgba(20,27,23,.94)'; ctx.fillRect(s.x, s.y, s.w, tb);
        ctx.fillStyle = 'rgba(57,255,140,.6)'; ctx.fillRect(s.x, s.y + tb - 2, s.w, 2);
        [TERM.green, TERM.amber, TERM.dim].forEach((c, k) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(s.x + tb * .55 + k * tb * .6, s.y + tb / 2, tb * .16, 0, TAU); ctx.fill(); });
        text(ctx, 'els@photobooth: ~/foto_0' + (i + 1), s.x + s.w / 2, s.y + tb / 2, { size: fs, fam: MONO, weight: 700, color: '#9fdcb9', maxW: s.w - tb * 5 });
        text(ctx, '[' + (i + 1) + ']', s.x + s.w - tb * .4, s.y + tb / 2, { size: fs, fam: MONO, weight: 700, color: TERM.amber, align: 'right' });
        const ps = clamp(b * .038, 12, 30), str = '$ ' + ['./senyum.sh', 'cekrek --pose', 'say "cheese"', 'run happy.exe'][i % 4] + ' ';
        const tw = measure(ctx, str, ps, 700, MONO), bh = ps * 1.5, bw = tw + ps * 1.5, bx = s.x + ps * .6, by = s.y + s.h - ps * .6 - bh;
        ctx.fillStyle = 'rgba(8,12,10,.74)'; rr(ctx, bx, by, bw, bh, ps * .3); ctx.fill();
        text(ctx, str, bx + ps * .4, by + bh / 2, { size: ps, fam: MONO, weight: 700, color: TERM.green, align: 'left' });
        ctx.fillStyle = TERM.green; ctx.fillRect(bx + ps * .4 + tw, by + bh * .22, ps * .5, bh * .56);
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2, cy = hx(r, .4);
        const [lw, lh] = logoSize(T, r.w * .5, r.h * .42);
        const chW = lh * .42, gap = lh * .32, curW = lh * .38, total = chW + gap + lw + gap * .6 + curW;
        let x = cx - total / 2;
        ctx.save(); shadowOn(ctx, 'rgba(57,255,140,.7)', lh * .3);
        ctx.strokeStyle = TERM.green; ctx.lineWidth = Math.max(3, lh * .13); ctx.lineCap = 'square'; ctx.lineJoin = 'miter';
        ctx.beginPath(); ctx.moveTo(x, cy - lh * .34); ctx.lineTo(x + chW, cy); ctx.lineTo(x, cy + lh * .34); ctx.stroke(); ctx.restore();
        x += chW + gap;
        brand(ctx, T, x + lw / 2, cy, lw, lh, { fam: MONO, weight: 700, color: TERM.light, glow: 'rgba(57,255,140,.45)' });
        x += lw + gap * .6;
        ctx.fillStyle = TERM.green; ctx.fillRect(x, cy - lh * .4, curW, lh * .8);
        const t = (T.title || 'photobooth').toLowerCase().replace(/\s+/g, '_');
        text(ctx, '~$ ' + t + ' --start', cx, hx(r, .84), { size: r.h * .17, fam: MONO, weight: 700, color: TERM.amber, maxW: r.w * .85 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, T.footer, cx, hx(r, .22), { size: 38 * k, fam: GROT, weight: 700, color: TERM.light, maxW: r.w * .88 });
        text(ctx, '[' + ymd() + ' ' + hhmm() + '] OK  foto_tersimpan', cx, hx(r, .48), { size: 22 * k, fam: MONO, weight: 700, color: TERM.green, maxW: r.w * .9 });
        if (T.hashtag) pill(ctx, T.hashtag, cx, hx(r, .76), { size: 26 * k, bg: 'rgba(57,255,140,.12)', color: TERM.green, border: TERM.green, fam: MONO, weight: 700, square: true, maxW: r.w * .8 });
      } },

    /* ---------- 2. SIRKUIT EMAS ---------- */
    { id: 'circuit-board', name: 'Sirkuit Emas', cat: 'tech', radius: 6, shapeBorder: '#d9b45a',
      bg(ctx) {
        const W = TK.W, H = TK.H, g = 30;
        ctx.fillStyle = lin(ctx, 0, 0, W, H, [[0, '#0d4a34'], [.5, '#093826'], [1, '#062a1d']]); ctx.fillRect(0, 0, W, H);
        const r = PB.rng(211), dirs = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (let t = 0; t < 70; t++) {
          let x = Math.round(r() * W / g) * g, y = Math.round(r() * H / g) * g, d = Math.floor(r() * 8);
          ctx.beginPath(); ctx.moveTo(x, y);
          const segs = 2 + Math.floor(r() * 3);
          for (let k = 0; k < segs; k++) { const len = (2 + Math.floor(r() * 6)) * g; x += dirs[d][0] * len; y += dirs[d][1] * len; ctx.lineTo(x, y); d = (d + (r() > .5 ? 1 : 7)) % 8; }
          ctx.strokeStyle = 'rgba(222,184,96,.34)'; ctx.lineWidth = r() > .7 ? 6 : 3; ctx.stroke();
          ctx.fillStyle = 'rgba(226,189,98,.6)'; ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fill();
          ctx.fillStyle = '#062a1d'; ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill();
        }
        for (let k = 0; k < 24; k++) { // komponen SMD
          const x = r() * W, y = r() * H, v = r() > .5;
          ctx.save(); ctx.translate(x, y); if (v) ctx.rotate(Math.PI / 2);
          ctx.fillStyle = '#1b1b1b'; ctx.fillRect(-11, -6, 22, 12); ctx.fillStyle = '#c9ccd1'; ctx.fillRect(-15, -6, 5, 12); ctx.fillRect(10, -6, 5, 12);
          ctx.restore();
        }
        setFont(ctx, 700, 15, MONO); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(230,240,230,.24)';
        for (let k = 0; k < 20; k++) ctx.fillText(['R', 'C', 'U', 'L', 'Q', 'D'][Math.floor(r() * 6)] + (1 + Math.floor(r() * 48)), r() * W, r() * H);
        vignette(ctx, .45);
      },
      under(ctx, s) {
        const b = bmin(s), m = clamp(b * .018, 6, 12), pin = clamp(b * .028, 8, 16), pw = clamp(b * .022, 6, 12);
        const n = Math.max(3, Math.floor(s.h / (pw * 2.6))), step = s.h / n;
        ctx.fillStyle = goldGrad(ctx, s.x, s.y, s.x + s.w, s.y + s.h);
        for (let k = 0; k < n; k++) { const y = s.y + step * (k + .5) - pw / 2; ctx.fillRect(s.x - m - pin, y, pin, pw); ctx.fillRect(s.x + s.w + m, y, pin, pw); }
        shadowOn(ctx, 'rgba(0,0,0,.5)', 26, 10); ctx.fillStyle = '#0f1512'; rr(ctx, s.x - m, s.y - m, s.w + 2 * m, s.h + 2 * m, 6); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = goldGrad(ctx, s.x, s.y, s.x + s.w, s.y + s.h); ctx.lineWidth = 3; rr(ctx, s.x - m * .5, s.y - m * .5, s.w + m, s.h + m, 5); ctx.stroke();
      },
      over(ctx, s, i) {
        const b = bmin(s);
        ctx.fillStyle = 'rgba(226,189,98,.9)'; ctx.beginPath(); ctx.arc(s.x + b * .045, s.y + b * .045, b * .016, 0, TAU); ctx.fill();
        text(ctx, 'CPU-0' + (i + 1) + ' · 5.0GHz', s.x + s.w - b * .03, s.y + s.h - b * .04, { size: clamp(b * .03, 12, 26), fam: MONO, weight: 700, color: '#f3dc9a', align: 'right', shadow: 'rgba(0,0,0,.8)' });
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2, cy = hx(r, .5), chH = r.h * .86, chW = Math.min(r.w * .64, chH * 3.4);
        const x0 = cx - chW / 2, y0 = cy - chH / 2, pinH = chH * .07, pinL = chH * .1;
        ctx.strokeStyle = 'rgba(226,189,98,.75)'; ctx.lineWidth = Math.max(2, chH * .03);
        for (let k = 0; k < 4; k++) {
          const y = y0 + chH * (.2 + k * .2), yy = y + (k - 1.5) * chH * .12, d = Math.abs(yy - y);
          [-1, 1].forEach(side => {
            const xe = side < 0 ? x0 - pinL : x0 + chW + pinL, L1 = (side < 0 ? xe - r.x : r.x + r.w - xe) * .35, end = side < 0 ? r.x + r.w * .04 : r.x + r.w * .96;
            ctx.beginPath(); ctx.moveTo(xe, y); ctx.lineTo(xe + side * L1, y); ctx.lineTo(xe + side * (L1 + d), yy); ctx.lineTo(end, yy); ctx.stroke();
            ctx.beginPath(); ctx.arc(end, yy, chH * .04, 0, TAU); ctx.stroke();
          });
          ctx.fillStyle = goldGrad(ctx, x0 - pinL, 0, x0 + chW + pinL, 0);
          ctx.fillRect(x0 - pinL, y - pinH / 2, pinL, pinH); ctx.fillRect(x0 + chW, y - pinH / 2, pinL, pinH);
        }
        shadowOn(ctx, 'rgba(0,0,0,.55)', chH * .25, chH * .06);
        ctx.fillStyle = lin(ctx, 0, y0, 0, y0 + chH, [[0, '#23282a'], [1, '#0d100f']]); rr(ctx, x0, y0, chW, chH, chH * .1); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(x0 + chH * .12, y0 + chH * .16, chH * .04, 0, TAU); ctx.fill();
        brand(ctx, T, cx, y0 + chH * .4, chW * .78, chH * .42, { fam: GROT, weight: 700, ls: .12, color: goldGrad(ctx, x0, 0, x0 + chW, 0) });
        text(ctx, (T.title || '').toUpperCase(), cx, y0 + chH * .8, { size: chH * .16, fam: MONO, weight: 700, color: '#b9d8c6', ls: .3, maxW: chW * .84 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, T.footer, cx, hx(r, .24), { size: 40 * k, fam: GROT, weight: 700, color: '#f6e7b4', maxW: r.w * .86 });
        const ds = text(ctx, T.date.toUpperCase(), cx, hx(r, .5), { size: 22 * k, fam: MONO, weight: 700, color: '#9fd8b6', ls: .12, maxW: r.w * .6 });
        const tw = measure(ctx, T.date.toUpperCase(), ds, 700, MONO, .12), y = hx(r, .5);
        ctx.strokeStyle = 'rgba(226,189,98,.8)'; ctx.lineWidth = Math.max(2, 2.5 * k);
        [-1, 1].forEach(sd => {
          const a = cx + sd * (tw / 2 + 14 * k), e = cx + sd * r.w * .4;
          ctx.beginPath(); ctx.moveTo(a, y); ctx.lineTo(e, y); ctx.stroke();
          ctx.beginPath(); ctx.arc(e + sd * 6 * k, y, 6 * k, 0, TAU); ctx.stroke();
        });
        if (T.hashtag) pill(ctx, T.hashtag, cx, hx(r, .78), { size: 26 * k, bg: goldGrad(ctx, cx - r.w * .3, 0, cx + r.w * .3, 0), color: '#0a3324', fam: GROT, weight: 700, maxW: r.w * .8 });
      } },

    /* ---------- 3. GAMER RGB ---------- */
    { id: 'gamer-rgb', name: 'Gamer RGB', cat: 'tech', radius: 0, shapeBorder: '#00c7ff',
      bg(ctx) {
        const W = TK.W, H = TK.H, M = Math.max(W, H);
        ctx.fillStyle = '#07070d'; ctx.fillRect(0, 0, W, H);
        [[0, 0, '255,45,85'], [W, H * .55, '0,199,255'], [W * .1, H, '125,92,255']].forEach(([x, y, c]) => {
          ctx.fillStyle = radG(ctx, x, y, 0, M * .6, [[0, `rgba(${c},.3)`], [1, `rgba(${c},0)`]]); ctx.fillRect(0, 0, W, H);
        });
        ctx.strokeStyle = 'rgba(255,255,255,.045)'; ctx.lineWidth = 2; ctx.beginPath();
        for (let x = -H; x < W; x += 56) { ctx.moveTo(x, 0); ctx.lineTo(x + H, H); }
        ctx.stroke();
        const r = PB.rng(231); ctx.lineCap = 'round';
        for (let k = 0; k < 16; k++) {
          const x = r() * W, y = r() * H, len = 80 + r() * 160;
          ctx.strokeStyle = RGB[k % RGB.length]; ctx.globalAlpha = .45; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len * .707, y + len * .707); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .016, 5, 10), lw = clamp(b * .012, 3, 7);
        shadowOn(ctx, 'rgba(0,0,0,.6)', 30, 10); ctx.fillStyle = '#0b0b12'; ctx.fillRect(s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o); shadowOff(ctx);
        ctx.strokeStyle = rgbGrad(ctx, s.x, s.y, s.x + s.w, s.y + s.h); ctx.lineWidth = lw;
        shadowOn(ctx, 'rgba(0,199,255,.9)', 24); ctx.strokeRect(s.x - o * .5, s.y - o * .5, s.w + o, s.h + o);
        shadowOn(ctx, 'rgba(255,45,85,.8)', 24); ctx.strokeRect(s.x - o * .5, s.y - o * .5, s.w + o, s.h + o);
      },
      over(ctx, s, i) {
        const b = bmin(s), o = clamp(b * .016, 5, 10), q = o + clamp(b * .012, 3, 7), L = b * .14, c = b * .035, lw = clamp(b * .011, 3, 7);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = lw; ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
        shadowOn(ctx, 'rgba(0,199,255,.9)', lw * 3);
        [[s.x - q, s.y - q, 1, 1], [s.x + s.w + q, s.y - q, -1, 1], [s.x - q, s.y + s.h + q, 1, -1], [s.x + s.w + q, s.y + s.h + q, -1, -1]].forEach(([x, y, dx, dy]) => {
          ctx.beginPath(); ctx.moveTo(x, y + dy * L); ctx.lineTo(x, y + dy * c); ctx.lineTo(x + dx * c, y); ctx.lineTo(x + dx * L, y); ctx.stroke();
        });
        shadowOff(ctx);
        const fs = clamp(b * .04, 12, 34);
        text(ctx, 'PLAYER ' + (i + 1), s.x + b * .04, s.y + b * .04 + fs * .5, { size: fs, fam: ORB, weight: 800, color: '#fff', align: 'left', shadow: 'rgba(0,0,0,.8)', ls: .08 });
        const sw = b * .032, sh = b * .014, sy = s.y + b * .04 + fs * 1.25;
        for (let k = 0; k < 5; k++) {
          const x = s.x + b * .04 + k * sw * 1.2;
          ctx.fillStyle = k < 4 ? RGB[k + 2] : 'rgba(255,255,255,.35)';
          ctx.beginPath(); ctx.moveTo(x + sh * .5, sy); ctx.lineTo(x + sw + sh * .5, sy); ctx.lineTo(x + sw, sy + sh); ctx.lineTo(x, sy + sh); ctx.closePath(); ctx.fill();
        }
        text(ctx, 'FPS 240', s.x + s.w - b * .04, s.y + b * .04 + fs * .5, { size: fs * .8, fam: ORB, weight: 600, color: '#30d158', align: 'right', shadow: 'rgba(0,0,0,.8)' });
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2, cy = hx(r, .38);
        const [lw] = logoSize(T, r.w * .56, r.h * .44);
        brand(ctx, T, cx, cy, r.w * .56, r.h * .44, { fam: ORB, weight: 800, color: '#ffffff', glow: '#7d5cff', ls: .12 });
        ctx.strokeStyle = rgbGrad(ctx, r.x + r.w * .05, 0, r.x + r.w * .95, 0); ctx.lineWidth = Math.max(2, r.h * .025); ctx.lineJoin = 'miter';
        const g = r.h * .14, t = r.h * .1;
        [-1, 1].forEach(sd => {
          const inner = cx + sd * (lw / 2 + g), outer = cx + sd * r.w * .45;
          if (Math.abs(outer - cx) <= Math.abs(inner - cx) + t) return;
          ctx.beginPath(); ctx.moveTo(outer, cy + t); ctx.lineTo(outer - sd * t, cy); ctx.lineTo(inner, cy); ctx.lineTo(inner - sd * t * .6, cy - t * .6); ctx.stroke();
        });
        text(ctx, (T.title || '').toUpperCase(), cx, hx(r, .84), { size: r.h * .2, fam: ORB, weight: 800, color: rgbGrad(ctx, cx - r.w * .3, 0, cx + r.w * .3, 0), ls: .3, maxW: r.w * .8 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, T.footer, cx, hx(r, .24), { size: 34 * k, fam: ORB, weight: 600, color: '#fff', glow: 'rgba(125,92,255,.8)', maxW: r.w * .88 });
        ctx.save(); shadowOn(ctx, 'rgba(0,199,255,.8)', 12 * k);
        ctx.fillStyle = rgbGrad(ctx, cx - r.w * .25, 0, cx + r.w * .25, 0); ctx.fillRect(cx - r.w * .25, hx(r, .42), r.w * .5, 4 * k); ctx.restore();
        text(ctx, T.hashtag, cx, hx(r, .6), { size: 40 * k, fam: ORB, weight: 800, color: rgbGrad(ctx, cx - r.w * .32, 0, cx + r.w * .32, 0), maxW: r.w * .85, ls: .04 });
        text(ctx, T.date.toUpperCase(), cx, hx(r, .84), { size: 20 * k, fam: ORB, weight: 600, color: '#a9b0d6', ls: .18, maxW: r.w * .85 });
      } },

    /* ---------- 4. PIXEL 8-BIT ---------- */
    { id: 'pixel-8bit', name: 'Pixel 8-Bit', cat: 'tech', radius: 0, shapeBorder: '#ffd23f',
      bg(ctx) {
        const W = TK.W, H = TK.H, P = 6;
        ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#14163d'], [.6, '#262064'], [1, '#3b2a78']]); ctx.fillRect(0, 0, W, H);
        const r = PB.rng(241);
        for (let i = 0; i < 80; i++) {
          const x = Math.round(r() * W / P) * P, y = Math.round(r() * H * .94 / P) * P;
          if (r() > .78) sprite(ctx, SPR_PLUS, x, y, P, { W: 'rgba(255,255,255,.85)' });
          else { ctx.fillStyle = `rgba(255,255,255,${(.3 + r() * .5).toFixed(2)})`; ctx.fillRect(x, y, P, P); }
        }
        const cw = 12; ctx.fillStyle = '#1c1747';
        for (let x = 0, k = 0; x < W; x += cw, k++) {
          const h = Math.round((H * .035 + Math.sin(k * .21) * H * .012 + Math.sin(k * .07 + 1) * H * .01) / cw) * cw;
          ctx.fillRect(x, H - h, cw, h);
        }
      },
      panel(ctx, p) {
        const H = TK.H, s = 6, ins = 12;
        ctx.fillStyle = 'rgba(255,210,63,.5)';
        for (let x = p.x + ins; x < p.x + p.w - ins; x += s * 2) { ctx.fillRect(x, ins, s, s); ctx.fillRect(x, H - ins - s, s, s); }
        for (let y = ins + s * 2; y < H - ins - s; y += s * 2) { ctx.fillRect(p.x + ins, y, s, s); ctx.fillRect(p.x + p.w - ins - s, y, s, s); }
      },
      under(ctx, s) {
        const t = clamp(bmin(s) * .028, 8, 22), p = t / 3;
        notch(ctx, s.x - t + p, s.y - t + p, s.w + 2 * t, s.h + 2 * t, p, 'rgba(0,0,0,.45)');
        notch(ctx, s.x - t, s.y - t, s.w + 2 * t, s.h + 2 * t, p, '#000');
        notch(ctx, s.x - 2 * p, s.y - 2 * p, s.w + 4 * p, s.h + 4 * p, p, '#ffffff');
        ctx.fillStyle = '#000'; ctx.fillRect(s.x - p, s.y - p, s.w + 2 * p, s.h + 2 * p);
      },
      over(ctx, s, i) {
        const b = bmin(s), P = clamp(b * .009, 2.5, 7);
        for (let k = 0; k < 3; k++) sprite(ctx, SPR_HEART, s.x + 6 * P + k * 8 * P, s.y + 6 * P, P, PAL_HEART);
        pxText(ctx, 'SCORE ' + String(1200 * (i + 1)).padStart(6, '0'), s.x + s.w - 4 * P, s.y + 6 * P, { size: 5.5 * P, color: '#fff', shadow: '#000', align: 'right', maxW: s.w * .5 });
      },
      stickers(ctx, s, i) {
        const b = bmin(s), P = clamp(b * .014, 3, 12);
        if (i % 2 === 0) {
          sprite(ctx, SPR_COIN, s.x + s.w - 2 * P, s.y + s.h - 2 * P, P, PAL_COIN);
          pxText(ctx, '+100', s.x + s.w - 7 * P, s.y + s.h - 9 * P, { size: 5 * P, color: '#ffd23f', shadow: '#000', align: 'right' });
        } else {
          sprite(ctx, SPR_STAR, s.x + 2 * P, s.y + s.h - P, P, { Y: '#000' });
          sprite(ctx, SPR_STAR, s.x + P, s.y + s.h - 2 * P, P, { Y: '#ffd23f' });
        }
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2, sz = r.h * .16, lx = r.x + r.w * .15, rx = r.x + r.w * .85, cw = r.w * .22;
        brand(ctx, T, cx, hx(r, .38), r.w * .4, r.h * .42, { fam: MONO, weight: 700, color: '#fff4c2' });
        const d = new Date(), sc = String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '00';
        pxText(ctx, 'PLAYER 1', lx, hx(r, .28), { size: sz, color: '#ff3b5c', shadow: '#000', maxW: cw });
        pxText(ctx, sc, lx, hx(r, .54), { size: sz, color: '#fff', shadow: '#000', maxW: cw });
        pxText(ctx, 'HIGH SCORE', rx, hx(r, .28), { size: sz, color: '#ff3b5c', shadow: '#000', maxW: cw });
        pxText(ctx, '999999', rx, hx(r, .54), { size: sz, color: '#fff', shadow: '#000', maxW: cw });
        pxText(ctx, T.title, cx, hx(r, .85), { size: r.h * .17, color: '#ffd23f', shadow: '#b5121b', maxW: r.w * .8 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        pxText(ctx, T.footer, cx, hx(r, .22), { size: 30 * k, color: '#ffd23f', shadow: '#000', maxW: r.w * .84 });
        if (T.hashtag) {
          const hs = 22 * k, str = pxPrep(T.hashtag), p = pxScale(str, hs, r.w * .62), tw = (6 * str.length - 1) * p;
          const bw = tw + p * 10, bh = p * 15, bx = cx - bw / 2, by = hx(r, .5) - bh / 2, n = p * 2;
          notch(ctx, bx + n, by + n, bw, bh, n, 'rgba(0,0,0,.45)');
          notch(ctx, bx, by, bw, bh, n, '#000'); notch(ctx, bx + n, by + n, bw - 2 * n, bh - 2 * n, n, '#ff3b5c');
          pxText(ctx, str, cx, hx(r, .5), { size: hs, color: '#fff', maxW: r.w * .62 });
          const HP = clamp(p * 1.1, 2.5, 7);
          sprite(ctx, SPR_HEART, bx - HP * 6, hx(r, .5), HP, PAL_HEART);
          sprite(ctx, SPR_COIN, bx + bw + HP * 6, hx(r, .5), HP, PAL_COIN);
        }
        pxText(ctx, ymd() + '  INSERT COIN', cx, hx(r, .78), { size: 18 * k, color: '#fff', shadow: '#000', maxW: r.w * .8 });
      } },

    /* ---------- 5. CYBER HOLOGRAM ---------- */
    { id: 'cyber-holo', name: 'Cyber Hologram', cat: 'tech', radius: 2, shapeBorder: '#7fefff',
      bg(ctx) {
        const W = TK.W, H = TK.H, hy = H * .8, vx = W / 2;
        ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#020817'], [.5, '#06143a'], [1, '#030a22']]); ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = radG(ctx, W / 2, H * .45, 0, Math.max(W, H) * .7, [[0, 'rgba(0,229,255,.13)'], [1, 'rgba(0,229,255,0)']]); ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(0,229,255,.07)'; ctx.lineWidth = 1.5; ctx.beginPath();
        for (let x = 30; x < W; x += 60) { ctx.moveTo(x, 0); ctx.lineTo(x, hy); }
        for (let y = 30; y < hy; y += 60) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
        ctx.stroke();
        ctx.strokeStyle = 'rgba(0,229,255,.18)'; ctx.lineWidth = 2; ctx.beginPath();
        for (let k = -12; k <= 12; k++) { ctx.moveTo(vx + k * W * .02, hy); ctx.lineTo(vx + k * W * .16, H); }
        for (let k = 0; k < 10; k++) { const y = hy + Math.pow(k / 9, 1.7) * (H - hy); ctx.moveTo(0, y); ctx.lineTo(W, y); }
        ctx.stroke();
        const r = PB.rng(251);
        for (let k = 0; k < 40; k++) {
          const x = r() * W, y = r() * H, d = 3 + r() * 6;
          ctx.fillStyle = r() > .85 ? 'rgba(255,61,242,.55)' : `rgba(0,229,255,${(.25 + r() * .4).toFixed(2)})`;
          ctx.beginPath(); ctx.moveTo(x, y - d); ctx.lineTo(x + d, y); ctx.lineTo(x, y + d); ctx.lineTo(x - d, y); ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 2);
      },
      under(ctx, s) {
        const o = clamp(bmin(s) * .018, 5, 14);
        shadowOn(ctx, 'rgba(0,229,255,.35)', 30); ctx.fillStyle = 'rgba(4,20,48,.92)'; ctx.fillRect(s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o); shadowOff(ctx);
        ctx.strokeStyle = 'rgba(0,229,255,.55)'; ctx.lineWidth = 2; ctx.strokeRect(s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o);
      },
      over(ctx, s, i) {
        const b = bmin(s), o = clamp(b * .018, 5, 14), q = o + 2, L = b * .12, lw = clamp(b * .01, 3, 6);
        ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = lw; ctx.lineCap = 'square';
        shadowOn(ctx, 'rgba(0,229,255,.9)', lw * 3);
        [[s.x - q, s.y - q, 1, 1], [s.x + s.w + q, s.y - q, -1, 1], [s.x - q, s.y + s.h + q, 1, -1], [s.x + s.w + q, s.y + s.h + q, -1, -1]].forEach(([x, y, dx, dy]) => {
          ctx.beginPath(); ctx.moveTo(x + dx * L, y); ctx.lineTo(x, y); ctx.lineTo(x, y + dy * L); ctx.stroke();
          ctx.fillStyle = '#e6fdff'; ctx.fillRect(x + dx * lw * 2 - lw / 2, y + dy * lw * 2 - lw / 2, lw, lw);
        });
        shadowOff(ctx);
        const fs = clamp(b * .03, 11, 24);
        text(ctx, 'ID:0' + (i + 1) + ' // SCAN OK', s.x + b * .04, s.y + b * .04 + fs * .5, { size: fs, fam: ORB, weight: 600, color: '#bff8ff', align: 'left', shadow: 'rgba(0,0,0,.85)', ls: .1 });
        const rx = s.x + s.w - b * .08, ry = s.y + s.h - b * .08;
        ctx.lineWidth = Math.max(2, b * .006); ctx.lineCap = 'round';
        [[b * .05, 0, 4.2, 'rgba(0,229,255,.85)'], [b * .035, 1.2, 5.6, 'rgba(255,61,242,.75)'], [b * .02, 2.5, 4.6, 'rgba(230,253,255,.85)']].forEach(([rad, a0, a1, c]) => {
          ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(rx, ry, rad, a0, a1); ctx.stroke();
        });
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2, cy = hx(r, .4);
        const [lw] = logoSize(T, r.w * .56, r.h * .42);
        brand(ctx, T, cx, cy, r.w * .56, r.h * .42, { fam: ORB, weight: 800, color: '#e6fdff', glow: '#00e5ff', ls: .12 });
        ctx.strokeStyle = 'rgba(0,229,255,.75)'; ctx.fillStyle = '#00e5ff'; ctx.lineWidth = 2;
        [-1, 1].forEach(sd => {
          const a = cx + sd * (lw / 2 + r.h * .15), e = cx + sd * r.w * .44;
          if (Math.abs(e - cx) <= Math.abs(a - cx)) return;
          ctx.beginPath(); ctx.moveTo(a, cy); ctx.lineTo(e, cy); ctx.stroke();
          for (let t = 1; t < 4; t++) { const x = a + (e - a) * t / 4; ctx.fillRect(x - 1, cy - r.h * .05, 2, r.h * .1); }
          const d = r.h * .045; ctx.beginPath(); ctx.moveTo(e, cy - d); ctx.lineTo(e + sd * d, cy); ctx.lineTo(e, cy + d); ctx.lineTo(e - sd * d, cy); ctx.closePath(); ctx.fill();
        });
        text(ctx, '[ ' + (T.title || '').toUpperCase() + ' ]', cx, hx(r, .84), { size: r.h * .17, fam: ORB, weight: 600, color: '#00e5ff', glow: 'rgba(0,229,255,.6)', ls: .3, maxW: r.w * .8 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, T.footer, cx, hx(r, .24), { size: 38 * k, fam: GROT, weight: 700, color: '#ffffff', glow: 'rgba(0,229,255,.7)', maxW: r.w * .86 });
        if (T.hashtag) {
          const sz = fitSize(ctx, T.hashtag, 32 * k, 800, ORB, r.w * .66, .05), tw = measure(ctx, T.hashtag, sz, 800, ORB, .05);
          const y = hx(r, .54), bw = tw + 40 * k, bh = sz * 1.9, L = 14 * k;
          text(ctx, T.hashtag, cx, y, { size: sz, fam: ORB, weight: 800, color: '#00e5ff', glow: '#00e5ff', ls: .05 });
          ctx.strokeStyle = '#7fefff'; ctx.lineWidth = Math.max(2, 3 * k);
          [[cx - bw / 2, y - bh / 2, 1, 1], [cx + bw / 2, y - bh / 2, -1, 1], [cx - bw / 2, y + bh / 2, 1, -1], [cx + bw / 2, y + bh / 2, -1, -1]].forEach(([x, yy, dx, dy]) => {
            ctx.beginPath(); ctx.moveTo(x + dx * L, yy); ctx.lineTo(x, yy); ctx.lineTo(x, yy + dy * L); ctx.stroke();
          });
        }
        text(ctx, T.date.toUpperCase(), cx, hx(r, .84), { size: 20 * k, fam: ORB, weight: 600, color: '#7fdcff', ls: .25, maxW: r.w * .8 });
      } },

    /* ---------- 6. KOMPUTER RETRO ---------- */
    { id: 'retro-pc', name: 'Komputer Retro', cat: 'tech', radius: 8, shapeBorder: '#e3d8bd',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = '#f3ead6'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(38,70,83,.08)';
        for (let y = 36; y < H; y += 72) for (let x = 36; x < W; x += 72) { ctx.fillRect(x - 1, y - 6, 2, 12); ctx.fillRect(x - 6, y - 1, 12, 2); }
        const r = PB.rng(261), cols = ['#2a9d8f', '#e76f51', '#e9c46a', '#264653'];
        for (let k = 0; k < 22; k++) {
          const x = r() * W, y = r() * H, s = 18 + r() * 34, c = cols[k % 4], t = k % 4;
          ctx.save(); ctx.translate(x, y); ctx.rotate(r() * TAU); ctx.globalAlpha = .55;
          if (t === 0) { ctx.strokeStyle = c; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, -s / 2); ctx.lineTo(s / 2, s / 2); ctx.lineTo(-s / 2, s / 2); ctx.closePath(); ctx.stroke(); }
          else if (t === 1) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, s * .32, 0, TAU); ctx.fill(); }
          else if (t === 2) { ctx.restore(); squiggle(ctx, x, y, s * 2, s * .18, c, 5, r() * TAU); continue; }
          else { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, s * .4, 0, Math.PI); ctx.closePath(); ctx.fill(); }
          ctx.restore();
        }
      },
      under(ctx, s) {
        const t = clamp(bmin(s) * .03, 8, 32);
        shadowOn(ctx, 'rgba(80,60,30,.35)', 24, 10);
        ctx.fillStyle = lin(ctx, 0, s.y - t, 0, s.y + s.h + t, [[0, '#ece2c6'], [1, '#d3c5a0']]);
        rr(ctx, s.x - t, s.y - t, s.w + 2 * t, s.h + 2 * t, t * .9); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(1.5, t * .12);
        rr(ctx, s.x - t * .85, s.y - t * .85, s.w + t * 1.7, s.h + t * 1.7, t * .75); ctx.stroke();
        ctx.fillStyle = '#2b2b2b'; rr(ctx, s.x - t * .3, s.y - t * .3, s.w + t * .6, s.h + t * .6, 8 + t * .3); ctx.fill();
        const ly = s.y + s.h + t * .65;
        ctx.fillStyle = '#43d17a'; ctx.beginPath(); ctx.arc(s.x + s.w - t * 1.2, ly, t * .16, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(90,75,45,.45)';
        for (let k = 0; k < 4; k++) ctx.fillRect(s.x + t * (.9 + k * .55), ly - t * .06, t * .35, t * .12);
      },
      over(ctx, s) {
        const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
        rr(ctx, s.x, s.y, s.w, s.h, 8); ctx.clip();
        ctx.fillStyle = radG(ctx, cx, cy, bmin(s) * .4, Math.hypot(s.w, s.h) * .62, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(20,15,5,.3)']]); ctx.fillRect(s.x, s.y, s.w, s.h);
        ctx.fillStyle = lin(ctx, s.x, s.y, s.x + s.w * .4, s.y + s.h * .4, [[0, 'rgba(255,255,255,.18)'], [1, 'rgba(255,255,255,0)']]);
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + s.w * .55, s.y); ctx.lineTo(s.x, s.y + s.h * .4); ctx.closePath(); ctx.fill();
      },
      stickers(ctx, s, i) {
        const b = bmin(s), body = ['#264653', '#e76f51', '#2a9d8f', '#e9c46a'][i % 4];
        if (i % 2 === 0) {
          floppy(ctx, s.x + s.w - b * .04, s.y + b * .04, b * .15, .18, body);
          cursorArrow(ctx, s.x + b * .05, s.y + s.h - b * .17, b * .13, -.1);
        } else {
          floppy(ctx, s.x + b * .04, s.y + s.h - b * .04, b * .15, -.2, body);
          pill(ctx, 'senyum.exe', s.x + s.w - b * .16, s.y + b * .045, { size: b * .04, bg: '#fffaf0', color: '#264653', border: '#264653', fam: MONO, weight: 700, square: true, rot: .04, maxW: b * .5 });
        }
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .38), r.w * .52, r.h * .44, { fam: GROT, weight: 700, color: '#264653' });
        if (T.title) pill(ctx, T.title.toUpperCase(), cx, hx(r, .84), { size: r.h * .14, bg: '#264653', color: '#f3ead6', fam: GROT, weight: 700, square: true, maxW: r.w * .56 });
        floppy(ctx, r.x + r.w * .12, hx(r, .5), r.h * .4, -.15, '#e76f51');
        cursorArrow(ctx, r.x + r.w * .86, hx(r, .3), r.h * .42, -.15);
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, T.footer, cx, hx(r, .2), { size: 38 * k, fam: GROT, weight: 700, color: '#264653', maxW: r.w * .86 });
        const bw = r.w * .56, bh = 26 * k, bx = cx - bw / 2, by = hx(r, .45) - bh / 2, pad = bh * .2, n = 12, segW = (bw - pad * 2) / n;
        ctx.fillStyle = '#fffaf0'; rr(ctx, bx, by, bw, bh, 4); ctx.fill();
        ctx.lineWidth = Math.max(2, 3 * k); ctx.strokeStyle = '#264653'; ctx.stroke();
        ctx.fillStyle = '#2a9d8f';
        for (let j = 0; j < n - 1; j++) ctx.fillRect(bx + pad + j * segW + 1.5, by + pad, segW - 3, bh - pad * 2);
        text(ctx, 'Menyimpan kenangan... 99%', cx, hx(r, .63), { size: 17 * k, fam: MONO, weight: 700, color: '#2a9d8f', maxW: r.w * .8 });
        text(ctx, join([T.date, T.hashtag], '  ·  '), cx, hx(r, .84), { size: 21 * k, fam: GROT, weight: 700, color: '#e76f51', maxW: r.w * .86 });
      } },

    /* ---------- 7. HAPPY NEW YEAR EMAS ---------- */
    { id: 'ny-gold', name: 'Happy New Year Emas', cat: 'tahunbaru', radius: 0, shapeBorder: '#d4af37',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = '#0b0a08'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = radG(ctx, W / 2, H * .4, 0, Math.max(W, H) * .8, [[0, 'rgba(120,90,30,.38)'], [1, 'rgba(120,90,30,0)']]); ctx.fillRect(0, 0, W, H);
        const r = PB.rng(271), golds = ['#f7e08a', '#d4af37', '#fff4c8', '#b8862b'];
        for (let k = 0; k < 220; k++) {
          ctx.globalAlpha = .3 + r() * .6; ctx.fillStyle = golds[k % 4];
          ctx.beginPath(); ctx.arc(r() * W, Math.pow(r(), 1.6) * H, 1 + r() * 2.8, 0, TAU); ctx.fill();
        }
        for (let k = 0; k < 40; k++) {
          ctx.globalAlpha = .5 + r() * .4; ctx.fillStyle = golds[k % 4];
          ctx.save(); ctx.translate(r() * W, Math.pow(r(), 1.3) * H); ctx.rotate(r() * Math.PI); ctx.fillRect(-3, -9, 6, 18); ctx.restore();
        }
        ctx.globalAlpha = 1;
        for (let k = 0; k < 14; k++) star(ctx, r() * W, r() * H, 8 + r() * 16, 'rgba(255,240,190,.8)');
      },
      panel(ctx, p) {
        const H = TK.H, ins = 18;
        ctx.strokeStyle = goldGrad(ctx, p.x, 0, p.x + p.w, H); ctx.lineWidth = 2.5; ctx.strokeRect(p.x + ins, ins, p.w - ins * 2, H - ins * 2);
        ctx.fillStyle = '#d4af37';
        [[p.x + ins, ins], [p.x + p.w - ins, ins], [p.x + ins, H - ins], [p.x + p.w - ins, H - ins]].forEach(([x, y]) => {
          ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x + 8, y); ctx.lineTo(x, y + 8); ctx.lineTo(x - 8, y); ctx.closePath(); ctx.fill();
        });
      },
      under(ctx, s) {
        const o = clamp(bmin(s) * .017, 6, 10), gg = goldGrad(ctx, s.x - o, s.y - o, s.x + s.w + o, s.y + s.h + o);
        shadowOn(ctx, 'rgba(0,0,0,.6)', 30, 10); ctx.fillStyle = gg; ctx.fillRect(s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o); shadowOff(ctx);
        ctx.fillStyle = '#0b0a08'; ctx.fillRect(s.x - o * .55, s.y - o * .55, s.w + o * 1.1, s.h + o * 1.1);
        ctx.fillStyle = gg; ctx.fillRect(s.x - o * .25, s.y - o * .25, s.w + o * .5, s.h + o * .5);
      },
      stickers(ctx, s, i) {
        const b = bmin(s);
        if (i % 2 === 0) {
          clinkGlasses(ctx, s.x + b * .08, s.y + s.h - b * .12, b * .24);
          star(ctx, s.x + s.w - b * .02, s.y + s.h - b * .03, b * .045, '#fff4c8');
        } else {
          star(ctx, s.x + s.w - b * .04, s.y + b * .05, b * .075, '#f7e08a');
          star(ctx, s.x + s.w - b * .13, s.y + b * .01, b * .035, '#fff4c8');
          star(ctx, s.x + b * .03, s.y + s.h - b * .04, b * .05, '#f7e08a');
        }
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .25), r.w * .44, r.h * .34, { fam: PLAY, weight: 800, color: goldGrad(ctx, cx - r.w * .2, 0, cx + r.w * .2, 0) });
        const sz = text(ctx, 'HAPPY NEW YEAR', cx, hx(r, .72), { size: r.h * .42, fam: BEBAS, weight: 400, color: goldGrad(ctx, r.x + r.w * .15, 0, r.x + r.w * .85, 0), ls: .12, maxW: r.w * .78, shadow: 'rgba(0,0,0,.5)' });
        const tw = measure(ctx, 'HAPPY NEW YEAR', sz, 400, BEBAS, .12);
        [-1, 1].forEach(sd => { const x = cx + sd * (tw / 2 + sz * .45); if (Math.abs(x - cx) < r.w * .47) star(ctx, x, hx(r, .7), sz * .22, '#f7e08a'); });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), yr = String(nyYear()), ys = Math.min(r.h * .55, r.w * .3, 220);
        text(ctx, yr, cx, hx(r, .3), { size: ys, fam: BEBAS, weight: 400, color: goldGrad(ctx, cx - ys, 0, cx + ys, 0), ls: .08, shadow: 'rgba(0,0,0,.6)', maxW: r.w * .8 });
        text(ctx, T.footer, cx, hx(r, .67), { size: 34 * k, fam: PLAY, weight: '600 italic', color: '#f3e3b0', maxW: r.w * .84 });
        text(ctx, join([T.date, T.hashtag], '  ◆  ').toUpperCase(), cx, hx(r, .88), { size: 20 * k, fam: POP, weight: 600, color: '#c9a85a', ls: .2, maxW: r.w * .86 });
      } },

    /* ---------- 8. KEMBANG API ---------- */
    { id: 'ny-fireworks', name: 'Kembang Api', cat: 'tahunbaru', radius: 16, shapeBorder: '#ffffff',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#03061a'], [.55, '#0b1240'], [1, '#25124a']]); ctx.fillRect(0, 0, W, H);
        const r = PB.rng(281);
        for (let k = 0; k < 130; k++) { ctx.fillStyle = `rgba(255,255,255,${(.25 + r() * .6).toFixed(2)})`; ctx.beginPath(); ctx.arc(r() * W, r() * H * .85, .8 + r() * 1.8, 0, TAU); ctx.fill(); }
        ctx.fillStyle = '#060a20';
        let x = 0;
        while (x < W) {
          const w = 40 + r() * 80, h = H * (.025 + r() * .05);
          ctx.fillRect(x, H - h, w + 1, h);
          ctx.fillStyle = 'rgba(255,214,120,.55)';
          for (let j = 0; j < 3; j++) if (r() > .4) ctx.fillRect(x + 8 + r() * (w - 20), H - h + 10 + r() * (h - 20), 5, 7);
          ctx.fillStyle = '#060a20'; x += w;
        }
      },
      panel(ctx, p) {
        const hb = p.header.y + p.header.h, R = p.w * .14, f = p.footer;
        const C = ['255,92,138', '255,200,87', '98,224,255', '167,139,250', '120,255,170'];
        [[p.x + p.w * .1, hb * .45, R, 0], [p.x + p.w * .9, hb * .6, R * .8, 1], [p.x + p.w * .08, p.h * .55, R * .9, 2],
          [p.x + p.w * .92, p.h * .35, R * .85, 3], [p.x + p.w * .1, f.y + f.h * .5, R * .7, 4], [p.x + p.w * .9, f.y + f.h * .25, R * .6, 2]]
          .forEach(([x, y, rad, c], k) => burst(ctx, x, y, rad, C[c], 290 + k));
      },
      under(ctx, s) {
        const o = clamp(bmin(s) * .022, 7, 12);
        shadowOn(ctx, 'rgba(255,120,200,.4)', 36); ctx.fillStyle = '#ffffff'; rr(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 16 + o); ctx.fill(); shadowOff(ctx);
      },
      stickers(ctx, s, i) {
        const b = bmin(s);
        if (i % 2 === 0) { sparkle(ctx, s.x + s.w - b * .05, s.y + b * .05, b * .08, '#ffd36e', '#fff'); sparkle(ctx, s.x + s.w - b * .15, s.y + b * .01, b * .04, '#ff8fb8', '#fff'); }
        else { sparkle(ctx, s.x + b * .05, s.y + s.h - b * .05, b * .08, '#62e0ff', '#fff'); sparkle(ctx, s.x + b * .15, s.y + s.h - b * .01, b * .04, '#ffd36e', '#fff'); }
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .32), r.w * .5, r.h * .38, { weight: 800, color: '#ffffff', glow: 'rgba(255,200,87,.6)' });
        text(ctx, 'Selamat Tahun Baru', cx, hx(r, .78), { size: r.h * .26, fam: PACI, weight: 400, color: '#ffd36e', maxW: r.w * .66, glow: 'rgba(255,150,60,.6)' });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), yr = String(nyYear()), ys = Math.min(r.h * .55, r.w * .3, 220);
        const g = lin(ctx, cx - ys, 0, cx + ys, 0, [[0, '#ff5c8a'], [.35, '#ffc857'], [.7, '#62e0ff'], [1, '#a78bfa']]);
        text(ctx, yr, cx, hx(r, .3), { size: ys, fam: BEBAS, weight: 400, color: g, ls: .06, glow: 'rgba(255,255,255,.35)', maxW: r.w * .8 });
        text(ctx, T.footer, cx, hx(r, .67), { size: 34 * k, fam: POP, weight: 600, color: '#ffffff', maxW: r.w * .86 });
        text(ctx, join([T.date, T.hashtag], '  ✦  '), cx, hx(r, .88), { size: 21 * k, fam: POP, weight: 600, color: '#b9c3ff', ls: .06, maxW: r.w * .88 });
      } },

    /* ---------- 9. COUNTDOWN 00:00 ---------- */
    { id: 'ny-countdown', name: 'Countdown 00:00', cat: 'tahunbaru', radius: 14, shapeBorder: '#e4e6ea',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = lin(ctx, 0, 0, W, H, [[0, '#fbf7f0'], [.5, '#f1e7d6'], [1, '#e6dac6']]); ctx.fillRect(0, 0, W, H);
        [[W * .95, H * .06, W * .34], [W * .04, H * .95, W * .3]].forEach(([x, y, R]) => {
          ctx.strokeStyle = 'rgba(140,120,90,.18)'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, R * .88, 0, TAU); ctx.stroke();
          ctx.beginPath();
          for (let k = 0; k < 60; k++) { const a = k / 60 * TAU, r0 = R * (k % 5 ? .95 : .9); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); }
          ctx.stroke();
        });
        const r = PB.rng(301), cols = ['#c9ccd3', '#d8b98a', '#b7a27e', '#e9cfc4', '#9aa0aa'], rib = ['#d8b98a', '#e7b8ae', '#b9bec7', '#c49a5a'];
        const M = Math.min(W, H);
        [[0, 0, .9], [W, 0, Math.PI - .9], [0, H, -.9], [W, H, Math.PI + .9]].forEach(([x, y, a], c) => {
          for (let j = 0; j < 3; j++) {
            const x0 = x + (r() - .5) * 120, y0 = y + (r() - .5) * 120, len = M * (.3 + r() * .2), an = a + (r() - .5) * .7, amp = 22 + r() * 16, wv = 1.6 + r() * 1.2, lw = 14 + r() * 8;
            ctx.save(); shadowOn(ctx, 'rgba(90,70,40,.18)', 10, 4);
            streamer(ctx, x0, y0, len, an, amp, wv, lw, rib[(c + j) % 4]); ctx.restore();
            streamer(ctx, x0, y0, len, an, amp, wv, lw * .28, 'rgba(255,255,255,.55)');
          }
        });
        for (let k = 0; k < 90; k++) { ctx.fillStyle = cols[k % 5]; ctx.globalAlpha = .5 + r() * .5; ctx.beginPath(); ctx.arc(r() * W, r() * H, 2 + r() * 4, 0, TAU); ctx.fill(); }
        ctx.globalAlpha = 1;
      },
      under(ctx, s) {
        const o = clamp(bmin(s) * .018, 6, 12);
        shadowOn(ctx, 'rgba(90,70,40,.28)', 30, 12); ctx.fillStyle = silverGrad(ctx, s.x, s.y, s.x + s.w, s.y + s.h);
        rr(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 14 + o); ctx.fill(); shadowOff(ctx);
        ctx.fillStyle = '#fffdf8'; rr(ctx, s.x - o * .45, s.y - o * .45, s.w + o * .9, s.h + o * .9, 14 + o * .45); ctx.fill();
      },
      stickers(ctx, s, i) {
        const b = bmin(s);
        if (i % 2 === 0) clockFace(ctx, s.x + s.w - b * .06, s.y + b * .06, b * .085);
        else { sparkle(ctx, s.x + s.w - b * .05, s.y + b * .05, b * .08, '#d8b98a', '#fff'); sparkle(ctx, s.x + s.w - b * .15, s.y + b * .01, b * .04, '#c9ccd3', '#fff'); }
        starShape(ctx, s.x + b * .05, s.y + s.h - b * .05, b * .045, silverGrad(ctx, s.x, s.y + s.h - b * .1, s.x + b * .1, s.y + s.h), '#fff', .2);
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .36), r.w * .5, r.h * .42, { fam: GROT, weight: 700, color: '#3b3a40' });
        text(ctx, 'COUNTDOWN  ·  ' + nyYear(), cx, hx(r, .82), { size: r.h * .16, fam: GROT, weight: 700, color: '#8d7a5c', ls: .35, maxW: r.w * .8 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), str = '00:00';
        let ds = Math.min(r.h * .3, r.w * .13, 110);
        ds = Math.min(ds, ds * r.w * .55 / seg7(null, str, 0, 0, ds));
        const w = seg7(null, str, 0, 0, ds), pw = w + ds * .9, ph = ds * 1.45, py = hx(r, .27);
        shadowOn(ctx, 'rgba(60,45,20,.35)', ds * .3, ds * .08);
        ctx.fillStyle = lin(ctx, 0, py - ph / 2, 0, py + ph / 2, [[0, '#2f2e35'], [1, '#1d1c22']]); rr(ctx, cx - pw / 2, py - ph / 2, pw, ph, ph * .22); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = silverGrad(ctx, cx - pw / 2, py - ph / 2, cx + pw / 2, py + ph / 2); ctx.lineWidth = Math.max(2, ds * .06); ctx.stroke();
        seg7(ctx, str, cx, py, ds * .92, '#f3d9a4', 'rgba(243,190,110,.85)');
        text(ctx, T.footer, cx, hx(r, .62), { size: 36 * k, fam: PLAY, weight: '600 italic', color: '#3b3a40', maxW: r.w * .86 });
        text(ctx, join([T.date, T.hashtag], '  ·  ').toUpperCase(), cx, hx(r, .84), { size: 20 * k, fam: POP, weight: 600, color: '#8d7a5c', ls: .2, maxW: r.w * .88 });
      } },

    /* ---------- 10. PESTA TAHUN BARU ---------- */
    { id: 'ny-party', name: 'Pesta Tahun Baru', cat: 'tahunbaru', radius: 22, shapeBorder: '#ffffff',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = lin(ctx, 0, 0, W, H, [[0, '#f6ecff'], [.5, '#ffeef3'], [1, '#e8fbf5']]); ctx.fillRect(0, 0, W, H);
        const r = PB.rng(311), cols = ['#f7b2c8', '#b9a7ff', '#9ee0d0', '#ffd98e', '#c0c7d6', '#ffb59a'];
        for (let k = 0; k < 170; k++) {
          const c = cols[k % cols.length], sz = 6 + r() * 10, t = r();
          ctx.save(); ctx.translate(r() * W, r() * H); ctx.rotate(r() * Math.PI); ctx.fillStyle = c;
          if (t < .45) { ctx.fillRect(-sz, -sz * .35, sz * 2, sz * .7); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-sz, -sz * .35, sz * 2, sz * .18); }
          else if (t < .8) { ctx.beginPath(); ctx.arc(0, 0, sz * .45, 0, TAU); ctx.fill(); }
          else { ctx.beginPath(); ctx.moveTo(0, -sz * .6); ctx.lineTo(sz * .55, sz * .4); ctx.lineTo(-sz * .55, sz * .4); ctx.closePath(); ctx.fill(); }
          ctx.restore();
        }
        for (let k = 0; k < 10; k++) squiggle(ctx, r() * W, r() * H, 70 + r() * 60, 8, cols[k % cols.length], 5, r() * TAU);
      },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .026, 7, 16);
        shadowOn(ctx, 'rgba(150,110,200,.28)', 30, 12); ctx.fillStyle = '#ffffff'; rr(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 22 + o); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = lin(ctx, s.x, s.y, s.x + s.w, s.y + s.h, [[0, '#f7a8c8'], [.33, '#b9a7ff'], [.66, '#8fe0cf'], [1, '#ffd98e']]);
        ctx.lineWidth = clamp(b * .008, 2.5, 5); rr(ctx, s.x - o * .5, s.y - o * .5, s.w + o, s.h + o, 22 + o * .5); ctx.stroke();
      },
      stickers(ctx, s, i) {
        const b = bmin(s), r = PB.rng(500 + i);
        if (i % 2 === 0) partyHat(ctx, s.x + b * .07, s.y + b * .03, b * .2, -.45, '#b9a7ff', '#ffd98e');
        else partyHat(ctx, s.x + s.w - b * .07, s.y + b * .03, b * .2, .45, '#f7a8c8', '#9ee0d0');
        sparkle(ctx, s.x + s.w - b * .05, s.y + s.h - b * .06, b * .07, '#ffd98e', '#fff');
        ['#f7a8c8', '#9ee0d0', '#b9a7ff'].forEach(c => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(s.x + s.w - b * (.1 + r() * .1), s.y + s.h - b * (.01 + r() * .12), b * .014, 0, TAU); ctx.fill(); });
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .36), r.w * .5, r.h * .42, { fam: FRED, weight: 700, color: '#5b3f86' });
        text(ctx, 'Happy New Year!', cx, hx(r, .8), { size: r.h * .27, fam: PACI, weight: 400, color: '#9c6ff0', maxW: r.w * .64 });
        sparkle(ctx, r.x + r.w * .1, hx(r, .42), r.h * .13, '#ffd98e', '#fff');
        sparkle(ctx, r.x + r.w * .9, hx(r, .55), r.h * .1, '#f7a8c8', '#fff');
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), yr = String(nyYear()), bs = Math.min(r.h * .38, r.w * .13, 130), by = hx(r, .28);
        const C = [['#ffd6e7', '#f08bb4'], ['#d9ceff', '#9c86f0'], ['#c9f3e6', '#5cc9a7'], ['#ffe7b8', '#e8b04a'], ['#e6e9ef', '#9aa3b5']];
        for (let j = 0; j < yr.length; j++) balloon(ctx, cx + (j - (yr.length - 1) / 2) * bs * .92, by + (j % 2 ? bs * .1 : -bs * .06), bs, C[j % C.length], yr[j]);
        text(ctx, T.footer, cx, hx(r, .68), { size: 34 * k, fam: FRED, weight: 700, color: '#6b4fb3', maxW: r.w * .86 });
        text(ctx, join([T.date, T.hashtag], '  ·  '), cx, hx(r, .88), { size: 20 * k, fam: FRED, weight: 600, color: '#a08cc8', ls: .04, maxW: r.w * .88 });
      } },

    /* ---------- 11. IMLEK ---------- */
    { id: 'imlek', name: 'Imlek', cat: 'tahunbaru', radius: 6, shapeBorder: '#e8b64c',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = radG(ctx, W / 2, H * .45, 0, Math.hypot(W, H) * .6, [[0, '#d41f2c'], [.6, '#a90f1c'], [1, '#6e0710']]); ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255,205,110,.11)'; ctx.lineWidth = 4;
        for (let y = 0, row = 0; y < H + 130; y += 130, row++) for (let x = (row % 2) * 65; x < W + 130; x += 130) {
          ctx.beginPath(); ctx.arc(x, y, 30, 0, TAU); ctx.stroke(); ctx.strokeRect(x - 9, y - 9, 18, 18);
        }
        const r = PB.rng(321);
        for (let k = 0; k < 70; k++) { ctx.fillStyle = `rgba(255,215,120,${(.25 + r() * .5).toFixed(2)})`; ctx.beginPath(); ctx.arc(r() * W, r() * H, 1.5 + r() * 3, 0, TAU); ctx.fill(); }
      },
      panel(ctx, p) {
        const H_ = (p.header.y + p.header.h) * .95;
        lantern(ctx, p.x + p.w * .09, 0, H_);
        lantern(ctx, p.x + p.w * .91, 0, H_);
      },
      under(ctx, s) {
        const o = clamp(bmin(s) * .022, 7, 13), gg = goldGrad(ctx, s.x - o, s.y - o, s.x + s.w + o, s.y + s.h + o);
        shadowOn(ctx, 'rgba(60,0,0,.5)', 30, 12); ctx.fillStyle = gg; rr(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 6 + o); ctx.fill(); shadowOff(ctx);
        ctx.fillStyle = '#9e0f1a'; rr(ctx, s.x - o * .55, s.y - o * .55, s.w + o * 1.1, s.h + o * 1.1, 6 + o * .55); ctx.fill();
        ctx.fillStyle = gg; rr(ctx, s.x - o * .25, s.y - o * .25, s.w + o * .5, s.h + o * .5, 6 + o * .25); ctx.fill();
      },
      stickers(ctx, s, i) {
        const b = bmin(s);
        if (i % 2 === 0) {
          plumBranch(ctx, s.x - b * .03, s.y + b * .1, b * .34, -.35, false);
          ctx.save(); shadowOn(ctx, 'rgba(60,0,0,.45)', b * .03, b * .01); coin(ctx, s.x + s.w - b * .05, s.y + s.h - b * .05, b * .06, '#9e0f1a'); ctx.restore();
        } else {
          plumBranch(ctx, s.x + s.w + b * .03, s.y + b * .1, b * .34, -.35, true);
          ctx.save(); shadowOn(ctx, 'rgba(60,0,0,.45)', b * .03, b * .01); coin(ctx, s.x + b * .05, s.y + s.h - b * .05, b * .06, '#9e0f1a'); ctx.restore();
        }
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .33), r.w * .42, r.h * .36, { fam: PLAY, weight: 800, color: goldGrad(ctx, cx - r.w * .2, 0, cx + r.w * .2, 0) });
        text(ctx, 'Gong Xi Fa Cai', cx, hx(r, .78), { size: r.h * .3, fam: PLAY, weight: 800, color: '#ffd77a', maxW: r.w * .6, shadow: 'rgba(80,0,0,.6)' });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, 'Selamat Tahun Baru Imlek ' + nyYear(), cx, hx(r, .2), { size: 38 * k, fam: PLAY, weight: '600 italic', color: '#ffd77a', maxW: r.w * .86 });
        text(ctx, T.footer, cx, hx(r, .45), { size: 30 * k, fam: POP, weight: 600, color: '#ffffff', maxW: r.w * .86 });
        if (T.hashtag) pill(ctx, T.hashtag, cx, hx(r, .7), { size: 24 * k, bg: goldGrad(ctx, cx - r.w * .3, 0, cx + r.w * .3, 0), color: '#8a0c16', fam: POP, weight: 700, maxW: r.w * .8 });
        text(ctx, T.date, cx, hx(r, .9), { size: 19 * k, fam: POP, weight: 600, color: '#ffd9a0', ls: .08, maxW: r.w * .8 });
      } },

    /* ---------- 12. BUNGA ESTETIK ---------- */
    { id: 'floral-bloom', name: 'Bunga Estetik', cat: 'elegan', radius: 4, shapeBorder: '#fffdf9',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = '#fbf6ee'; ctx.fillRect(0, 0, W, H);
        const r = PB.rng(331);
        [['242,181,181', .2], ['156,184,154', .16], ['246,198,160', .18], ['201,183,227', .16], ['242,181,181', .14]].forEach(([c, a]) =>
          glow(ctx, r() * W, r() * H, Math.min(W, H) * (.3 + r() * .25), c, a));
        for (let k = 0; k < 300; k++) { ctx.fillStyle = `rgba(150,120,90,${(r() * .06).toFixed(3)})`; ctx.fillRect(r() * W, r() * H, 2, 2); }
      },
      panel(ctx, p) {
        const H = TK.H, R = p.w * .12;
        floralCluster(ctx, p.x + R * .45, R * .55, R, 0, .88);
        floralCluster(ctx, p.x + p.w - R * .45, H - R * .55, R, 1, .88);
        floralCluster(ctx, p.x + p.w - R * .2, R * .25, R * .6, 2, .85);
        floralCluster(ctx, p.x + R * .2, H - R * .25, R * .6, 3, .85);
      },
      under(ctx, s) {
        const o = clamp(bmin(s) * .024, 7, 16);
        shadowOn(ctx, 'rgba(120,90,60,.22)', 34, 12); ctx.fillStyle = '#fffdf9'; rr(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 8); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = 'rgba(184,150,110,.6)'; ctx.lineWidth = 1.5; rr(ctx, s.x - o * .45, s.y - o * .45, s.w + o * .9, s.h + o * .9, 6); ctx.stroke();
      },
      stickers(ctx, s, i) {
        const b = bmin(s), R = b * .07;
        const [x, y, a] = i % 2 === 0 ? [s.x + s.w - b * .02, s.y + b * .02, -.6] : [s.x + b * .02, s.y + s.h - b * .02, 2.5];
        leaf(ctx, x, y, R * 2.2, a, '#7c9f86', .9); leaf(ctx, x, y, R * 1.8, a + 1.1, '#9cb89a', .9);
        bloom(ctx, x - Math.cos(a) * R * .2, y + R * .2, R * .6, FLOWERS[(i + 1) % 4], i, .95);
        bloom(ctx, x, y, R, FLOWERS[i % 4], i * .7, .95);
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .36), r.w * .46, r.h * .4, { fam: PLAY, weight: 800, color: '#5b4a3f' });
        if (!T.title) return;
        const sz = text(ctx, T.title, cx, hx(r, .8), { size: r.h * .26, fam: PLAY, weight: '600 italic', color: '#9a6f5c', maxW: r.w * .5 });
        const tw = measure(ctx, T.title, sz, '600 italic', PLAY), y = hx(r, .82);
        ctx.strokeStyle = 'rgba(154,111,92,.6)'; ctx.lineWidth = 1.5;
        [-1, 1].forEach(sd => {
          const a = cx + sd * (tw / 2 + sz * .4), e = cx + sd * Math.min(r.w * .38, tw / 2 + sz * .4 + r.w * .1);
          if (Math.abs(e - cx) <= Math.abs(a - cx) + 2) return;
          ctx.beginPath(); ctx.moveTo(a, y); ctx.lineTo(e, y); ctx.stroke();
          leaf(ctx, e, y, sz * .5, sd > 0 ? -.5 : Math.PI + .5, '#9cb89a', .85);
        });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, T.footer, cx, hx(r, .26), { size: 44 * k, fam: PLAY, weight: '600 italic', color: '#5b4a3f', maxW: r.w * .78 });
        const y = hx(r, .5);
        ctx.strokeStyle = 'rgba(184,150,110,.55)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(cx - 90 * k, y); ctx.lineTo(cx - 30 * k, y); ctx.moveTo(cx + 30 * k, y); ctx.lineTo(cx + 90 * k, y); ctx.stroke();
        bloom(ctx, cx, y, 14 * k, FLOWERS[0], 0, .95);
        bloom(ctx, cx - 22 * k, y + 4 * k, 8 * k, FLOWERS[1], .5, .95);
        bloom(ctx, cx + 22 * k, y + 4 * k, 8 * k, FLOWERS[2], 1, .95);
        text(ctx, join([T.date, T.hashtag], '  ·  ').toUpperCase(), cx, hx(r, .74), { size: 20 * k, fam: POP, weight: 600, color: '#a08776', ls: .22, maxW: r.w * .8 });
      } },

    /* ---------- 13. POP ART KOMIK ---------- */
    { id: 'pop-comic', name: 'Pop Art Komik', cat: 'seru', radius: 0, shapeBorder: '#111111',
      bg(ctx) {
        const W = TK.W, H = TK.H, cx = W / 2, cy = H * .42, R = Math.hypot(W, H), n = 28;
        ctx.fillStyle = '#ffd60a'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#ffe766';
        for (let k = 0; k < n; k += 2) { const a0 = k / n * TAU, a1 = (k + 1) / n * TAU; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a0, a1); ctx.closePath(); ctx.fill(); }
        ctx.fillStyle = halftone(ctx); ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = radG(ctx, cx, cy, Math.min(W, H) * .3, R * .6, [[0, 'rgba(239,35,60,0)'], [1, 'rgba(239,35,60,.18)']]); ctx.fillRect(0, 0, W, H);
      },
      panel(ctx, p) { ctx.strokeStyle = '#111'; ctx.lineWidth = 6; ctx.strokeRect(p.x + 10, 10, p.w - 20, TK.H - 20); },
      under(ctx, s) {
        const b = bmin(s), o = clamp(b * .02, 6, 12), sh = clamp(b * .02, 5, 14);
        ctx.fillStyle = '#111'; ctx.fillRect(s.x - o + sh, s.y - o + sh, s.w + 2 * o, s.h + 2 * o);
        ctx.fillRect(s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o);
        ctx.fillStyle = '#fff'; ctx.fillRect(s.x - o * .5, s.y - o * .5, s.w + o, s.h + o);
      },
      stickers(ctx, s, i) {
        const b = bmin(s), w = ['WOW!', 'POW!', 'KEREN!', 'YEAY!'][i % 4];
        if (i % 2 === 0) {
          speechBubble(ctx, s.x + s.w - b * .15, s.y + b * .09, b * .3, b * .17, w);
          starShape(ctx, s.x + b * .04, s.y + s.h - b * .04, b * .06, '#1e88e5', '#111', .2);
        } else {
          burstBubble(ctx, s.x + s.w - b * .1, s.y + b * .1, b * .13, w, 600 + i);
          starShape(ctx, s.x + b * .04, s.y + s.h - b * .04, b * .055, '#ef233c', '#111', -.2);
        }
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .38), r.w * .52, r.h * .44, { fam: BEBAS, weight: 400, color: '#ffffff', stroke: '#111', strokeW: r.h * .05 });
        if (T.title) pill(ctx, T.title.toUpperCase(), cx, hx(r, .85), { size: r.h * .18, bg: '#1e88e5', color: '#fff', fam: BEBAS, weight: 400, square: true, border: '#111', rot: -.025, maxW: r.w * .6 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, (T.footer || '').toUpperCase(), cx, hx(r, .26), { size: 56 * k, fam: BEBAS, weight: 400, color: '#ffffff', stroke: '#111', strokeW: 9 * k, ls: .04, maxW: r.w * .86 });
        if (T.hashtag) pill(ctx, T.hashtag, cx, hx(r, .58), { size: 26 * k, bg: '#ef233c', color: '#fff', fam: POP, weight: 800, square: true, border: '#111', rot: .02, maxW: r.w * .8 });
        text(ctx, T.date.toUpperCase(), cx, hx(r, .85), { size: 21 * k, fam: POP, weight: 800, color: '#111', ls: .12, maxW: r.w * .8 });
      } },

    /* ---------- 14. AWAN PASTEL ---------- */
    { id: 'cloud-pastel', name: 'Awan Pastel', cat: 'tren', radius: 30, shapeBorder: '#ffffff',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#bfe2ff'], [.45, '#dcd6ff'], [1, '#ffd9ea']]); ctx.fillRect(0, 0, W, H);
        glow(ctx, W * .82, H * .08, W * .45, '255,250,220', .6);
        const r = PB.rng(341);
        for (let k = 0; k < 14; k++) cloud(ctx, r() * W, r() * H, W * (.16 + r() * .18), .7 + r() * .3);
        for (let k = 0; k < 34; k++) sparkle(ctx, r() * W, r() * H, 6 + r() * 12, r() > .5 ? 'rgba(255,255,255,.9)' : 'rgba(255,240,170,.9)');
      },
      under(ctx, s) {
        const o = clamp(bmin(s) * .026, 8, 18);
        shadowOn(ctx, 'rgba(140,120,220,.3)', 34, 12); ctx.fillStyle = 'rgba(255,255,255,.55)'; rr(ctx, s.x - o, s.y - o, s.w + 2 * o, s.h + 2 * o, 30 + o); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 3; ctx.stroke();
      },
      stickers(ctx, s, i) {
        const b = bmin(s);
        ctx.save(); shadowOn(ctx, 'rgba(140,120,220,.25)', b * .03, b * .01); cloud(ctx, s.x + b * .06, s.y + s.h - b * .03, b * .26, 1); ctx.restore();
        if (i % 2 === 0) { sparkle(ctx, s.x + s.w - b * .05, s.y + b * .05, b * .07, '#fff2a8', '#ffffff'); sparkle(ctx, s.x + s.w - b * .14, s.y + b * .01, b * .035, '#ffd1e6', '#ffffff'); }
        else moon(ctx, s.x + s.w - b * .05, s.y + b * .06, b * .065, '#fff2a8', -.4);
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .36), r.w * .5, r.h * .42, { fam: FRED, weight: 700, color: '#6d6ab8' });
        text(ctx, T.title, cx, hx(r, .8), { size: r.h * .27, fam: FRED, weight: 700, color: '#8a7fe0', stroke: '#ffffff', strokeW: r.h * .05, ls: .06, maxW: r.w * .58 });
        cloud(ctx, r.x + r.w * .11, hx(r, .5), r.h * .6, 1);
        cloud(ctx, r.x + r.w * .89, hx(r, .4), r.h * .5, .95);
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, T.footer, cx, hx(r, .26), { size: 44 * k, fam: FRED, weight: 700, color: '#7a6fd0', stroke: '#ffffff', strokeW: 6 * k, maxW: r.w * .86 });
        if (T.hashtag) pill(ctx, T.hashtag, cx, hx(r, .56), { size: 26 * k, bg: 'rgba(255,255,255,.85)', color: '#7a6fd0', fam: FRED, weight: 700, maxW: r.w * .8 });
        text(ctx, T.date, cx, hx(r, .82), { size: 22 * k, fam: FRED, weight: 600, color: '#8f8ac2', ls: .06, maxW: r.w * .8 });
      } }
  ];

  PB.THEMES.push(...EXTRA.map(safe));
})();
