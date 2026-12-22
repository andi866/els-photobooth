/* Frame tambahan v15: Estetik, Koran lucu, Lucu, dan Anime (gaya anime ORISINAL — tanpa karakter/logo berhak cipta).
   Canvas 2D murni, tanpa gambar luar. */
(function () {
  const PB = window.PB;
  if (!PB || !PB.TK || !PB.THEMES) return;
  const TK = PB.TK;
  const { rr, text, brand, shadowOn, shadowOff, sparkle, starShape, heartSticker, tape, bow, squiggle } = TK;
  const TAU = Math.PI * 2;
  const POP = 'Poppins, sans-serif', PLAY = '"Playfair Display", serif', BEBAS = '"Bebas Neue", sans-serif', GROT = '"Space Grotesk", sans-serif',
    CAV = 'Caveat, cursive', CORM = '"Cormorant Garamond", serif', FRED = 'Fredoka, sans-serif', VIBES = '"Great Vibes", cursive',
    MONO = 'Consolas, "Courier New", monospace', JP = '"Hiragino Sans", "Yu Gothic", "Noto Sans JP", "Meiryo", sans-serif';
  const hx = (r, k) => r.y + r.h * k;
  const ks = r => Math.max(.55, Math.min(1.15, r.w / 1000));
  const sk = s => Math.max(.68, Math.min(1.2, s.w / 760)); // dekorasi slot: strip kecil tetap terbaca, slot besar tidak berlebihan
  const up = s => String(s || '').toUpperCase();
  const brandTxt = T => T.brand || 'ELS.ID';
  // teks lelucon bawaan frame tampil kecuali admin mengganti judul/penutup bawaan dengan teks sendiri
  const DEF_TITLE = /^photo ?booth$/i, DEF_FOOT = /^terima kasih sudah berkunjung!?$/i;
  const tt = (T, fb) => (T.title && !DEF_TITLE.test(T.title.trim()) ? T.title : fb);
  const ff = (T, fb) => (T.footer && !DEF_FOOT.test(T.footer.trim()) ? T.footer : fb);
  const W = () => TK.W, H = () => TK.H;
  const rng = s => (PB.rng ? PB.rng(s) : Math.random);

  /* ---------- helper umum ---------- */
  function fillBg(ctx, c) { ctx.fillStyle = c; ctx.fillRect(0, 0, W(), H()); }
  function vgrad(ctx, a, b, c) { const g = ctx.createLinearGradient(0, 0, 0, H()); g.addColorStop(0, a); if (c) { g.addColorStop(.55, b); g.addColorStop(1, c); } else g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(0, 0, W(), H()); }
  function noise(ctx, a, seed, rgb) {
    const r = rng(seed), n = Math.round(W() * H() / 300);
    for (let i = 0; i < n; i++) { ctx.fillStyle = `rgba(${rgb || (r() > .5 ? '255,255,255' : '0,0,0')},${(r() * a).toFixed(3)})`; ctx.fillRect(r() * W(), r() * H(), 1.6, 1.6); }
  }
  function vignette(ctx, rgb, a) {
    const g = ctx.createRadialGradient(W() / 2, H() / 2, Math.min(W(), H()) * .35, W() / 2, H() / 2, Math.hypot(W(), H()) * .6);
    g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(1, `rgba(${rgb},${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W(), H());
  }
  function gingham(ctx, c, gap) {
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W(), H());
    ctx.fillStyle = c; for (let x = 0; x < W(); x += gap * 2) ctx.fillRect(x, 0, gap, H());
    for (let y = 0; y < H(); y += gap * 2) ctx.fillRect(0, y, W(), gap);
  }
  function scallop(ctx, x, y, w, h, r, color) { // tepi renda bergelombang di sekeliling kotak
    ctx.fillStyle = color; ctx.beginPath();
    for (let xx = x; xx <= x + w; xx += r * 2) { ctx.moveTo(xx + r, y); ctx.arc(xx, y, r, 0, TAU); ctx.moveTo(xx + r, y + h); ctx.arc(xx, y + h, r, 0, TAU); }
    for (let yy = y; yy <= y + h; yy += r * 2) { ctx.moveTo(x + r, yy); ctx.arc(x, yy, r, 0, TAU); ctx.moveTo(x + w + r, yy); ctx.arc(x + w, yy, r, 0, TAU); }
    ctx.fill();
  }
  function pearl(ctx, x, y, r) {
    const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#f3ece4'); g.addColorStop(1, '#cbbcad');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  function pearlRect(ctx, x, y, w, h, r) {
    const step = r * 2.15;
    for (let xx = x; xx <= x + w; xx += step) { pearl(ctx, xx, y, r); pearl(ctx, xx, y + h, r); }
    for (let yy = y + step; yy < y + h; yy += step) { pearl(ctx, x, yy, r); pearl(ctx, x + w, yy, r); }
  }
  function perforated(ctx, s, pad, r, color) { // tepi perangko
    const x = s.x - pad, y = s.y - pad, w = s.w + pad * 2, h = s.h + pad * 2;
    ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
    ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath();
    const st = r * 2.6;
    for (let xx = x; xx <= x + w + .1; xx += st) { ctx.moveTo(xx + r, y); ctx.arc(xx, y, r, 0, TAU); ctx.moveTo(xx + r, y + h); ctx.arc(xx, y + h, r, 0, TAU); }
    for (let yy = y; yy <= y + h + .1; yy += st) { ctx.moveTo(x + r, yy); ctx.arc(x, yy, r, 0, TAU); ctx.moveTo(x + w + r, yy); ctx.arc(x + w, yy, r, 0, TAU); }
    ctx.fill(); ctx.restore();
  }
  function cloud(ctx, x, y, s, color) {
    ctx.fillStyle = color; ctx.beginPath();
    [[0, 0, .5], [.45, -.18, .42], [.85, .02, .36], [-.42, .06, .34], [.3, .16, .4]].forEach(([dx, dy, r]) => { ctx.moveTo(x + dx * s + r * s, y + dy * s); ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU); });
    ctx.fill();
  }
  function daisy(ctx, x, y, r, petal, mid) {
    ctx.fillStyle = petal || '#fff';
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * r * .58, y + Math.sin(a) * r * .58, r * .42, r * .16, a, 0, TAU); ctx.fill(); }
    ctx.fillStyle = mid || '#ffc93c'; ctx.beginPath(); ctx.arc(x, y, r * .26, 0, TAU); ctx.fill();
  }
  function cherry(ctx, x, y, s) {
    ctx.strokeStyle = '#3f7a3a'; ctx.lineWidth = s * .08; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - s * .3, y); ctx.quadraticCurveTo(x - s * .1, y - s * .7, x + s * .15, y - s * .85); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + s * .3, y + s * .05); ctx.quadraticCurveTo(x + s * .25, y - s * .5, x + s * .15, y - s * .85); ctx.stroke();
    [[-.3, 0], [.3, .05]].forEach(([dx, dy]) => {
      const g = ctx.createRadialGradient(x + dx * s - s * .08, y + dy * s - s * .08, s * .02, x + dx * s, y + dy * s, s * .3);
      g.addColorStop(0, '#ff8a8a'); g.addColorStop(1, '#c8102e'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, s * .28, 0, TAU); ctx.fill();
    });
  }
  function petal(ctx, x, y, s, rot, color) { // kelopak sakura
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = color || '#ffc1d6';
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.bezierCurveTo(s * .9, -s * .7, s * .7, s * .6, 0, s);
    ctx.bezierCurveTo(-s * .7, s * .6, -s * .9, -s * .7, -s * .12, -s * .85); ctx.lineTo(0, -s * .6); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function speedLines(ctx, cx, cy, r0, r1, n, color, seed, lw) {
    const r = rng(seed); ctx.fillStyle = color;
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, w = (lw || .012) * (0.4 + r());
      const a0 = a - w, a1 = a + w, rr0 = r0 * (0.95 + r() * .2);
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * rr0, cy + Math.sin(a) * rr0);
      ctx.lineTo(cx + Math.cos(a0) * r1, cy + Math.sin(a0) * r1); ctx.lineTo(cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1); ctx.closePath(); ctx.fill();
    }
  }
  function screentone(ctx, x, y, w, h, step, color, fade) {
    ctx.fillStyle = color;
    for (let yy = y + step / 2; yy < y + h; yy += step) for (let xx = x + step / 2; xx < x + w; xx += step) {
      const t = fade ? Math.max(0, 1 - (yy - y) / h) : 1, rad = step * .32 * t; if (rad < .3) continue;
      ctx.beginPath(); ctx.arc(xx, yy, rad, 0, TAU); ctx.fill();
    }
  }
  function burst(ctx, x, y, rx, ry, n, fill, stroke, lw) {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, k = i % 2 ? .72 : 1; ctx.lineTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k); }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.lineWidth = lw || 4; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.stroke(); }
  }
  function bubble(ctx, x, y, w, h, tailX, tailY, fill, stroke, lw) { // balon kata
    ctx.beginPath(); ctx.ellipse(x, y, w / 2, h / 2, 0, 0, TAU);
    ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - w * .08, y + h * .38); ctx.lineTo(tailX, tailY); ctx.lineTo(x + w * .1, y + h * .4); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, y, w / 2 - lw * .6, h / 2 - lw * .6, 0, .2 * Math.PI, .8 * Math.PI); ctx.fillStyle = fill; ctx.fill();
  }
  function zigzagEdge(ctx, x, y, w, down, amp, color) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y);
    for (let xx = x, i = 0; xx <= x + w; xx += amp, i++) ctx.lineTo(xx, y + (i % 2 ? amp * (down ? 1 : -1) : 0));
    ctx.lineTo(x + w, y + (down ? -2 : 2)); ctx.lineTo(x, y + (down ? -2 : 2)); ctx.closePath(); ctx.fill();
  }
  function barcode(ctx, x, y, w, h, seed, color) {
    const r = rng(seed); ctx.fillStyle = color || '#111';
    for (let xx = x; xx < x + w;) { const bw = 1 + Math.floor(r() * 3) * (w / 220); if (r() > .35) ctx.fillRect(xx, y, bw, h); xx += bw + w / 220; }
  }
  function shuriken(ctx, x, y, s, rot, color) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = color || '#4a5160'; ctx.beginPath();
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s); ctx.lineTo(Math.cos(a + Math.PI / 4) * s * .25, Math.sin(a + Math.PI / 4) * s * .25); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s, 0); ctx.lineTo(s * .2, -s * .2); ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(0, 0, s * .12, 0, TAU); ctx.fill(); ctx.restore();
  }
  function scroll(ctx, x, y, w, h, paperCol, rodCol) { // gulungan kertas horizontal
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#e9d7ad'); g.addColorStop(.5, paperCol || '#f6ead0'); g.addColorStop(1, '#e2cc9c');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    [x, x + w].forEach(rx => {
      const rg = ctx.createLinearGradient(rx - h * .14, 0, rx + h * .14, 0); rg.addColorStop(0, '#5b2a12'); rg.addColorStop(.5, rodCol || '#a8551f'); rg.addColorStop(1, '#4a200c');
      ctx.fillStyle = rg; rr(ctx, rx - h * .12, y - h * .12, h * .24, h * 1.24, h * .08); ctx.fill();
      ctx.fillStyle = '#d4a24a'; ctx.fillRect(rx - h * .13, y - h * .14, h * .26, h * .07); ctx.fillRect(rx - h * .13, y + h * 1.07, h * .26, h * .07);
    });
  }
  function seal(ctx, x, y, s, txt) { // stempel merah
    ctx.save(); ctx.translate(x, y); ctx.rotate(-.06); ctx.fillStyle = '#c8202a'; rr(ctx, -s / 2, -s / 2, s, s, s * .12); ctx.fill();
    ctx.strokeStyle = '#f6ead0'; ctx.lineWidth = s * .05; rr(ctx, -s * .38, -s * .38, s * .76, s * .76, s * .06); ctx.stroke();
    text(ctx, txt, 0, s * .03, { size: s * .3, fam: GROT, weight: 700, color: '#f6ead0', maxW: s * .7 }); ctx.restore();
  }
  function compass(ctx, x, y, r) {
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = r * .04;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, r * .82, 0, TAU); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 - Math.PI / 2, L = i % 2 ? r * .55 : r * .95;
      ctx.fillStyle = i % 2 ? '#a07a4a' : (i === 0 ? '#b3261e' : '#6b4a2a');
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * L, Math.sin(a) * L); ctx.lineTo(Math.cos(a + .35) * r * .14, Math.sin(a + .35) * r * .14); ctx.lineTo(0, 0); ctx.lineTo(Math.cos(a - .35) * r * .14, Math.sin(a - .35) * r * .14); ctx.closePath(); ctx.fill();
    }
    text(ctx, 'U', 0, -r * 1.18, { size: r * .3, fam: PLAY, weight: 800, color: '#6b4a2a' });
    ctx.restore();
  }
  function catFace(ctx, x, y, s, col) { // wajah kucing chibi orisinal
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = col || '#fff'; ctx.strokeStyle = '#3b2b3f'; ctx.lineWidth = s * .07; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-s * .9, -s * .1); ctx.lineTo(-s * .75, -s * .95); ctx.lineTo(-s * .3, -s * .62); ctx.quadraticCurveTo(0, -s * .72, s * .3, -s * .62);
    ctx.lineTo(s * .75, -s * .95); ctx.lineTo(s * .9, -s * .1); ctx.quadraticCurveTo(s * .95, s * .7, 0, s * .7); ctx.quadraticCurveTo(-s * .95, s * .7, -s * .9, -s * .1); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3b2b3f'; [-1, 1].forEach(d => { ctx.beginPath(); ctx.arc(d * s * .35, -s * .02, s * .1, 0, TAU); ctx.fill(); });
    ctx.fillStyle = '#ff8fb1'; [-1, 1].forEach(d => { ctx.beginPath(); ctx.ellipse(d * s * .58, s * .22, s * .14, s * .08, 0, 0, TAU); ctx.fill(); });
    ctx.beginPath(); ctx.moveTo(-s * .12, s * .18); ctx.quadraticCurveTo(-s * .06, s * .3, 0, s * .2); ctx.quadraticCurveTo(s * .06, s * .3, s * .12, s * .18); ctx.stroke();
    ctx.restore();
  }
  function pixelFrame(ctx, x, y, w, h, px, c1, c2) { // bingkai jendela RPG piksel
    ctx.fillStyle = c2; ctx.fillRect(x - px * 2, y - px * 2, w + px * 4, h + px * 4);
    ctx.fillStyle = c1; ctx.fillRect(x - px, y - px, w + px * 2, h + px * 2);
    ctx.fillStyle = c2; [[x - px * 2, y - px * 2], [x + w + px, y - px * 2], [x - px * 2, y + h + px], [x + w + px, y + h + px]].forEach(([a, b]) => ctx.clearRect && ctx.fillRect(a, b, px, px));
  }
  function bar(ctx, x, y, w, h, k, col) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x, y, w, h); ctx.fillStyle = col; ctx.fillRect(x + 2, y + 2, (w - 4) * k, h - 4); }

  /* =============================== ESTETIK =============================== */
  const ESTETIK = [
    { id: 'est-pita', name: 'Pita Coquette', cat: 'estetik', radius: 14,
      bg(ctx) { fillBg(ctx, '#fbf1f2'); const r = rng(41); ctx.fillStyle = 'rgba(232,150,170,.16)'; for (let i = 0; i < 90; i++) heartSticker(ctx, r() * W(), r() * H(), 10 + r() * 16, 'rgba(232,150,170,.18)', null, r() - .5); },
      under(ctx, s) { const k = sk(s); scallop(ctx, s.x - 12 * k, s.y - 12 * k, s.w + 24 * k, s.h + 24 * k, 9 * k, '#fff'); ctx.fillStyle = '#fff'; ctx.fillRect(s.x - 12 * k, s.y - 12 * k, s.w + 24 * k, s.h + 24 * k);
        ctx.strokeStyle = '#f2b7c6'; ctx.setLineDash([6 * k, 6 * k]); ctx.lineWidth = 2; ctx.strokeRect(s.x - 6 * k, s.y - 6 * k, s.w + 12 * k, s.h + 12 * k); ctx.setLineDash([]); },
      over(ctx, s, i) { const k = sk(s); bow(ctx, s.x + (i % 2 ? s.w - 26 * k : 26 * k), s.y - 6 * k, 62 * k, '#f6a5bd', i % 2 ? .3 : -.3); },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, 'with love', cx, hx(r, .44), { size: r.h * .5, fam: VIBES, weight: 400, color: '#d9708f', maxW: r.w * .8 });
        text(ctx, up(brandTxt(T)) + '  ·  ' + T.date, cx, hx(r, .86), { size: 14 * k, fam: GROT, weight: 700, color: '#b98597', ls: .24, maxW: r.w * .86 }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        bow(ctx, cx, hx(r, .18), 48 * k, '#f6a5bd', 0);
        text(ctx, tt(T, 'my favorite people'), cx, hx(r, .46), { size: 44 * k, fam: CORM, weight: '600 italic', color: '#8f4a60', maxW: r.w * .86 });
        text(ctx, T.footer, cx, hx(r, .66), { size: 20 * k, fam: POP, weight: 600, color: '#b98597', maxW: r.w * .86 });
        brand(ctx, T, cx, hx(r, .86), r.w * .26, r.h * .13, { color: '#d9708f', weight: 800 }); } },

    { id: 'est-gingham', name: 'Piknik Gingham', cat: 'estetik', radius: 10,
      bg(ctx) { gingham(ctx, 'rgba(226,77,77,.20)', 26); },
      under(ctx, s) { const k = sk(s); shadowOn(ctx, 'rgba(120,30,30,.22)', 18, 6); ctx.fillStyle = '#fffdf7'; rr(ctx, s.x - 16 * k, s.y - 16 * k, s.w + 32 * k, s.h + 32 * k, 14 * k); ctx.fill(); shadowOff(ctx); },
      over(ctx, s, i) { const k = sk(s); if (i % 2) cherry(ctx, s.x + s.w - 10 * k, s.y + 4 * k, 46 * k); else { daisy(ctx, s.x + 8 * k, s.y + 8 * k, 34 * k); daisy(ctx, s.x + 44 * k, s.y - 8 * k, 20 * k); } },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        ctx.fillStyle = '#fffdf7'; rr(ctx, r.x + r.w * .14, r.y + r.h * .12, r.w * .72, r.h * .7, r.h * .35); ctx.fill();
        text(ctx, (tt(T, 'piknik ceria')).toLowerCase(), cx, hx(r, .48), { size: r.h * .36, fam: FRED, weight: 700, color: '#d63b3b', maxW: r.w * .64 }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        ctx.fillStyle = '#fffdf7'; rr(ctx, r.x + r.w * .08, r.y + r.h * .1, r.w * .84, r.h * .8, 18 * k); ctx.fill();
        text(ctx, ff(T, 'hari yang manis'), cx, hx(r, .32), { size: 34 * k, fam: CAV, weight: 700, color: '#6b3b2b', maxW: r.w * .76 });
        text(ctx, [T.date, T.hashtag].filter(Boolean).join('  ✿  '), cx, hx(r, .54), { size: 16 * k, fam: POP, weight: 600, color: '#c56b5b', maxW: r.w * .76 });
        brand(ctx, T, cx, hx(r, .76), r.w * .24, r.h * .13, { color: '#d63b3b', weight: 800 }); } },

    { id: 'est-mutiara', name: 'Mutiara & Satin', cat: 'estetik', radius: 0,
      bg(ctx) { const g = ctx.createLinearGradient(0, 0, W(), H()); g.addColorStop(0, '#efe3d3'); g.addColorStop(.45, '#f9f2e8'); g.addColorStop(.7, '#e8d8c3'); g.addColorStop(1, '#f6ecdf'); ctx.fillStyle = g; ctx.fillRect(0, 0, W(), H());
        ctx.globalAlpha = .35; for (let i = 0; i < 7; i++) { const y = H() * (i / 6); const gg = ctx.createLinearGradient(0, y - 60, 0, y + 60); gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(.5, 'rgba(255,255,255,.7)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gg; ctx.save(); ctx.translate(0, y); ctx.rotate(-.18); ctx.fillRect(-W(), -60, W() * 3, 120); ctx.restore(); } ctx.globalAlpha = 1; },
      under(ctx, s) { const k = sk(s); shadowOn(ctx, 'rgba(110,80,50,.25)', 20, 6); ctx.fillStyle = '#fff'; ctx.fillRect(s.x - 10 * k, s.y - 10 * k, s.w + 20 * k, s.h + 20 * k); shadowOff(ctx); },
      over(ctx, s) { const k = sk(s); pearlRect(ctx, s.x - 10 * k, s.y - 10 * k, s.w + 20 * k, s.h + 20 * k, 7 * k); },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, up(tt(T, 'Timeless')), cx, hx(r, .48), { size: r.h * .4, fam: PLAY, weight: 600, color: '#7a5a3a', ls: .3, maxW: r.w * .86 });
        text(ctx, T.date, cx, hx(r, .82), { size: 15 * k, fam: CORM, weight: '600 italic', color: '#9b7f62', maxW: r.w * .8 }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        pearlRect(ctx, cx - 90 * k, hx(r, .16), 180 * k, 0, 5 * k);
        text(ctx, ff(T, 'Elegan selalu'), cx, hx(r, .42), { size: 34 * k, fam: CORM, weight: '600 italic', color: '#6a4c30', maxW: r.w * .84 });
        text(ctx, T.hashtag, cx, hx(r, .62), { size: 15 * k, fam: GROT, weight: 700, color: '#9b7f62', ls: .2, maxW: r.w * .84 });
        brand(ctx, T, cx, hx(r, .84), r.w * .24, r.h * .13, { color: '#7a5a3a', weight: 800 }); } },

    { id: 'est-perangko', name: 'Perangko Vintage', cat: 'estetik', radius: 0,
      bg(ctx) { fillBg(ctx, '#d8c3a0'); noise(ctx, .08, 17, '90,60,30'); vignette(ctx, '90,60,30', .25);
        ctx.strokeStyle = 'rgba(70,45,20,.18)'; ctx.lineWidth = 3; for (let i = 0; i < 5; i++) { ctx.beginPath(); for (let x = 0; x <= W(); x += 20) ctx.lineTo(x, H() * .08 + i * 14 + Math.sin(x / 40) * 6); ctx.stroke(); } },
      under(ctx, s, i) { const k = sk(s); shadowOn(ctx, 'rgba(60,40,20,.3)', 12, 5); perforated(ctx, s, 22 * k, 7 * k, '#fbf6ea'); shadowOff(ctx); },
      over(ctx, s, i) { const k = sk(s);
        text(ctx, ['Rp 2.500', 'Rp 5.000', 'Rp 1.000', 'Rp 10.000'][i % 4], s.x + s.w - 8 * k, s.y + s.h - 14 * k, { size: 24 * k, fam: PLAY, weight: 800, color: '#fff', align: 'right', shadow: 'rgba(0,0,0,.6)' });
        ctx.save(); ctx.globalAlpha = .55; ctx.strokeStyle = '#3a2a6a'; ctx.lineWidth = 3 * k; const cx = s.x + s.w * .82, cy = s.y + s.h * .16, R = 48 * k;
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, R * .72, 0, TAU); ctx.stroke();
        text(ctx, 'ELS', cx, cy, { size: 20 * k, fam: GROT, weight: 700, color: '#3a2a6a' });
        for (let j = 0; j < 4; j++) { ctx.beginPath(); for (let x = 0; x < 120 * k; x += 6) ctx.lineTo(cx - R - 130 * k + x, cy - 18 * k + j * 12 * k + Math.sin(x / 9) * 4 * k); ctx.stroke(); }
        ctx.restore(); },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, 'POS ' + up(brandTxt(T)), cx, hx(r, .42), { size: r.h * .4, fam: PLAY, weight: 800, color: '#4a2f17', ls: .12, maxW: r.w * .86 });
        text(ctx, 'KARTU POS KENANGAN  ·  ' + up(T.date), cx, hx(r, .8), { size: 13 * k, fam: GROT, weight: 700, color: '#6b4a2a', ls: .2, maxW: r.w * .86 }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, tt(T, 'Salam hangat dari kami'), cx, hx(r, .3), { size: 40 * k, fam: CAV, weight: 700, color: '#3a2a6a', maxW: r.w * .86 });
        ctx.fillStyle = 'rgba(70,45,20,.35)'; [0, 1].forEach(j => ctx.fillRect(r.x + r.w * .14, hx(r, .5) + j * 22 * k, r.w * .72, 1.5));
        text(ctx, T.footer, cx, hx(r, .5) - 6 * k, { size: 18 * k, fam: CAV, weight: 700, color: '#4a2f17', maxW: r.w * .7 });
        brand(ctx, T, cx, hx(r, .82), r.w * .22, r.h * .12, { color: '#4a2f17', weight: 800 }); } },

    { id: 'est-awan', name: 'Langit Dreamy', cat: 'estetik', radius: 26,
      bg(ctx) { vgrad(ctx, '#bcd7ff', '#f6d7ef', '#ffe6d1'); const r = rng(23);
        for (let i = 0; i < 9; i++) cloud(ctx, r() * W(), r() * H(), 60 + r() * 70, 'rgba(255,255,255,.75)');
        for (let i = 0; i < 40; i++) sparkle(ctx, r() * W(), r() * H(), 4 + r() * 9, 'rgba(255,255,255,.9)'); },
      under(ctx, s) { const k = sk(s); shadowOn(ctx, 'rgba(120,100,190,.25)', 26, 8); ctx.fillStyle = 'rgba(255,255,255,.9)'; rr(ctx, s.x - 12 * k, s.y - 12 * k, s.w + 24 * k, s.h + 24 * k, 36 * k); ctx.fill(); shadowOff(ctx); },
      over(ctx, s, i) { const k = sk(s); cloud(ctx, s.x + (i % 2 ? s.w - 20 * k : 20 * k), s.y + s.h - 4 * k, 46 * k, '#fff'); sparkle(ctx, s.x + s.w - 30 * k, s.y + 30 * k, 14 * k, '#fff'); },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, (tt(T, 'head in the clouds')).toLowerCase(), cx, hx(r, .48), { size: r.h * .34, fam: CORM, weight: '600 italic', color: '#6a5aa8', maxW: r.w * .86 });
        text(ctx, up(brandTxt(T)) + ' ☁ ' + T.date, cx, hx(r, .84), { size: 13 * k, fam: GROT, weight: 700, color: '#8b7fc4', ls: .2, maxW: r.w * .86 }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, ff(T, 'mimpi indah bareng kamu'), cx, hx(r, .3), { size: 30 * k, fam: CAV, weight: 700, color: '#6a5aa8', maxW: r.w * .84 });
        text(ctx, T.hashtag, cx, hx(r, .52), { size: 16 * k, fam: POP, weight: 600, color: '#8b7fc4', maxW: r.w * .84 });
        brand(ctx, T, cx, hx(r, .78), r.w * .24, r.h * .13, { color: '#6a5aa8', weight: 800 }); } },

    { id: 'est-matcha', name: 'Matcha Latte', cat: 'estetik', radius: 4,
      bg(ctx) { fillBg(ctx, '#eef0e2'); noise(ctx, .05, 61, '60,80,40');
        ctx.fillStyle = 'rgba(140,165,110,.22)'; ctx.beginPath(); ctx.arc(W() * .92, H() * .1, W() * .28, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(W() * .05, H() * .93, W() * .22, 0, TAU); ctx.fill(); },
      under(ctx, s) { const k = sk(s); ctx.fillStyle = '#fff'; ctx.fillRect(s.x - 10 * k, s.y - 10 * k, s.w + 20 * k, s.h + 20 * k); ctx.strokeStyle = '#7d9663'; ctx.lineWidth = 1.5; ctx.strokeRect(s.x - 18 * k, s.y - 18 * k, s.w + 36 * k, s.h + 36 * k); },
      over(ctx, s, i) { const k = sk(s); text(ctx, 'N° 0' + (i + 1), s.x + 10 * k, s.y + s.h + 34 * k * .5 + 10 * k, { size: 14 * k, fam: GROT, weight: 700, color: '#5d7448', align: 'left', ls: .2 }); },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, tt(T, 'slow morning'), cx, hx(r, .46), { size: r.h * .38, fam: CORM, weight: '600 italic', color: '#3f5530', maxW: r.w * .84 });
        ctx.fillStyle = '#7d9663'; ctx.fillRect(cx - 24 * k, hx(r, .78), 48 * k, 1.5); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, up(ff(T, 'matcha & memories')), cx, hx(r, .3), { size: 22 * k, fam: GROT, weight: 700, color: '#3f5530', ls: .3, maxW: r.w * .84 });
        text(ctx, [T.date, T.hashtag].filter(Boolean).join('   '), cx, hx(r, .5), { size: 14 * k, fam: GROT, weight: 500, color: '#6b8257', ls: .15, maxW: r.w * .84 });
        brand(ctx, T, cx, hx(r, .78), r.w * .22, r.h * .12, { color: '#3f5530', weight: 800 }); } },

    { id: 'est-sketsa', name: 'Sketsa Pensil', cat: 'estetik', radius: 0,
      bg(ctx) { fillBg(ctx, '#fdfcf8'); ctx.strokeStyle = 'rgba(80,110,170,.12)'; ctx.lineWidth = 1; for (let y = 40; y < H(); y += 34) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W(), y); ctx.stroke(); } },
      under(ctx, s, i) { const k = sk(s), r = rng(80 + i); ctx.strokeStyle = '#2b2b33'; ctx.lineCap = 'round';
        for (let j = 0; j < 2; j++) { ctx.lineWidth = (2.6 - j) * k; const d = () => (r() - .5) * 8 * k; ctx.beginPath(); ctx.moveTo(s.x - 10 * k + d(), s.y - 10 * k + d()); ctx.lineTo(s.x + s.w + 10 * k + d(), s.y - 10 * k + d()); ctx.lineTo(s.x + s.w + 10 * k + d(), s.y + s.h + 10 * k + d()); ctx.lineTo(s.x - 10 * k + d(), s.y + s.h + 10 * k + d()); ctx.closePath(); ctx.stroke(); } },
      over(ctx, s, i) { const k = sk(s);
        if (i % 2) { heartSticker(ctx, s.x + s.w + 4 * k, s.y + 10 * k, 40 * k, null, '#e0475d', .25); text(ctx, 'cute!', s.x + s.w - 30 * k, s.y - 22 * k, { size: 30 * k, fam: CAV, weight: 700, color: '#e0475d' }); }
        else { starShape(ctx, s.x - 4 * k, s.y + s.h - 6 * k, 22 * k, null, '#f0a400', .2); squiggle(ctx, s.x + 10 * k, s.y + s.h + 26 * k, 120 * k, 6 * k, '#4a6fd1', 3 * k); } },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, tt(T, 'sketsa hari ini'), cx, hx(r, .5), { size: r.h * .46, fam: CAV, weight: 700, color: '#2b2b33', maxW: r.w * .84 });
        squiggle(ctx, cx - 80 * k, hx(r, .84), 160 * k, 5 * k, '#e0475d', 3 * k); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, T.footer, cx, hx(r, .28), { size: 30 * k, fam: CAV, weight: 700, color: '#2b2b33', maxW: r.w * .84 });
        text(ctx, T.date + '  ✎  ' + (T.hashtag || ''), cx, hx(r, .5), { size: 22 * k, fam: CAV, weight: 600, color: '#4a6fd1', maxW: r.w * .84 });
        brand(ctx, T, cx, hx(r, .78), r.w * .22, r.h * .12, { color: '#2b2b33', weight: 800 }); } }
  ];

  /* =============================== KORAN LUCU =============================== */
  const KORAN = [
    { id: 'koran-gosip', name: 'Tabloid Gosip', cat: 'koran', radius: 0,
      bg(ctx) { fillBg(ctx, '#fff5fa'); ctx.fillStyle = 'rgba(255,60,140,.07)'; for (let y = 0; y < H(); y += 10) ctx.fillRect(0, y, W(), 4); },
      under(ctx, s) { const k = sk(s); ctx.fillStyle = '#111'; ctx.fillRect(s.x - 6 * k, s.y - 6 * k, s.w + 12 * k, s.h + 12 * k); },
      over(ctx, s, i) { const k = sk(s), t = ['OMG!', 'TERCIDUK!', 'CIEE~', 'VIRAL!'][i % 4];
        burst(ctx, s.x + s.w - 64 * k, s.y + 54 * k, 78 * k, 50 * k, 12, '#ffe600', '#111', 3 * k);
        text(ctx, t, s.x + s.w - 64 * k, s.y + 56 * k, { size: 26 * k, fam: BEBAS, weight: 400, color: '#ff1f7a', maxW: 110 * k });
        ctx.fillStyle = '#ff1f7a'; ctx.fillRect(s.x, s.y + s.h - 34 * k, s.w * .62, 34 * k);
        text(ctx, ['Senyumnya bikin heboh', 'Gaya paling ditiru', 'Fans makin banyak', 'Dikira artis'][i % 4], s.x + 12 * k, s.y + s.h - 16 * k, { size: 17 * k, fam: POP, weight: 800, color: '#fff', align: 'left', maxW: s.w * .58 }); },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, 'GOSIP ' + up(brandTxt(T)), cx, hx(r, .42), { size: r.h * .56, fam: BEBAS, weight: 400, color: '#ff1f7a', maxW: r.w * .9, stroke: '#111', strokeW: 6 * k });
        text(ctx, 'EDISI PANAS  ★  ' + up(T.date), cx, hx(r, .86), { size: 14 * k, fam: GROT, weight: 700, color: '#111', ls: .18, maxW: r.w * .9 }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2, m = r.w * .05;
        ctx.fillStyle = '#ffe600'; ctx.fillRect(r.x + m, r.y + r.h * .06, r.w - m * 2, r.h * .46);
        text(ctx, up(tt(T, 'Terciduk! Orang cakep di ' + brandTxt(T))), cx, hx(r, .29), { size: 50 * k, fam: BEBAS, weight: 400, color: '#111', maxW: r.w * .86 });
        text(ctx, '"' + (ff(T, 'Katanya cuma mampir, eh malah foto')) + '"', cx, hx(r, .64), { size: 22 * k, fam: PLAY, weight: '600 italic', color: '#111', maxW: r.w * .88 });
        text(ctx, T.hashtag, cx, hx(r, .86), { size: 18 * k, fam: POP, weight: 800, color: '#ff1f7a', maxW: r.w * .88 }); } },

    { id: 'koran-doeloe', name: 'Warta Tempo Doeloe', cat: 'koran', radius: 0,
      bg(ctx) { fillBg(ctx, '#e8d9b5'); noise(ctx, .1, 33, '80,55,20'); vignette(ctx, '80,55,20', .35);
        const r = rng(5); ctx.fillStyle = 'rgba(120,80,30,.12)'; for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.ellipse(r() * W(), r() * H(), 20 + r() * 50, 14 + r() * 30, r() * 3, 0, TAU); ctx.fill(); } },
      under(ctx, s) { const k = sk(s); ctx.strokeStyle = '#2b1f10'; ctx.lineWidth = 3 * k; ctx.strokeRect(s.x - 8 * k, s.y - 8 * k, s.w + 16 * k, s.h + 16 * k); ctx.lineWidth = 1; ctx.strokeRect(s.x - 14 * k, s.y - 14 * k, s.w + 28 * k, s.h + 28 * k); },
      over(ctx, s) { ctx.fillStyle = 'rgba(112,72,20,.22)'; ctx.fillRect(s.x, s.y, s.w, s.h); },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2, m = r.w * .05;
        ctx.fillStyle = '#2b1f10'; ctx.fillRect(r.x + m, r.y + r.h * .05, r.w - m * 2, 4 * k);
        text(ctx, 'WARTA ' + up(brandTxt(T)), cx, hx(r, .42), { size: r.h * .46, fam: PLAY, weight: 800, color: '#2b1f10', maxW: r.w * .9 });
        ctx.fillRect(r.x + m, hx(r, .74), r.w - m * 2, 2);
        text(ctx, 'Harga 5 sen  ·  Terbit tiap ada jang tjakep  ·  ' + T.date, cx, hx(r, .88), { size: 14 * k, fam: CORM, weight: '600 italic', color: '#3b2b16', maxW: r.w * .9 }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2, m = r.w * .06;
        text(ctx, up(tt(T, 'Djepretan paling ketjeh tahoen ini!')), cx, hx(r, .2), { size: 40 * k, fam: PLAY, weight: 800, color: '#2b1f10', maxW: r.w - m * 2 });
        text(ctx, ff(T, 'Warga berdesak-desakan ingin melihat potret ini.'), cx, hx(r, .42), { size: 20 * k, fam: CORM, weight: '600 italic', color: '#3b2b16', maxW: r.w - m * 2 });
        const r2 = rng(9); ctx.fillStyle = 'rgba(43,31,16,.45)'; const lh = 10 * k, cols = r.w > 700 ? 4 : 2, gw = (r.w - m * 2 - 18 * (cols - 1)) / cols;
        for (let c = 0; c < cols; c++) for (let yy = hx(r, .55); yy < hx(r, .86); yy += lh) ctx.fillRect(r.x + m + c * (gw + 18), yy, gw * (r2() < .12 ? .5 : 1), lh * .38);
        text(ctx, T.hashtag, cx, hx(r, .94), { size: 15 * k, fam: GROT, weight: 700, color: '#3b2b16', ls: .1, maxW: r.w * .9 }); } },

    { id: 'koran-bola', name: 'Koran Bola', cat: 'koran', radius: 0,
      bg(ctx) { for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#1e8a3c' : '#22983f'; ctx.fillRect(0, i * H() / 12, W(), H() / 12 + 1); }
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 6; ctx.strokeRect(30, 30, W() - 60, H() - 60); ctx.beginPath(); ctx.arc(W() / 2, H() / 2, W() * .18, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(30, H() / 2); ctx.lineTo(W() - 30, H() / 2); ctx.stroke(); },
      under(ctx, s) { const k = sk(s); ctx.fillStyle = '#fff'; ctx.fillRect(s.x - 8 * k, s.y - 8 * k, s.w + 16 * k, s.h + 16 * k); },
      over(ctx, s, i) { const k = sk(s);
        ctx.fillStyle = '#111'; rr(ctx, s.x + 12 * k, s.y + 12 * k, 150 * k, 38 * k, 6 * k); ctx.fill();
        text(ctx, 'MENIT ' + [12, 45, 78, 90][i % 4] + "'", s.x + 87 * k, s.y + 32 * k, { size: 18 * k, fam: GROT, weight: 700, color: '#ffe600' });
        if (i % 2 === 0) text(ctx, 'GOOOL!', s.x + s.w - 14 * k, s.y + s.h - 30 * k, { size: 54 * k, fam: BEBAS, weight: 400, color: '#ffe600', align: 'right', stroke: '#111', strokeW: 7 * k }); },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        ctx.fillStyle = '#111'; rr(ctx, r.x + r.w * .1, r.y + r.h * .12, r.w * .8, r.h * .62, 10 * k); ctx.fill();
        text(ctx, up(brandTxt(T)) + '  3 - 0  GALAU', cx, hx(r, .43), { size: r.h * .36, fam: BEBAS, weight: 400, color: '#fff', maxW: r.w * .74, ls: .04 });
        text(ctx, 'LIGA BESTIE  ·  ' + up(T.date), cx, hx(r, .88), { size: 13 * k, fam: GROT, weight: 700, color: '#eaffea', ls: .2, maxW: r.w * .86 }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2, m = r.w * .06;
        ctx.fillStyle = '#fff'; rr(ctx, r.x + m, r.y + r.h * .08, r.w - m * 2, r.h * .56, 10 * k); ctx.fill();
        text(ctx, up(tt(T, 'Man of the match!')), cx, hx(r, .27), { size: 48 * k, fam: BEBAS, weight: 400, color: '#1e8a3c', maxW: r.w * .8 });
        text(ctx, ff(T, 'Skuad paling kompak musim ini'), cx, hx(r, .5), { size: 20 * k, fam: POP, weight: 700, color: '#111', maxW: r.w * .8 });
        text(ctx, T.hashtag, cx, hx(r, .82), { size: 18 * k, fam: POP, weight: 800, color: '#fff', maxW: r.w * .86 }); } },

    { id: 'koran-remaja', name: 'Majalah Gaul', cat: 'koran', radius: 0,
      bg(ctx) { const g = ctx.createLinearGradient(0, 0, W(), H()); g.addColorStop(0, '#ff5fa2'); g.addColorStop(.5, '#ffb3d1'); g.addColorStop(1, '#7fd6ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, W(), H());
        const r = rng(71); for (let i = 0; i < 26; i++) starShape(ctx, r() * W(), r() * H(), 6 + r() * 14, 'rgba(255,255,255,.55)', null, r()); },
      under(ctx, s) { const k = sk(s); ctx.fillStyle = '#fff'; ctx.fillRect(s.x - 10 * k, s.y - 10 * k, s.w + 20 * k, s.h + 20 * k); },
      over(ctx, s, i) { const k = sk(s), L = [['Tips Pose', 'biar viral'], ['Ramalan:', 'hari ini kamu cakep'], ['Bonus!', 'stiker gratis'], ['Eksklusif', 'gaya kekinian']][i % 4];
        ctx.save(); ctx.translate(s.x + 18 * k, s.y + s.h - 70 * k); ctx.rotate(-.06);
        ctx.fillStyle = '#ffe600'; rr(ctx, 0, 0, 200 * k, 56 * k, 8 * k); ctx.fill();
        text(ctx, L[0], 12 * k, 18 * k, { size: 20 * k, fam: BEBAS, weight: 400, color: '#ff1f7a', align: 'left', maxW: 180 * k });
        text(ctx, L[1], 12 * k, 40 * k, { size: 15 * k, fam: POP, weight: 700, color: '#111', align: 'left', maxW: 180 * k }); ctx.restore(); },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, 'GAUL!', cx, hx(r, .48), { size: r.h * .74, fam: BEBAS, weight: 400, color: '#fff', maxW: r.w * .9, stroke: '#ff1f7a', strokeW: 8 * k, ls: .06 });
        text(ctx, 'MAJALAH REMAJA ' + up(brandTxt(T)), cx, hx(r, .92), { size: 13 * k, fam: GROT, weight: 700, color: '#fff', ls: .2, maxW: r.w * .9 }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, up(tt(T, 'Cover Star Minggu Ini')), cx, hx(r, .28), { size: 54 * k, fam: BEBAS, weight: 400, color: '#fff', maxW: r.w * .88, stroke: '#111', strokeW: 6 * k });
        text(ctx, ff(T, 'Plus: 10 gaya foto yang lagi hits'), cx, hx(r, .54), { size: 22 * k, fam: POP, weight: 800, color: '#111', maxW: r.w * .88 });
        const bw = Math.min(120, r.w * .2); ctx.fillStyle = '#fff'; ctx.fillRect(r.x + r.w - bw - 30 * k, hx(r, .7), bw + 12, r.h * .22); barcode(ctx, r.x + r.w - bw - 24 * k, hx(r, .72), bw, r.h * .16, 4);
        text(ctx, T.hashtag, r.x + 30 * k, hx(r, .82), { size: 18 * k, fam: POP, weight: 800, color: '#fff', align: 'left', maxW: r.w * .6 }); } }
  ];

  /* =============================== LUCU =============================== */
  const LUCU = [
    { id: 'lucu-dicari', name: 'DICARI!', cat: 'lucu', radius: 0,
      bg(ctx) { fillBg(ctx, '#3b2414'); const r = rng(12); for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(0,0,0,${(r() * .25).toFixed(2)})`; ctx.fillRect(0, r() * H(), W(), 2 + r() * 6); } },
      panel(ctx, p) { const m = p.w * .045, x = p.x + m, y = m, w = p.w - m * 2, h = (p.h || H()) - m * 2;
        shadowOn(ctx, 'rgba(0,0,0,.5)', 30, 10); ctx.fillStyle = '#ead7b0'; ctx.fillRect(x, y, w, h); shadowOff(ctx);
        const g = ctx.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * .3, x + w / 2, y + h / 2, Math.max(w, h) * .7); g.addColorStop(0, 'rgba(120,70,20,0)'); g.addColorStop(1, 'rgba(120,70,20,.4)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#7a7a7a'; [[x + 18, y + 18], [x + w - 18, y + 18]].forEach(([a, b]) => { ctx.beginPath(); ctx.arc(a, b, 7, 0, TAU); ctx.fill(); }); },
      under(ctx, s) { const k = sk(s); ctx.strokeStyle = '#3b2414'; ctx.lineWidth = 5 * k; ctx.strokeRect(s.x - 6 * k, s.y - 6 * k, s.w + 12 * k, s.h + 12 * k); },
      over(ctx, s) { ctx.fillStyle = 'rgba(140,90,30,.25)'; ctx.fillRect(s.x, s.y, s.w, s.h); },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, 'DICARI!', cx, hx(r, .5), { size: r.h * .7, fam: PLAY, weight: 800, color: '#3b2414', maxW: r.w * .8, ls: .08 });
        text(ctx, 'KARENA TERLALU KECE', cx, hx(r, .93), { size: 15 * k, fam: GROT, weight: 700, color: '#6b3a16', ls: .25, maxW: r.w * .8 }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, 'HADIAH', cx, hx(r, .16), { size: 24 * k, fam: GROT, weight: 700, color: '#6b3a16', ls: .4 });
        text(ctx, tt(T, '1.000.000 LIKES'), cx, hx(r, .38), { size: 62 * k, fam: PLAY, weight: 800, color: '#3b2414', maxW: r.w * .8 });
        text(ctx, ff(T, 'Terakhir terlihat sedang senyum di depan kamera'), cx, hx(r, .58), { size: 18 * k, fam: CORM, weight: '600 italic', color: '#4b2a12', maxW: r.w * .8 });
        text(ctx, 'Lapor ke ' + brandTxt(T) + '  ·  ' + T.date, cx, hx(r, .76), { size: 14 * k, fam: GROT, weight: 700, color: '#6b3a16', ls: .1, maxW: r.w * .8 }); } },

    { id: 'lucu-tiket', name: 'Boarding Pass', cat: 'lucu', radius: 10,
      bg(ctx) { vgrad(ctx, '#1d3a8a', '#3d6fe0'); const r = rng(8); ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.setLineDash([10, 14]); ctx.lineWidth = 3;
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-50, r() * H()); ctx.quadraticCurveTo(W() / 2, r() * H(), W() + 50, r() * H()); ctx.stroke(); } ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 3; i++) { const x = r() * W(), y = r() * H(); ctx.save(); ctx.translate(x, y); ctx.rotate(-.5 + r()); ctx.font = '38px sans-serif'; ctx.fillText('✈', 0, 0); ctx.restore(); } },
      under(ctx, s) { const k = sk(s); shadowOn(ctx, 'rgba(0,0,0,.3)', 18, 6); ctx.fillStyle = '#fff'; rr(ctx, s.x - 14 * k, s.y - 14 * k, s.w + 28 * k, s.h + 28 * k, 16 * k); ctx.fill(); shadowOff(ctx); },
      over(ctx, s, i) { const k = sk(s); ctx.fillStyle = '#ff7a18'; rr(ctx, s.x + 12 * k, s.y + 12 * k, 120 * k, 34 * k, 17 * k); ctx.fill();
        text(ctx, 'SEAT ' + (i + 1) + ['A', 'C', 'D', 'F'][i % 4], s.x + 72 * k, s.y + 30 * k, { size: 17 * k, fam: GROT, weight: 700, color: '#fff' }); },
      header(ctx, r, T) { const k = ks(r), m = r.w * .05, x = r.x + m, w = r.w - m * 2;
        ctx.fillStyle = '#fff'; rr(ctx, x, r.y + r.h * .1, w, r.h * .8, 16 * k); ctx.fill();
        ctx.fillStyle = '#ff7a18'; rr(ctx, x, r.y + r.h * .1, w * .28, r.h * .8, 16 * k); ctx.fill(); ctx.fillRect(x + w * .2, r.y + r.h * .1, w * .08, r.h * .8);
        text(ctx, up(brandTxt(T)) + ' AIR', x + w * .14, hx(r, .5), { size: r.h * .24, fam: BEBAS, weight: 400, color: '#fff', maxW: w * .24 });
        text(ctx, 'GALAU', x + w * .42, hx(r, .44), { size: r.h * .3, fam: BEBAS, weight: 400, color: '#1d3a8a', maxW: w * .2 });
        text(ctx, '✈', x + w * .6, hx(r, .44), { size: r.h * .28, color: '#ff7a18' });
        text(ctx, 'BAHAGIA', x + w * .8, hx(r, .44), { size: r.h * .3, fam: BEBAS, weight: 400, color: '#1d3a8a', maxW: w * .26 });
        text(ctx, 'DARI', x + w * .42, hx(r, .74), { size: 11 * k, fam: GROT, weight: 700, color: '#8a96b8', ls: .2 }); text(ctx, 'KE', x + w * .8, hx(r, .74), { size: 11 * k, fam: GROT, weight: 700, color: '#8a96b8', ls: .2 }); },
      footer(ctx, r, T) { const k = ks(r), m = r.w * .05, x = r.x + m, w = r.w - m * 2, cx = r.x + r.w / 2;
        ctx.fillStyle = '#fff'; rr(ctx, x, r.y + r.h * .06, w, r.h * .84, 16 * k); ctx.fill();
        ctx.strokeStyle = '#cfd6ea'; ctx.setLineDash([8 * k, 8 * k]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 20 * k, hx(r, .5)); ctx.lineTo(x + w - 20 * k, hx(r, .5)); ctx.stroke(); ctx.setLineDash([]);
        [['PENUMPANG', tt(T, 'Bestie Kece')], ['TANGGAL', T.date], ['GATE', 'ELS-01']].forEach(([a, b], j) => {
          const xx = x + w * (.06 + j * .34); text(ctx, a, xx, hx(r, .17), { size: 11 * k, fam: GROT, weight: 700, color: '#8a96b8', align: 'left', ls: .2 });
          text(ctx, b, xx, hx(r, .34), { size: 22 * k, fam: POP, weight: 800, color: '#1d3a8a', align: 'left', maxW: w * .3 }); });
        barcode(ctx, x + w * .08, hx(r, .6), w * .5, r.h * .22, 21, '#1d3a8a');
        text(ctx, T.hashtag || 'Penerbangan menuju kenangan', x + w * .94, hx(r, .72), { size: 16 * k, fam: POP, weight: 700, color: '#ff7a18', align: 'right', maxW: w * .34 }); } },

    { id: 'lucu-meme', name: 'Caption Meme', cat: 'lucu', radius: 0,
      bg(ctx) { fillBg(ctx, '#111'); },
      under(ctx, s) { const k = sk(s); ctx.fillStyle = '#fff'; ctx.fillRect(s.x - 4 * k, s.y - 4 * k, s.w + 8 * k, s.h + 8 * k); },
      over(ctx, s, i) { const k = sk(s), M = [['AKU SAAT', 'LIHAT DISKON LAPTOP'], ['NIATNYA SERVIS', 'EH MALAH FOTO'], ['POV:', 'FOTO PALING KECE'], ['KATANYA', 'CUMA MAMPIR']][i % 4];
        const o = { size: Math.min(64, s.w * .1) * Math.max(1, k * .9), fam: BEBAS, weight: 400, color: '#fff', stroke: '#000', strokeW: 7 * k, maxW: s.w * .92, ls: .03 };
        text(ctx, M[0], s.x + s.w / 2, s.y + s.h * .1, o); text(ctx, M[1], s.x + s.w / 2, s.y + s.h * .9, o); },
      header(ctx, r, T) { const k = ks(r); text(ctx, up(tt(T, 'MOMEN TERBAIK')) , r.x + r.w / 2, hx(r, .5), { size: r.h * .5, fam: BEBAS, weight: 400, color: '#fff', maxW: r.w * .9, ls: .06 }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, ff(T, 'ketawa dulu, mikir belakangan'), cx, hx(r, .26), { size: 26 * k, fam: POP, weight: 700, color: '#ddd', maxW: r.w * .9 });
        text(ctx, T.hashtag, cx, hx(r, .48), { size: 18 * k, fam: POP, weight: 700, color: '#ff7a18', maxW: r.w * .9 });
        brand(ctx, T, cx, hx(r, .76), r.w * .22, r.h * .14, { color: '#fff', weight: 800 }); } },

    { id: 'lucu-sertifikat', name: 'Sertifikat Fotogenik', cat: 'lucu', radius: 0,
      bg(ctx) { fillBg(ctx, '#fbf7ec');
        ctx.strokeStyle = 'rgba(30,70,120,.10)'; ctx.lineWidth = 1.2; for (let i = 0; i < 40; i++) { ctx.beginPath(); for (let x = 0; x <= W(); x += 10) ctx.lineTo(x, H() * i / 40 + Math.sin(x / 30 + i) * 12); ctx.stroke(); }
        const m = 24, g = TK.goldGrad(ctx, 0, 0, W(), H()); ctx.strokeStyle = g; ctx.lineWidth = 12; ctx.strokeRect(m, m, W() - m * 2, H() - m * 2); ctx.lineWidth = 2; ctx.strokeRect(m + 16, m + 16, W() - m * 2 - 32, H() - m * 2 - 32); },
      under(ctx, s) { const k = sk(s); ctx.fillStyle = '#fff'; ctx.fillRect(s.x - 8 * k, s.y - 8 * k, s.w + 16 * k, s.h + 16 * k); ctx.strokeStyle = TK.goldGrad(ctx, s.x, s.y, s.x + s.w, s.y + s.h); ctx.lineWidth = 4 * k; ctx.strokeRect(s.x - 8 * k, s.y - 8 * k, s.w + 16 * k, s.h + 16 * k); },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, 'SERTIFIKAT', cx, hx(r, .44), { size: r.h * .42, fam: PLAY, weight: 800, color: '#1e3a6b', ls: .2, maxW: r.w * .82 });
        text(ctx, 'PENGHARGAAN RESMI ' + up(brandTxt(T)) + ' PHOTOBOOTH', cx, hx(r, .82), { size: 13 * k, fam: GROT, weight: 700, color: '#a8822a', ls: .2, maxW: r.w * .82 }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, 'diberikan kepada orang', cx, hx(r, .12), { size: 18 * k, fam: CORM, weight: '600 italic', color: '#4a5a7a' });
        text(ctx, tt(T, 'Paling Fotogenik'), cx, hx(r, .32), { size: 54 * k, fam: VIBES, weight: 400, color: '#1e3a6b', maxW: r.w * .8 });
        text(ctx, ff(T, 'atas senyum yang bikin kamera betah'), cx, hx(r, .5), { size: 18 * k, fam: CORM, weight: '600 italic', color: '#4a5a7a', maxW: r.w * .78 });
        const sx = r.x + r.w * .78, sy = hx(r, .74), R = Math.min(r.h * .17, 48 * k);
        [-1, 1].forEach(d => { ctx.fillStyle = '#c8202a'; ctx.beginPath(); ctx.moveTo(sx + d * R * .3, sy); ctx.lineTo(sx + d * R * .7, sy + R * 1.4); ctx.lineTo(sx + d * R * .2, sy + R * 1.15); ctx.lineTo(sx, sy + R * 1.4); ctx.closePath(); ctx.fill(); });
        starShape(ctx, sx, sy, R, TK.goldGrad(ctx, sx - R, sy - R, sx + R, sy + R), '#a8822a', 0);
        text(ctx, '★', sx, sy + 2, { size: R * .6, color: '#fff' });
        ctx.fillStyle = '#4a5a7a'; ctx.fillRect(r.x + r.w * .12, hx(r, .8), r.w * .3, 1.5);
        text(ctx, T.date, r.x + r.w * .27, hx(r, .7), { size: 20 * k, fam: CAV, weight: 700, color: '#1e3a6b', maxW: r.w * .3 });
        text(ctx, 'TANGGAL', r.x + r.w * .27, hx(r, .88), { size: 11 * k, fam: GROT, weight: 700, color: '#4a5a7a', ls: .25 }); } },

    { id: 'lucu-struk', name: 'Struk Belanja', cat: 'lucu', radius: 0,
      bg(ctx) { fillBg(ctx, '#e7e2d8'); noise(ctx, .05, 19, '40,40,40'); },
      panel(ctx, p) { const m = p.w * .07, x = p.x + m, w = p.w - m * 2, h = (p.h || H());
        shadowOn(ctx, 'rgba(0,0,0,.25)', 22, 8); ctx.fillStyle = '#fffefa'; ctx.fillRect(x, 26, w, h - 52); shadowOff(ctx);
        zigzagEdge(ctx, x, 26, w, false, 14, '#fffefa'); zigzagEdge(ctx, x, h - 26, w, true, 14, '#fffefa'); },
      under(ctx, s) { ctx.fillStyle = '#111'; ctx.fillRect(s.x - 2, s.y - 2, s.w + 4, s.h + 4); },
      over(ctx, s) { ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = 'rgba(128,128,128,.55)'; ctx.fillRect(s.x, s.y, s.w, s.h); ctx.restore(); },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, up(brandTxt(T)) + ' STORE', cx, hx(r, .38), { size: r.h * .34, fam: MONO, weight: 700, color: '#111', maxW: r.w * .76 });
        text(ctx, 'PUSAT BELANJA KOMPUTER', cx, hx(r, .62), { size: 13 * k, fam: MONO, weight: 700, color: '#333', maxW: r.w * .76 });
        text(ctx, T.date + '   KASIR: BESTIE', cx, hx(r, .82), { size: 12 * k, fam: MONO, weight: 600, color: '#555', maxW: r.w * .76 }); },
      footer(ctx, r, T) { const k = ks(r), x0 = r.x + r.w * .14, x1 = r.x + r.w * .86, cx = r.x + r.w / 2, fs = 15 * k;
        const rows = [['Senyum manis', 'x1', 'Rp0'], ['Pose kece', 'x4', 'Rp0'], ['Laptop impian (wishlist)', 'x1', '???'], ['Kenangan', '∞', 'GRATIS']];
        ctx.fillStyle = '#111'; ctx.fillRect(x0, hx(r, .04), x1 - x0, 1.5);
        rows.forEach((row, j) => { const y = hx(r, .12 + j * .09); text(ctx, row[0], x0, y, { size: fs, fam: MONO, weight: 600, color: '#111', align: 'left', maxW: (x1 - x0) * .6 }); text(ctx, row[1], x0 + (x1 - x0) * .66, y, { size: fs, fam: MONO, weight: 600, color: '#111' }); text(ctx, row[2], x1, y, { size: fs, fam: MONO, weight: 700, color: '#111', align: 'right' }); });
        ctx.setLineDash([5, 5]); ctx.strokeStyle = '#111'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0, hx(r, .5)); ctx.lineTo(x1, hx(r, .5)); ctx.stroke(); ctx.setLineDash([]);
        text(ctx, 'TOTAL', x0, hx(r, .58), { size: fs * 1.4, fam: MONO, weight: 700, color: '#111', align: 'left' }); text(ctx, up(tt(T, 'BAHAGIA')), x1, hx(r, .58), { size: fs * 1.4, fam: MONO, weight: 700, color: '#111', align: 'right', maxW: (x1 - x0) * .6 });
        barcode(ctx, x0 + (x1 - x0) * .15, hx(r, .68), (x1 - x0) * .7, r.h * .12, 31);
        text(ctx, '*** ' + (ff(T, 'Terima kasih, datang lagi ya!')) + ' ***', cx, hx(r, .9), { size: fs * .9, fam: MONO, weight: 600, color: '#111', maxW: x1 - x0 }); } },

    { id: 'lucu-vcall', name: 'Video Call', cat: 'lucu', radius: 18,
      bg(ctx) { vgrad(ctx, '#1b1d24', '#101116'); },
      under(ctx, s) { const k = sk(s); ctx.fillStyle = '#2a2d38'; rr(ctx, s.x - 6 * k, s.y - 6 * k, s.w + 12 * k, s.h + 12 * k, 22 * k); ctx.fill(); },
      over(ctx, s, i) { const k = sk(s), names = ['Kamu', 'Bestie', 'Si Paling Kece', 'Yang Telat'];
        ctx.fillStyle = 'rgba(0,0,0,.55)'; rr(ctx, s.x + 12 * k, s.y + s.h - 46 * k, Math.min(s.w * .6, 200 * k), 34 * k, 10 * k); ctx.fill();
        text(ctx, '🎤 ' + names[i % 4], s.x + 22 * k, s.y + s.h - 28 * k, { size: 16 * k, fam: POP, weight: 600, color: '#fff', align: 'left', maxW: s.w * .55 });
        if (i === 0) { ctx.strokeStyle = '#3ddc84'; ctx.lineWidth = 5 * k; rr(ctx, s.x, s.y, s.w, s.h, 18); ctx.stroke(); } },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        ctx.fillStyle = '#e5484d'; ctx.beginPath(); ctx.arc(r.x + r.w * .08, hx(r, .5), 8 * k, 0, TAU); ctx.fill();
        text(ctx, 'REC  ' + (tt(T, 'Rapat penting (bohong)')), r.x + r.w * .11, hx(r, .5), { size: 22 * k, fam: POP, weight: 700, color: '#fff', align: 'left', maxW: r.w * .6 });
        text(ctx, '00:42:17', r.x + r.w * .93, hx(r, .5), { size: 18 * k, fam: MONO, weight: 700, color: '#9aa0ae', align: 'right' }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2, R = Math.min(r.h * .16, 34 * k);
        [['#3a3d48', '🎤'], ['#3a3d48', '📷'], ['#e5484d', '✆'], ['#3a3d48', '💬']].forEach(([c, ic], j) => { const x = cx + (j - 1.5) * R * 2.8; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, hx(r, .3), R, 0, TAU); ctx.fill(); text(ctx, ic, x, hx(r, .3) + 1, { size: R * .9, color: '#fff' }); });
        text(ctx, ff(T, 'Sinyal kuat, senyum lebih kuat'), cx, hx(r, .62), { size: 22 * k, fam: POP, weight: 600, color: '#d7dbe5', maxW: r.w * .86 });
        brand(ctx, T, cx, hx(r, .84), r.w * .2, r.h * .12, { color: '#fff', weight: 800 }); } }
  ];

  /* =============================== ANIME (orisinal) =============================== */
  const ANIME = [
    { id: 'anime-manga', name: 'Panel Manga', cat: 'anime', radius: 0,
      bg(ctx) { fillBg(ctx, '#fff'); speedLines(ctx, W() / 2, H() / 2, Math.min(W(), H()) * .42, Math.hypot(W(), H()), 160, 'rgba(0,0,0,.85)', 3, .006); },
      under(ctx, s) { const k = sk(s); ctx.fillStyle = '#fff'; ctx.fillRect(s.x - 16 * k, s.y - 16 * k, s.w + 32 * k, s.h + 32 * k); ctx.fillStyle = '#111'; ctx.fillRect(s.x - 8 * k, s.y - 8 * k, s.w + 16 * k, s.h + 16 * k); },
      over(ctx, s, i) { const k = sk(s);
        screentone(ctx, s.x, s.y + s.h * .8, s.w, s.h * .2, 9 * k, 'rgba(0,0,0,.16)', true);
        const t = ['ドキドキ', 'キラッ', 'ドン!', 'ワクワク'][i % 4];
        text(ctx, t, s.x + s.w - 20 * k, s.y + 46 * k, { size: 40 * k, fam: JP, weight: 900, color: '#fff', align: 'right', stroke: '#111', strokeW: 8 * k });
        if (i % 2 === 0) { bubble(ctx, s.x + 110 * k, s.y + 60 * k, 190 * k, 84 * k, s.x + 150 * k, s.y + 140 * k, '#fff', '#111', 4 * k);
          text(ctx, ['Yosh!', 'Ayo foto!', 'Sugoi!', 'Kawaii~'][i % 4], s.x + 110 * k, s.y + 60 * k, { size: 26 * k, fam: FRED, weight: 700, color: '#111', maxW: 160 * k }); } },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        ctx.fillStyle = '#111'; ctx.fillRect(r.x + r.w * .08, r.y + r.h * .14, r.w * .84, r.h * .62);
        text(ctx, up(tt(T, 'Babak 1: Pertemuan')), cx, hx(r, .45), { size: r.h * .34, fam: BEBAS, weight: 400, color: '#fff', maxW: r.w * .78, ls: .06 });
        text(ctx, up(brandTxt(T)) + ' COMICS  ·  VOL. 01', cx, hx(r, .9), { size: 13 * k, fam: GROT, weight: 700, color: '#111', ls: .22, maxW: r.w * .84 }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        ctx.fillStyle = '#fff'; ctx.fillRect(r.x + r.w * .06, r.y + r.h * .06, r.w * .88, r.h * .62); ctx.lineWidth = 5 * k; ctx.strokeStyle = '#111'; ctx.strokeRect(r.x + r.w * .06, r.y + r.h * .06, r.w * .88, r.h * .62);
        text(ctx, ff(T, 'Bersambung... di foto berikutnya!'), cx, hx(r, .3), { size: 30 * k, fam: FRED, weight: 700, color: '#111', maxW: r.w * .8 });
        text(ctx, T.hashtag, cx, hx(r, .52), { size: 17 * k, fam: POP, weight: 700, color: '#444', maxW: r.w * .8 });
        text(ctx, T.date, cx, hx(r, .84), { size: 15 * k, fam: GROT, weight: 700, color: '#111', ls: .2, maxW: r.w * .8 }); } },

    { id: 'anime-shonen', name: 'Shonen Battle', cat: 'anime', radius: 0,
      bg(ctx) { const g = ctx.createRadialGradient(W() / 2, H() * .45, 20, W() / 2, H() * .45, Math.hypot(W(), H()) * .6); g.addColorStop(0, '#ffe066'); g.addColorStop(.35, '#ff8a00'); g.addColorStop(1, '#b3160c'); ctx.fillStyle = g; ctx.fillRect(0, 0, W(), H());
        speedLines(ctx, W() / 2, H() * .45, Math.min(W(), H()) * .2, Math.hypot(W(), H()), 110, 'rgba(255,255,255,.35)', 11, .01);
        ctx.strokeStyle = '#fff6a8'; ctx.lineWidth = 6; ctx.lineJoin = 'miter'; const r = rng(4);
        for (let j = 0; j < 4; j++) { let x = r() * W(), y = r() * H() * .4; ctx.beginPath(); ctx.moveTo(x, y); for (let q = 0; q < 6; q++) { x += (r() - .5) * 80; y += 40 + r() * 40; ctx.lineTo(x, y); } ctx.stroke(); } },
      under(ctx, s) { const k = sk(s); ctx.fillStyle = '#111'; ctx.save(); ctx.translate(s.x + s.w / 2, s.y + s.h / 2); ctx.rotate(-.015); ctx.fillRect(-s.w / 2 - 12 * k, -s.h / 2 - 12 * k, s.w + 24 * k, s.h + 24 * k); ctx.restore(); },
      over(ctx, s, i) { const k = sk(s);
        ctx.fillStyle = '#111'; ctx.beginPath(); ctx.moveTo(s.x, s.y + s.h - 50 * k); ctx.lineTo(s.x + 210 * k, s.y + s.h - 50 * k); ctx.lineTo(s.x + 180 * k, s.y + s.h); ctx.lineTo(s.x, s.y + s.h); ctx.fill();
        text(ctx, 'LV. ' + [99, 87, 120, 777][i % 4], s.x + 16 * k, s.y + s.h - 25 * k, { size: 28 * k, fam: BEBAS, weight: 400, color: '#ffe066', align: 'left' });
        text(ctx, ['POWER UP!', 'SERANG!', 'PANTANG MENYERAH', 'MODE SERIUS'][i % 4], s.x + s.w - 12 * k, s.y + 36 * k, { size: 36 * k, fam: BEBAS, weight: 400, color: '#fff', align: 'right', stroke: '#b3160c', strokeW: 6 * k, maxW: s.w * .7 }); },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, up(tt(T, 'Petualangan Dimulai!')), cx, hx(r, .46), { size: r.h * .48, fam: BEBAS, weight: 400, color: '#fff', maxW: r.w * .9, stroke: '#111', strokeW: 9 * k, ls: .04 });
        text(ctx, 'EPISODE ' + (new Date().getDate()) + '  ·  ' + up(brandTxt(T)), cx, hx(r, .88), { size: 14 * k, fam: GROT, weight: 700, color: '#111', ls: .25, maxW: r.w * .86 }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        burst(ctx, cx, hx(r, .34), r.w * .42, r.h * .3, 16, '#fff', '#111', 5 * k);
        text(ctx, ff(T, 'Kru terkuat sudah berkumpul!'), cx, hx(r, .34), { size: 30 * k, fam: FRED, weight: 700, color: '#111', maxW: r.w * .6 });
        text(ctx, T.hashtag, cx, hx(r, .74), { size: 20 * k, fam: POP, weight: 800, color: '#fff', maxW: r.w * .86, stroke: '#111', strokeW: 4 * k }); } },

    { id: 'anime-ninja', name: 'Gulungan Ninja', cat: 'anime', radius: 0,
      bg(ctx) { vgrad(ctx, '#1f2a2e', '#2f3f3a', '#14191b'); const r = rng(14);
        ctx.fillStyle = 'rgba(120,170,110,.16)'; for (let i = 0; i < 7; i++) { const x = r() * W(); ctx.fillRect(x, 0, 18 + r() * 14, H()); for (let y = 60 + r() * 80; y < H(); y += 140 + r() * 60) ctx.fillRect(x - 3, y, 24 + 14 + 6, 5); }
        ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.beginPath(); ctx.arc(W() * .82, H() * .12, W() * .14, 0, TAU); ctx.fill();
        for (let i = 0; i < 6; i++) shuriken(ctx, r() * W(), r() * H(), 16 + r() * 14, r() * 3, 'rgba(160,170,185,.35)'); },
      under(ctx, s) { const k = sk(s); ctx.fillStyle = '#f2e4c4'; ctx.fillRect(s.x - 12 * k, s.y - 12 * k, s.w + 24 * k, s.h + 24 * k); ctx.fillStyle = '#7a2a18'; ctx.fillRect(s.x - 5 * k, s.y - 5 * k, s.w + 10 * k, s.h + 10 * k); },
      over(ctx, s, i) { const k = sk(s); shuriken(ctx, s.x + s.w - 8 * k, s.y + 10 * k, 30 * k, i * .7, '#5b6472'); text(ctx, '忍', s.x + 26 * k, s.y + s.h - 30 * k, { size: 44 * k, fam: JP, weight: 900, color: '#fff', stroke: '#7a2a18', strokeW: 6 * k }); },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2, m = r.w * .1;
        scroll(ctx, r.x + m, r.y + r.h * .18, r.w - m * 2, r.h * .6);
        text(ctx, up(tt(T, 'Misi Rahasia')), cx, hx(r, .48), { size: r.h * .3, fam: PLAY, weight: 800, color: '#3b1e0c', maxW: r.w * .66, ls: .06 }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2, m = r.w * .1;
        scroll(ctx, r.x + m, r.y + r.h * .1, r.w - m * 2, r.h * .5);
        text(ctx, ff(T, 'Misi berhasil: foto kece didapat!'), cx, hx(r, .3), { size: 26 * k, fam: CORM, weight: '600 italic', color: '#3b1e0c', maxW: r.w * .6 });
        seal(ctx, r.x + r.w - m - 10 * k, hx(r, .3), Math.min(70 * k, r.h * .34), 'ELS');
        text(ctx, [T.date, T.hashtag].filter(Boolean).join('  ·  '), cx, hx(r, .8), { size: 16 * k, fam: GROT, weight: 700, color: '#e6d6b0', ls: .12, maxW: r.w * .86 }); } },

    { id: 'anime-kawaii', name: 'Anime Kawaii', cat: 'anime', radius: 30,
      bg(ctx) { vgrad(ctx, '#ffd6ec', '#e9d4ff', '#cfe8ff'); const r = rng(52);
        for (let i = 0; i < 60; i++) { const x = r() * W(), y = r() * H(); if (i % 3) sparkle(ctx, x, y, 5 + r() * 10, '#fff'); else heartSticker(ctx, x, y, 10 + r() * 14, 'rgba(255,120,180,.55)', null, r() - .5); }
        for (let i = 0; i < 4; i++) catFace(ctx, r() * W(), r() * H(), 26 + r() * 10, 'rgba(255,255,255,.85)'); },
      under(ctx, s) { const k = sk(s); shadowOn(ctx, 'rgba(200,100,180,.3)', 20, 6); ctx.fillStyle = '#fff'; rr(ctx, s.x - 14 * k, s.y - 14 * k, s.w + 28 * k, s.h + 28 * k, 40 * k); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = '#ff9fcf'; ctx.lineWidth = 4 * k; ctx.setLineDash([2, 10 * k]); ctx.lineCap = 'round'; rr(ctx, s.x - 6 * k, s.y - 6 * k, s.w + 12 * k, s.h + 12 * k, 34 * k); ctx.stroke(); ctx.setLineDash([]); },
      over(ctx, s, i) { const k = sk(s); catFace(ctx, s.x + (i % 2 ? s.w - 6 * k : 6 * k), s.y + s.h - 6 * k, 40 * k, '#fff');
        text(ctx, ['かわいい', 'すき', 'にゃん', 'ハッピー'][i % 4], s.x + s.w / 2, s.y + 30 * k, { size: 30 * k, fam: JP, weight: 800, color: '#fff', stroke: '#ff6fb1', strokeW: 6 * k }); },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, tt(T, 'Kawaii Desu!'), cx, hx(r, .46), { size: r.h * .44, fam: FRED, weight: 700, color: '#fff', maxW: r.w * .86, stroke: '#ff6fb1', strokeW: 8 * k });
        text(ctx, '☆ ' + up(brandTxt(T)) + ' ☆ ' + T.date, cx, hx(r, .86), { size: 13 * k, fam: GROT, weight: 700, color: '#b25ea0', ls: .16, maxW: r.w * .86 }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        ctx.fillStyle = 'rgba(255,255,255,.85)'; rr(ctx, r.x + r.w * .08, r.y + r.h * .1, r.w * .84, r.h * .5, 30 * k); ctx.fill();
        text(ctx, ff(T, 'teman terbaik selamanya~'), cx, hx(r, .35), { size: 30 * k, fam: FRED, weight: 700, color: '#d14f98', maxW: r.w * .76 });
        text(ctx, T.hashtag, cx, hx(r, .74), { size: 18 * k, fam: POP, weight: 700, color: '#8a5bc4', maxW: r.w * .86 }); } },

    { id: 'anime-quest', name: 'Isekai Quest', cat: 'anime', radius: 0,
      bg(ctx) { vgrad(ctx, '#0b1a3a', '#173a6b', '#0b1a3a'); const r = rng(66);
        for (let i = 0; i < 80; i++) { ctx.fillStyle = `rgba(255,255,255,${(.2 + r() * .6).toFixed(2)})`; const z = 2 + Math.floor(r() * 3); ctx.fillRect(Math.floor(r() * W() / 4) * 4, Math.floor(r() * H() / 4) * 4, z, z); } },
      under(ctx, s) { const k = sk(s), px = Math.max(4, Math.round(6 * k)); pixelFrame(ctx, s.x, s.y, s.w, s.h, px, '#f2f2f2', '#2b4c8c'); },
      over(ctx, s, i) { const k = sk(s), bw = Math.min(s.w * .5, 220 * k), x = s.x + 12 * k, y = s.y + 12 * k;
        ctx.fillStyle = 'rgba(10,20,50,.8)'; ctx.fillRect(x, y, bw + 20 * k, 62 * k); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(x, y, bw + 20 * k, 62 * k);
        text(ctx, 'HP', x + 10 * k, y + 18 * k, { size: 15 * k, fam: MONO, weight: 700, color: '#ff6b6b', align: 'left' }); bar(ctx, x + 40 * k, y + 10 * k, bw - 30 * k, 16 * k, [1, .82, .95, .7][i % 4], '#ff4d4d');
        text(ctx, 'MP', x + 10 * k, y + 44 * k, { size: 15 * k, fam: MONO, weight: 700, color: '#6bb6ff', align: 'left' }); bar(ctx, x + 40 * k, y + 36 * k, bw - 30 * k, 16 * k, [.6, 1, .75, .9][i % 4], '#3d8bff'); },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2, m = r.w * .06;
        ctx.fillStyle = 'rgba(10,20,50,.9)'; ctx.fillRect(r.x + m, r.y + r.h * .14, r.w - m * 2, r.h * .66); ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 4 * k; ctx.strokeRect(r.x + m, r.y + r.h * .14, r.w - m * 2, r.h * .66);
        text(ctx, '★ ' + up(tt(T, 'Quest Selesai!')) + ' ★', cx, hx(r, .47), { size: r.h * .3, fam: MONO, weight: 700, color: '#ffd34d', maxW: r.w * .8 }); },
      footer(ctx, r, T) { const k = ks(r), m = r.w * .06, x = r.x + m, w = r.w - m * 2, fs = 17 * k;
        ctx.fillStyle = 'rgba(10,20,50,.9)'; ctx.fillRect(x, r.y + r.h * .06, w, r.h * .82); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 * k; ctx.strokeRect(x, r.y + r.h * .06, w, r.h * .82);
        const rows = [['NAMA', 'Bestie ' + brandTxt(T)], ['KELAS', 'Pemburu Momen'], ['SKILL', 'Senyum Mematikan'], ['HADIAH', ff(T, '+999 Kenangan')]];
        rows.forEach(([a, b], j) => { const y = hx(r, .18 + j * .17); text(ctx, '▶ ' + a, x + 20 * k, y, { size: fs, fam: MONO, weight: 700, color: '#9fc4ff', align: 'left' }); text(ctx, b, x + w * .38, y, { size: fs, fam: MONO, weight: 700, color: '#fff', align: 'left', maxW: w * .58 }); });
        text(ctx, T.date, x + w - 16 * k, hx(r, .82), { size: 13 * k, fam: MONO, weight: 700, color: '#ffd34d', align: 'right' }); } },

    { id: 'anime-sakura', name: 'Sakura Senja', cat: 'anime', radius: 16,
      bg(ctx) { vgrad(ctx, '#ff9a8b', '#ffc3a0', '#ffe4c4'); const r = rng(27);
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(W() * .5, H() * .55, W() * .3, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(120,50,70,.35)'; ctx.beginPath(); ctx.moveTo(0, H()); for (let x = 0; x <= W(); x += 40) ctx.lineTo(x, H() * .86 - Math.sin(x / 120) * 30 - r() * 10); ctx.lineTo(W(), H()); ctx.fill();
        for (let i = 0; i < 70; i++) petal(ctx, r() * W(), r() * H(), 6 + r() * 10, r() * TAU, r() > .5 ? 'rgba(255,190,210,.95)' : 'rgba(255,255,255,.9)'); },
      under(ctx, s) { const k = sk(s); shadowOn(ctx, 'rgba(150,60,80,.3)', 22, 6); ctx.fillStyle = '#fff8f6'; rr(ctx, s.x - 12 * k, s.y - 12 * k, s.w + 24 * k, s.h + 24 * k, 22 * k); ctx.fill(); shadowOff(ctx); },
      over(ctx, s, i) { const k = sk(s), r = rng(90 + i); for (let j = 0; j < 5; j++) petal(ctx, s.x + r() * s.w, s.y + r() * s.h * .3, 8 * k + r() * 6 * k, r() * TAU, 'rgba(255,182,206,.9)'); },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, '桜', r.x + r.w * .12, hx(r, .5), { size: r.h * .5, fam: JP, weight: 800, color: 'rgba(255,255,255,.8)' });
        text(ctx, tt(T, 'Musim Bersamamu'), cx, hx(r, .46), { size: r.h * .36, fam: CORM, weight: '600 italic', color: '#7a2e44', maxW: r.w * .7 });
        text(ctx, up(brandTxt(T)) + '  ·  ' + T.date, cx, hx(r, .84), { size: 13 * k, fam: GROT, weight: 700, color: '#9b4a5f', ls: .2, maxW: r.w * .8 }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, ff(T, 'setiap kelopak menyimpan cerita'), cx, hx(r, .3), { size: 30 * k, fam: CAV, weight: 700, color: '#7a2e44', maxW: r.w * .86 });
        text(ctx, T.hashtag, cx, hx(r, .52), { size: 17 * k, fam: POP, weight: 700, color: '#fff', maxW: r.w * .86, shadow: 'rgba(120,40,60,.4)' });
        brand(ctx, T, cx, hx(r, .78), r.w * .22, r.h * .13, { color: '#fff', weight: 800, shadow: 'rgba(120,40,60,.4)' }); } },

    { id: 'anime-harta', name: 'Peta Harta Karun', cat: 'anime', radius: 0,
      bg(ctx) { fillBg(ctx, '#e6cf9c'); noise(ctx, .1, 45, '100,70,30'); vignette(ctx, '100,60,20', .45); const r = rng(7);
        ctx.strokeStyle = 'rgba(110,70,30,.35)'; ctx.lineWidth = 3; ctx.setLineDash([12, 12]); ctx.beginPath(); ctx.moveTo(W() * .1, H() * .95);
        for (let i = 1; i <= 6; i++) ctx.quadraticCurveTo(r() * W(), H() * (1 - i * .15), r() * W(), H() * (1 - i * .16)); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(80,120,150,.18)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(r() * W(), r() * H(), 60 + r() * 90, 30 + r() * 50, r() * 3, 0, TAU); ctx.fill(); }
        compass(ctx, W() * .86, H() * .9, Math.min(W(), H()) * .07); },
      under(ctx, s, i) { const k = sk(s), r = rng(200 + i); ctx.fillStyle = '#4a2e14';
        ctx.beginPath(); const pts = 26; for (let j = 0; j < pts; j++) { const t = j / pts, d = 10 * k + r() * 8 * k; let x, y;
          if (t < .25) { x = s.x + s.w * (t / .25); y = s.y - d; } else if (t < .5) { x = s.x + s.w + d; y = s.y + s.h * ((t - .25) / .25); } else if (t < .75) { x = s.x + s.w * (1 - (t - .5) / .25); y = s.y + s.h + d; } else { x = s.x - d; y = s.y + s.h * (1 - (t - .75) / .25); }
          ctx.lineTo(x, y); } ctx.closePath(); ctx.fill(); },
      over(ctx, s, i) { const k = sk(s); if (i === 0 || i === 3) { ctx.strokeStyle = '#b3261e'; ctx.lineWidth = 9 * k; ctx.lineCap = 'round'; const x = s.x + s.w - 40 * k, y = s.y + 40 * k, d = 20 * k; ctx.beginPath(); ctx.moveTo(x - d, y - d); ctx.lineTo(x + d, y + d); ctx.moveTo(x + d, y - d); ctx.lineTo(x - d, y + d); ctx.stroke(); } },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, up(tt(T, 'Petualangan Laut')), cx, hx(r, .44), { size: r.h * .42, fam: PLAY, weight: 800, color: '#4a2e14', maxW: r.w * .86, ls: .06 });
        text(ctx, '~ ' + (T.date) + ' ~', cx, hx(r, .82), { size: 18 * k, fam: CORM, weight: '600 italic', color: '#6b4a2a', maxW: r.w * .86 }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, ff(T, 'Harta paling berharga: kru yang setia'), cx, hx(r, .3), { size: 32 * k, fam: CAV, weight: 700, color: '#4a2e14', maxW: r.w * .74 });
        text(ctx, T.hashtag, cx, hx(r, .52), { size: 17 * k, fam: GROT, weight: 700, color: '#6b4a2a', ls: .12, maxW: r.w * .74 });
        brand(ctx, T, cx, hx(r, .76), r.w * .22, r.h * .13, { color: '#4a2e14', weight: 800 }); } },

    { id: 'anime-kru', name: 'Kru Bajak Laut', cat: 'anime', radius: 0,
      bg(ctx) { vgrad(ctx, '#ff9a5a', '#ffcf8a', '#5fb8d8'); const r = rng(81);
        ctx.fillStyle = 'rgba(255,240,200,.85)'; ctx.beginPath(); ctx.arc(W() * .5, H() * .62, W() * .16, 0, TAU); ctx.fill();
        for (let j = 0; j < 4; j++) { const y = H() * (.66 + j * .09); ctx.fillStyle = ['#3f9cc4', '#2d7fb0', '#1f6596', '#164e7a'][j]; ctx.beginPath(); ctx.moveTo(0, H());
          for (let x = 0; x <= W() + 40; x += 40) ctx.lineTo(x, y + Math.sin(x / 60 + j * 2) * 10); ctx.lineTo(W(), H()); ctx.fill(); }
        ctx.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 6; i++) cloud(ctx, r() * W(), H() * (.05 + r() * .3), 40 + r() * 40, 'rgba(255,255,255,.7)');
        ctx.strokeStyle = 'rgba(60,40,30,.5)'; ctx.lineWidth = 3; for (let i = 0; i < 5; i++) { const x = r() * W(), y = H() * (.1 + r() * .3); ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.quadraticCurveTo(x, y - 8, x + 12, y); ctx.moveTo(x + 12, y); ctx.quadraticCurveTo(x + 24, y - 8, x + 36, y); ctx.stroke(); } },
      under(ctx, s) { const k = sk(s); ctx.fillStyle = '#6b3a17'; ctx.fillRect(s.x - 18 * k, s.y - 18 * k, s.w + 36 * k, s.h + 36 * k);
        ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2 * k; for (let y = s.y - 12 * k; y < s.y + s.h + 18 * k; y += 14 * k) { ctx.beginPath(); ctx.moveTo(s.x - 18 * k, y); ctx.lineTo(s.x + s.w + 18 * k, y); ctx.stroke(); }
        ctx.fillStyle = '#f2e4c4'; ctx.fillRect(s.x - 6 * k, s.y - 6 * k, s.w + 12 * k, s.h + 12 * k);
        ctx.fillStyle = '#ffd23f'; [[s.x - 9 * k, s.y - 9 * k], [s.x + s.w + 9 * k, s.y - 9 * k], [s.x - 9 * k, s.y + s.h + 9 * k], [s.x + s.w + 9 * k, s.y + s.h + 9 * k]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 7 * k, 0, TAU); ctx.fill(); }); },
      over(ctx, s, i) { const k = sk(s); if (i % 2) return; text(ctx, ['AHOY!', 'LAYAR TERKEMBANG!', 'KRU TERKUAT!'][i % 3], s.x + s.w - 14 * k, s.y + 36 * k, { size: 32 * k, fam: BEBAS, weight: 400, color: '#fff', align: 'right', stroke: '#6b3a17', strokeW: 6 * k, maxW: s.w * .7 }); },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, up(tt(T, 'Kru Bajak Laut ELS')), cx, hx(r, .46), { size: r.h * .46, fam: BEBAS, weight: 400, color: '#fff', maxW: r.w * .9, stroke: '#6b3a17', strokeW: 9 * k, ls: .05 });
        text(ctx, '⚓  ' + up(brandTxt(T)) + '  ·  ' + T.date + '  ⚓', cx, hx(r, .86), { size: 14 * k, fam: GROT, weight: 700, color: '#6b3a17', ls: .18, maxW: r.w * .86 }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, ff(T, 'Berlayar bareng kru terbaik!'), cx, hx(r, .34), { size: 30 * k, fam: FRED, weight: 700, color: '#fff', maxW: r.w * .5, stroke: '#164e7a', strokeW: 6 * k });
        text(ctx, T.hashtag, cx, hx(r, .66), { size: 18 * k, fam: POP, weight: 800, color: '#fff', maxW: r.w * .5, stroke: '#164e7a', strokeW: 4 * k }); } },

    { id: 'anime-dojo', name: 'Dojo Ninja', cat: 'anime', radius: 0,
      bg(ctx) { vgrad(ctx, '#1b1747', '#3b2a6b', '#141030'); const r = rng(23);
        ctx.fillStyle = 'rgba(255,244,214,.95)'; ctx.beginPath(); ctx.arc(W() * .78, H() * .16, W() * .12, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,244,214,.12)'; ctx.beginPath(); ctx.arc(W() * .78, H() * .16, W() * .2, 0, TAU); ctx.fill();
        for (let i = 0; i < 9; i++) { const x = r() * W(), w = 10 + r() * 10; ctx.fillStyle = 'rgba(20,40,30,.75)'; ctx.fillRect(x, 0, w, H()); for (let y = 40 + r() * 60; y < H(); y += 110 + r() * 50) ctx.fillRect(x - 3, y, w + 6, 4);
          for (let q = 0; q < 3; q++) { const y = r() * H(); ctx.beginPath(); ctx.ellipse(x + w + 14, y, 18, 5, -.5, 0, TAU); ctx.fill(); } }
        for (let i = 0; i < 40; i++) petal(ctx, r() * W(), r() * H(), 5 + r() * 7, r() * TAU, 'rgba(255,170,200,.8)'); },
      under(ctx, s) { const k = sk(s); ctx.fillStyle = '#8a1c1c'; ctx.fillRect(s.x - 14 * k, s.y - 14 * k, s.w + 28 * k, s.h + 28 * k); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3 * k; ctx.strokeRect(s.x - 9 * k, s.y - 9 * k, s.w + 18 * k, s.h + 18 * k); },
      over(ctx, s, i) { const k = sk(s); shuriken(ctx, s.x + 18 * k, s.y + 18 * k, 22 * k, i, '#c9d1de'); text(ctx, ['忍', '絆', '夢', '友'][i % 4], s.x + s.w - 30 * k, s.y + s.h - 34 * k, { size: 46 * k, fam: JP, weight: 900, color: '#fff', stroke: '#8a1c1c', strokeW: 6 * k }); },
      header(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, up(tt(T, 'Tim Ninja ELS')), cx, hx(r, .44), { size: r.h * .44, fam: BEBAS, weight: 400, color: '#fff', maxW: r.w * .8, stroke: '#8a1c1c', strokeW: 8 * k, ls: .08 });
        text(ctx, 'MISI: FOTO KECE  ·  ' + T.date, cx, hx(r, .84), { size: 14 * k, fam: GROT, weight: 700, color: '#ffd23f', ls: .2, maxW: r.w * .86 }); },
      footer(ctx, r, T) { const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, ff(T, 'Satu tim, satu misi!'), cx, hx(r, .34), { size: 30 * k, fam: CORM, weight: '600 italic', color: '#fff', maxW: r.w * .5 });
        text(ctx, T.hashtag, cx, hx(r, .64), { size: 17 * k, fam: POP, weight: 700, color: '#ffb3c8', maxW: r.w * .5 }); } }
  ];

  /* Karakter anime orisinal ELS (lihat stickers.js) muncul di sudut bawah frame anime */
  const CAST = {
    'anime-kru': [['ch-kai', 0], ['ch-momo', 1]], 'anime-dojo': [['ch-rin', 0], ['ch-taro', 1]],
    'anime-shonen': [['ch-taro', 1]], 'anime-ninja': [['ch-rin', 0]], 'anime-harta': [['ch-kai', 1]],
    'anime-kawaii': [['ch-momo', 1]], 'anime-manga': [['ch-taro', 0]], 'anime-quest': [['ch-rin', 1]], 'anime-sakura': [['ch-momo', 0]]
  };
  ANIME.forEach(t => {
    const cast = CAST[t.id], foot = t.footer; if (!cast || !foot) return;
    t.footer = function (ctx, r, T) {
      foot.call(this, ctx, r, T);
      if (!PB.stickerChar) return;
      const sz = Math.min(r.h * 1.45, r.w * .3, H() * .2);
      cast.forEach(([id, side]) => { const x = side ? r.x + r.w - sz * .46 : r.x + sz * .46, y = r.y + r.h - sz * .5 + sz * .04; PB.stickerChar(ctx, id, x, y, sz); });
    };
  });

  function safe(t) {
    ['bg', 'panel', 'under', 'over', 'stickers', 'header', 'footer'].forEach(k => {
      const f = t[k]; if (!f) return;
      t[k] = function (ctx, a, b, c) { ctx.save(); try { return f.call(this, ctx, a, b, c); } catch (e) { if (window.console) console.warn('[themes-fun]', t.id, k, e); } finally { ctx.restore(); } };
    });
    return t;
  }
  ESTETIK.concat(KORAN, LUCU, ANIME).forEach(t => PB.THEMES.push(safe(t)));
})();
