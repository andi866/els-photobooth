/* Stiker die-cut (digambar prosedural, tanpa gambar/emoji eksternal).
   Setiap stiker digambar di ruang 400×400 satuan (pusat 0,0; isi ±170), lalu dibungkus
   garis putih tebal + bayangan lembut secara otomatis (efek "die-cut"). */
(function () {
  const PB = window.PB = window.PB || {};
  const TAU = Math.PI * 2, U = 400;
  const INK = '#2d1b3d', LW = 9;

  /* ---------------- HELPER GAMBAR ---------------- */
  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }
  function rr(c, x, y, w, h, r) {
    r = Math.min(r || 0, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
  function stops(g, cols) { cols.forEach((s, i) => Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(cols.length > 1 ? i / (cols.length - 1) : 0, s)); return g; }
  function lg(c, x0, y0, x1, y1, cols) { return stops(c.createLinearGradient(x0, y0, x1, y1), cols); }
  function rg(c, x, y, r, cols, x0, y0) { return stops(c.createRadialGradient(x0 == null ? x : x0, y0 == null ? y : y0, 0, x, y, r), cols); }
  /* isi + garis tinta (garis di tengah tepi, tebal tampak = lw) */
  function fs(c, fill, lw, ink) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (lw !== 0) { c.lineWidth = lw || LW; c.strokeStyle = ink || INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
  }
  /* gabungan beberapa bentuk dengan satu garis luar (tanpa garis di dalam) */
  function union(c, paths, fill, lw, ink) {
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = (lw || LW) * 2; c.strokeStyle = ink || INK;
    paths.forEach(p => { p(c); c.stroke(); });
    c.fillStyle = fill; paths.forEach(p => { p(c); c.fill(); });
    c.restore();
  }
  /* bentuk bersudut bulat: garis tinta lebar + garis warna + isi */
  function roundShape(c, path, fill, round, lw, ink) {
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    path(c); c.lineWidth = round + (lw || LW) * 2; c.strokeStyle = ink || INK; c.stroke();
    c.lineWidth = round; c.strokeStyle = fill; c.stroke(); c.fillStyle = fill; c.fill();
    c.restore();
  }
  function gloss(c, x, y, rx, ry, rot, a) {
    c.save(); c.fillStyle = 'rgba(255,255,255,' + (a == null ? .55 : a) + ')';
    c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fill(); c.restore();
  }
  function twinkleP(c, x, y, r, k) {
    k = k == null ? .16 : k; c.beginPath(); c.moveTo(x, y - r);
    c.quadraticCurveTo(x + r * k, y - r * k, x + r, y); c.quadraticCurveTo(x + r * k, y + r * k, x, y + r);
    c.quadraticCurveTo(x - r * k, y + r * k, x - r, y); c.quadraticCurveTo(x - r * k, y - r * k, x, y - r); c.closePath();
  }
  function twinkle(c, x, y, r, fill, lw, ink) { twinkleP(c, x, y, r); fs(c, fill || '#fff', lw == null ? LW * .8 : lw, ink); }
  function heartP(c, cx, cy, w, rot) {
    const k = w / 32; c.save(); c.translate(cx, cy); if (rot) c.rotate(rot); c.beginPath();
    for (let i = 0; i <= 72; i++) {
      const t = i / 72 * TAU, s = Math.sin(t);
      const x = 16 * s * s * s, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      i ? c.lineTo(x * k, (-y - 2.5) * k) : c.moveTo(x * k, (-y - 2.5) * k);
    }
    c.closePath(); c.restore();
  }
  function heart(c, cx, cy, w, fill, rot, lw) {
    heartP(c, cx, cy, w, rot); fs(c, fill, lw);
    c.save(); heartP(c, cx, cy, w, rot); c.clip();
    c.translate(cx, cy); c.rotate(rot || 0); gloss(c, -w * .24, -w * .2, w * .14, w * .08, -.7, .6); c.restore();
  }
  function starP(c, cx, cy, R, ri, n, rot) {
    n = n || 5; rot = rot == null ? -Math.PI / 2 : rot; c.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, r = i % 2 ? ri : R; c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
    c.closePath();
  }
  function polar(c, cx, cy, fn, n) {
    c.beginPath(); n = n || 240;
    for (let i = 0; i <= n; i++) { const t = i / n * TAU, r = fn(t); c.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r); }
    c.closePath();
  }
  function face(c, x, y, s, o) {
    o = o || {};
    const eg = s * .4, er = s * .1;
    [-1, 1].forEach(d => {
      c.fillStyle = INK; c.beginPath(); c.ellipse(x + d * eg, y, er, er * 1.32, 0, 0, TAU); c.fill();
      c.fillStyle = '#fff'; circ(c, x + d * eg - er * .3, y - er * .5, er * .4); c.fill();
    });
    c.fillStyle = o.blush || 'rgba(255,92,140,.5)';
    [-1, 1].forEach(d => { c.beginPath(); c.ellipse(x + d * eg * 1.6, y + er * 1.9, er * 1.5, er * .85, 0, 0, TAU); c.fill(); });
    c.strokeStyle = INK; c.lineWidth = s * .055; c.lineCap = 'round';
    if (o.mouth === 'smile') { c.beginPath(); c.arc(x, y + er * .9, s * .16, .15 * Math.PI, .85 * Math.PI); c.stroke(); }
    else {
      c.beginPath(); c.arc(x - s * .075, y + er * 1.5, s * .075, .1 * Math.PI, .95 * Math.PI); c.stroke();
      c.beginPath(); c.arc(x + s * .075, y + er * 1.5, s * .075, .05 * Math.PI, .9 * Math.PI); c.stroke();
    }
  }
  /* Teks: terpusat pada tinta glyph (bukan metrik font) supaya rapi di semua font */
  function txt(c, str, x, y, o) {
    o = Object.assign({ size: 80, fam: 'Poppins, sans-serif', weight: 800, fill: '#fff', ls: 0 }, o);
    let s = o.size;
    const set = () => { c.font = (o.style ? o.style + ' ' : '') + o.weight + ' ' + Math.round(s) + 'px ' + o.fam; if ('letterSpacing' in c) c.letterSpacing = (o.ls * s).toFixed(1) + 'px'; };
    set(); if (o.maxW) while (s > 6 && c.measureText(str).width > o.maxW) { s *= .95; set(); }
    const m = c.measureText(str), tw = m.width - (o.ls ? o.ls * s : 0);
    const asc = m.actualBoundingBoxAscent || s * .7, desc = m.actualBoundingBoxDescent || 0;
    const left = m.actualBoundingBoxLeft != null ? -m.actualBoundingBoxLeft : 0, right = m.actualBoundingBoxRight != null ? m.actualBoundingBoxRight - (o.ls ? o.ls * s : 0) : tw;
    c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.skew) c.transform(1, 0, o.skew, 1, 0, 0);
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.miterLimit = 2;
    const ox = -(left + right) / 2, oy = (asc - desc) / 2;
    if (o.shadow) {
      const d = o.sOff || [0, s * .07]; c.fillStyle = o.shadow;
      if (o.stroke) { c.strokeStyle = o.shadow; c.lineWidth = o.sw || s * .14; c.strokeText(str, ox + d[0], oy + d[1]); }
      c.fillText(str, ox + d[0], oy + d[1]);
    }
    if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = o.sw || s * .14; c.strokeText(str, ox, oy); }
    if (o.stroke2) { c.strokeStyle = o.stroke2; c.lineWidth = o.sw2 || s * .05; c.strokeText(str, ox, oy); }
    c.fillStyle = typeof o.fill === 'function' ? o.fill(c, s, asc, desc, ox, oy) : o.fill; c.fillText(str, ox, oy);
    c.restore(); if ('letterSpacing' in c) c.letterSpacing = '0px';
    return { size: s, w: right - left };
  }
  /* lapisan sementara (untuk lubang / destination-out) dengan transformasi yang sama */
  function sub(c, fn) {
    const t = mk(c.canvas.width, c.canvas.height), x = t.getContext('2d');
    x.setTransform(c.getTransform()); fn(x);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(t, 0, 0); c.restore();
  }
  function confetti(c, pieces) {
    pieces.forEach(([x, y, w, h, rot, col]) => { c.save(); c.translate(x, y); c.rotate(rot); rr(c, -w / 2, -h / 2, w, h, Math.min(w, h) * .35); fs(c, col, 5); c.restore(); });
  }
  function ribbon(c, x, y, w, h, fill, dark) {
    const n = h * .45;
    [-1, 1].forEach(d => { // ekor pita
      c.beginPath(); const ex = x + d * (w / 2 + h * .35);
      c.moveTo(x + d * (w / 2 - h * .4), y - h * .2); c.lineTo(ex + d * h * .35, y - h * .2); c.lineTo(ex + d * h * .05, y + h * .35);
      c.lineTo(ex + d * h * .35, y + h * .85); c.lineTo(x + d * (w / 2 - h * .4), y + h * .85); c.closePath(); fs(c, dark, LW * .8);
    });
    c.beginPath(); c.moveTo(x - w / 2, y - h / 2); c.quadraticCurveTo(x, y - h / 2 - n * .3, x + w / 2, y - h / 2);
    c.lineTo(x + w / 2, y + h / 2); c.quadraticCurveTo(x, y + h / 2 - n * .3, x - w / 2, y + h / 2); c.closePath(); fs(c, fill, LW * .8);
  }

  /* ---------------- DAFTAR STIKER ---------------- */
  const S = [];
  const add = (cat, id, name, art, o) => S.push(Object.assign({ id, name, cat, art }, o));

  /* ===== LUCU ===== */
  add('lucu', 'hati', 'Hati Glossy', c => {
    heart(c, -6, 14, 300, lg(c, -150, -140, 150, 160, ['#ff9cc2', '#ff3d7f', '#d1145a']));
    twinkle(c, 128, -112, 34, '#fff3b0');
    twinkle(c, -140, 112, 20, '#fff');
  });
  add('lucu', 'hati-tiga', 'Love Love', c => {
    heart(c, 82, -88, 120, lg(c, 30, -140, 140, -30, ['#ff8a8a', '#e5383b']), .32);
    heart(c, -118, -104, 96, lg(c, -160, -150, -70, -60, ['#d8b4fe', '#9d6bff']), -.34);
    heart(c, -10, 40, 236, lg(c, -120, -80, 120, 160, ['#ffb3cf', '#ff4d8d', '#e0115f']), .04);
  });
  add('lucu', 'bintang', 'Bintang Imut', c => {
    roundShape(c, x => starP(x, 0, 12, 168, 86), lg(c, 0, -150, 0, 170, ['#fff27a', '#ffd23f', '#ffb000']), 26);
    c.save(); starP(c, 0, 12, 168, 86); c.clip(); gloss(c, -40, -60, 40, 16, -.6, .5); c.restore();
    face(c, 0, 30, 150);
  });
  add('lucu', 'kilau', 'Kilau Kilau', c => {
    twinkle(c, -38, 26, 140, lg(c, -170, -110, 100, 160, ['#fffbe0', '#ffe066', '#ffb703']));
    twinkle(c, 108, -104, 60, lg(c, 60, -160, 160, -50, ['#ffe3f1', '#ff7eb6']));
    twinkle(c, 122, 92, 44, lg(c, 80, 50, 160, 130, ['#d6fbff', '#4cc9f0']));
    gloss(c, -60, -10, 10, 26, .3, .7);
  });
  add('lucu', 'pita', 'Pita Coquette', c => {
    const ink = '#a3184f', f = lg(c, -160, -120, 160, 160, ['#ffd1e3', '#ff8fbd', '#ff4f93']);
    [-1, 1].forEach(d => { // ekor
      c.beginPath(); c.moveTo(d * 4, 10); c.bezierCurveTo(d * 50, 60, d * 70, 110, d * 104, 160);
      c.lineTo(d * 66, 146); c.lineTo(d * 44, 172); c.bezierCurveTo(d * 30, 110, d * 12, 60, -d * 12, 18); c.closePath(); fs(c, f, 8, ink);
    });
    [-1, 1].forEach(d => { // lingkar
      c.beginPath(); c.moveTo(0, -4); c.bezierCurveTo(d * 40, -130, d * 190, -120, d * 164, -6);
      c.bezierCurveTo(d * 150, 66, d * 60, 50, 0, -4); c.closePath(); fs(c, f, 8, ink);
      c.save(); c.strokeStyle = 'rgba(163,24,79,.45)'; c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(d * 36, -10); c.quadraticCurveTo(d * 90, -40, d * 120, -16); c.stroke(); c.restore();
      gloss(c, d * 96, -70, 30, 12, d * .35, .6);
    });
    rr(c, -34, -42, 68, 76, 26); fs(c, lg(c, 0, -40, 0, 40, ['#ffb3d1', '#ff5c9d']), 8, ink);
    gloss(c, -12, -22, 10, 6, -.5, .7);
  });
  add('lucu', 'mahkota', 'Mahkota', c => {
    const gold = lg(c, 0, -130, 0, 120, ['#fff6bf', '#ffd23f', '#f5a300', '#d97f00']);
    c.beginPath(); c.moveTo(-150, 100); c.lineTo(-162, -62); c.lineTo(-82, 6); c.lineTo(0, -110); c.lineTo(82, 6); c.lineTo(162, -62); c.lineTo(150, 100); c.closePath();
    fs(c, gold);
    rr(c, -156, 62, 312, 58, 20); fs(c, lg(c, 0, 62, 0, 120, ['#ffc233', '#e08a00']));
    [[-162, -62], [0, -110], [162, -62]].forEach(([x, y]) => { circ(c, x, y, 20); fs(c, rg(c, x, y, 22, ['#fff6d5', '#ffd23f', '#f0a000'], x - 6, y - 6)); });
    [[-92, 91, '#ff4d8d'], [0, 91, '#4cc9f0'], [92, 91, '#7b61ff']].forEach(([x, y, col]) => { circ(c, x, y, 16); fs(c, col, 6); gloss(c, x - 5, y - 6, 5, 3, -.5, .8); });
    c.beginPath(); c.moveTo(0, -46); c.lineTo(28, -8); c.lineTo(0, 30); c.lineTo(-28, -8); c.closePath(); fs(c, lg(c, -20, -40, 20, 30, ['#ffd1e8', '#ff4d8d']), 7);
    gloss(c, -70, -20, 8, 26, .5, .5);
  });
  add('lucu', 'awan', 'Awan Imut', c => {
    const circles = [[-92, 40, 70], [-22, -12, 92], [78, 10, 78], [128, 62, 46], [-140, 82, 40]];
    union(c, circles.map(([x, y, r]) => k => circ(k, x, y, r)).concat([k => rr(k, -168, 40, 336, 90, 45)]),
      lg(c, 0, -110, 0, 130, ['#ffffff', '#e6f2ff', '#bcdcff']));
    face(c, -4, 52, 120);
    twinkle(c, 140, -100, 26, '#ffe066');
  });
  add('lucu', 'ceri', 'Ceri', c => {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    const stems = k => { k.beginPath(); k.moveTo(-62, 50); k.quadraticCurveTo(-30, -60, 18, -128); k.moveTo(72, 30); k.quadraticCurveTo(60, -60, 18, -128); };
    stems(c); c.lineWidth = 26; c.strokeStyle = INK; c.stroke(); stems(c); c.lineWidth = 10; c.strokeStyle = '#5b8c2a'; c.stroke(); c.restore();
    c.beginPath(); c.moveTo(18, -128); c.bezierCurveTo(60, -180, 140, -150, 150, -112); c.bezierCurveTo(100, -88, 50, -96, 18, -128); c.closePath();
    fs(c, lg(c, 20, -160, 150, -100, ['#b5e48c', '#52b788']));
    c.save(); c.strokeStyle = 'rgba(45,27,61,.45)'; c.lineWidth = 4; c.beginPath(); c.moveTo(30, -126); c.quadraticCurveTo(90, -136, 140, -114); c.stroke(); c.restore();
    [[-62, 82, 76], [76, 66, 70]].forEach(([x, y, r]) => {
      circ(c, x, y, r); fs(c, rg(c, x, y, r * 1.1, ['#ff8094', '#e5133a', '#9e0026'], x - r * .35, y - r * .4));
      gloss(c, x - r * .38, y - r * .34, r * .2, r * .12, -.7, .75); circ(c, x + r * .3, y - r * .5, r * .05); c.fillStyle = 'rgba(255,255,255,.7)'; c.fill();
    });
  });
  add('lucu', 'bunga', 'Bunga Senyum', c => {
    const petals = [];
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; petals.push(k => { k.beginPath(); k.ellipse(Math.cos(a) * 98, Math.sin(a) * 98, 72, 50, a, 0, TAU); }); }
    union(c, petals, lg(c, -170, -170, 170, 170, ['#ffd6e7', '#ff9ec4', '#ff6fa5']));
    c.save(); c.strokeStyle = 'rgba(214,51,118,.35)'; c.lineWidth = 4;
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 70, Math.sin(a) * 70); c.lineTo(Math.cos(a) * 118, Math.sin(a) * 118); c.stroke(); }
    c.restore();
    circ(c, 0, 0, 72); fs(c, rg(c, 0, 0, 80, ['#fff3a3', '#ffd23f', '#ffb000'], -20, -24));
    face(c, 0, -2, 96);
  });
  add('lucu', 'kupu', 'Kupu-kupu', c => {
    const wingU = lg(c, -170, -150, 0, 30, ['#ffd1f7', '#c77dff', '#7b61ff']), wingL = lg(c, -150, 20, 0, 150, ['#9be7ff', '#4cc9f0', '#7b61ff']);
    [-1, 1].forEach(d => {
      c.beginPath(); c.moveTo(d * 6, -8); c.bezierCurveTo(d * 40, -150, d * 190, -170, d * 166, -60); c.bezierCurveTo(d * 150, -10, d * 60, 10, d * 6, 6); c.closePath(); fs(c, wingU);
      c.beginPath(); c.moveTo(d * 6, 6); c.bezierCurveTo(d * 80, 10, d * 160, 60, d * 120, 128); c.bezierCurveTo(d * 90, 170, d * 20, 120, d * 6, 30); c.closePath(); fs(c, wingL);
      [[106, -90, 18], [70, -50, 10], [80, 70, 12], [130, -40, 8]].forEach(([x, y, r]) => { circ(c, d * x, y, r); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill(); });
      c.save(); c.strokeStyle = INK; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(d * 4, -58); c.quadraticCurveTo(d * 20, -120, d * 50, -140); c.stroke(); c.restore();
      circ(c, d * 52, -142, 11); fs(c, '#ff7eb6', 6);
    });
    rr(c, -14, -70, 28, 170, 14); fs(c, lg(c, 0, -70, 0, 100, ['#5a3d7a', INK]));
  });
  add('lucu', 'pelangi', 'Pelangi', c => {
    const cy = 64, cols = ['#ff6b8b', '#ff9f43', '#ffd23f', '#5fd38d', '#4cc9f0', '#9d7bff'];
    c.save(); c.lineCap = 'butt'; c.beginPath(); c.arc(0, cy, 108, Math.PI, 0); c.lineWidth = 120; c.strokeStyle = INK; c.stroke();
    cols.forEach((col, i) => { c.beginPath(); c.arc(0, cy, 151 - i * 17.2, Math.PI, 0); c.lineWidth = 17.6; c.strokeStyle = col; c.stroke(); });
    c.restore();
    [-1, 1].forEach(d => {
      const cl = [[d * 108 - 40, cy + 30, 34], [d * 108, cy + 10, 44], [d * 108 + 42, cy + 32, 32]];
      union(c, cl.map(([x, y, r]) => k => circ(k, x, y, r)).concat([k => rr(k, d * 108 - 72, cy + 26, 144, 46, 23)]), lg(c, 0, cy - 40, 0, cy + 70, ['#ffffff', '#dceaff']));
    });
    twinkle(c, 0, -10, 24, '#fff6b0');
  });
  add('lucu', 'senyum', 'Senyum', c => {
    circ(c, 0, 0, 160); fs(c, rg(c, 0, 0, 175, ['#fff27a', '#ffd23f', '#ffae00'], -50, -60), 11);
    [-1, 1].forEach(d => { c.fillStyle = INK; c.beginPath(); c.ellipse(d * 54, -40, 17, 30, 0, 0, TAU); c.fill(); gloss(c, d * 54 - 4, -54, 5, 8, 0, .9); });
    c.save(); c.beginPath(); c.moveTo(-92, 26); c.quadraticCurveTo(0, 150, 92, 26); c.quadraticCurveTo(0, 70, -92, 26); c.closePath(); fs(c, INK, 8);
    c.clip(); c.fillStyle = '#ff6b8b'; c.beginPath(); c.ellipse(0, 100, 46, 28, 0, 0, TAU); c.fill(); c.restore();
    c.fillStyle = 'rgba(255,92,120,.45)'; [-1, 1].forEach(d => { c.beginPath(); c.ellipse(d * 104, 22, 26, 14, 0, 0, TAU); c.fill(); });
    gloss(c, -78, -96, 34, 16, -.7, .55);
  });

  /* ===== TEKS ===== */
  const FRED = 'Fredoka, sans-serif', PAC = 'Pacifico, cursive', BEB = '"Bebas Neue", sans-serif', POP = 'Poppins, sans-serif', SPG = '"Space Grotesk", sans-serif', CAV = 'Caveat, cursive', PLF = '"Playfair Display", serif';
  add('teks', 'hai', 'Hai!', c => {
    c.beginPath(); c.moveTo(-60, 74); c.lineTo(-118, 150); c.lineTo(-6, 84); fs(c, '#ff6b5e');
    rr(c, -165, -118, 330, 206, 96); fs(c, lg(c, -160, -110, 160, 90, ['#ffb057', '#ff7a18', '#ff4d6d']));
    c.beginPath(); c.moveTo(-60, 70); c.lineTo(-112, 140); c.lineTo(-4, 80); c.fillStyle = '#ff6b5e'; c.fill();
    txt(c, 'Hai!', 0, -14, { size: 138, fam: FRED, weight: 700, fill: '#fff', stroke: INK, sw: 16 });
    gloss(c, -110, -82, 30, 12, -.3, .45);
    twinkle(c, 150, -122, 28, '#fff6b0');
  }, { text: true });
  add('teks', 'bestie', 'Bestie!', c => {
    rr(c, -168, -74, 336, 148, 74); fs(c, lg(c, -160, 0, 160, 0, ['#d9c2ff', '#a78bfa', '#8b5cf6']));
    txt(c, 'Bestie!', 0, -4, { size: 96, fam: PAC, weight: 400, fill: '#fff', stroke: '#4c1d95', sw: 14, maxW: 290 });
    heart(c, -150, -74, 56, '#ff4d8d', -.35, 7); heart(c, 148, 70, 44, '#ffd23f', .3, 7);
  }, { text: true });
  add('teks', 'healing', 'Healing', c => {
    txt(c, 'lagi butuh', -36, -96, { size: 58, fam: CAV, weight: 700, fill: INK, maxW: 230, rot: -.06 });
    rr(c, -168, -46, 336, 124, 62); fs(c, lg(c, -160, -40, 160, 80, ['#c7f9cc', '#80ed99', '#38b000']));
    txt(c, 'Healing', 8, 16, { size: 92, fam: FRED, weight: 700, fill: '#fff', stroke: '#14532d', sw: 13, maxW: 270 });
    c.save(); c.translate(140, -100); circ(c, 0, 0, 27); fs(c, rg(c, 0, 0, 30, ['#fff3a3', '#ffb000']), 7);
    c.restore();
    c.save(); c.translate(-148, 70); c.rotate(-.6); c.beginPath(); c.moveTo(0, 30); c.bezierCurveTo(-30, 0, -20, -40, 0, -50); c.bezierCurveTo(20, -40, 30, 0, 0, 30); fs(c, '#52b788', 7);
    c.strokeStyle = 'rgba(20,83,45,.6)'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 26); c.lineTo(0, -40); c.stroke(); c.restore();
  }, { text: true });
  add('teks', 'cantik', 'Cantik Banget', c => {
    txt(c, 'Cantik', 0, -50, { size: 120, fam: PAC, weight: 400, maxW: 320, stroke: INK, sw: 16,
      fill: (k, s, a) => lg(k, 0, -a, 0, 10, ['#ffd1e3', '#ff6fa5', '#e0115f']) });
    ribbon(c, 0, 82, 250, 62, lg(c, 0, 50, 0, 112, ['#ff6fa5', '#e0115f']), '#a30d48');
    txt(c, 'BANGET', 0, 82, { size: 44, fam: POP, weight: 800, ls: .14, fill: '#fff', maxW: 210 });
    twinkle(c, 150, -124, 26, '#fff6b0'); twinkle(c, -152, 20, 18, '#fff');
    heart(c, 136, 20, 40, '#ff4d8d', .3, 6);
  }, { text: true });
  add('teks', 'ganteng', 'Ganteng Maksimal', c => {
    txt(c, 'GANTENG', -14, -40, { size: 140, fam: BEB, weight: 400, ls: .03, rot: -.06, maxW: 296, stroke: INK, sw: 16,
      fill: (k, s, a) => lg(k, 0, -a, 0, 0, ['#9be7ff', '#4cc9f0', '#3a6bff']), shadow: INK, sOff: [6, 8] });
    c.save(); c.rotate(-.06); rr(c, -142, 34, 284, 72, 36); fs(c, '#141026');
    c.restore();
    txt(c, 'MAKSIMAL', 0, 68, { size: 58, fam: BEB, weight: 400, ls: .16, rot: -.06, fill: '#ffd23f', maxW: 236 });
    c.save(); c.translate(150, -128); c.scale(.72, .72); c.translate(-139, 101);
    c.beginPath(); c.moveTo(150, -160); c.lineTo(112, -96); c.lineTo(138, -96); c.lineTo(118, -42); c.lineTo(166, -114); c.lineTo(140, -114); c.lineTo(162, -160); c.closePath();
    fs(c, lg(c, 120, -160, 160, -40, ['#fff27a', '#ffb000']), 9); c.restore();
  }, { text: true });
  add('teks', 'wkwk', 'Wkwk', c => {
    polar(c, 0, 0, t => 150 + 18 * Math.cos(t * 14)); fs(c, rg(c, 0, 0, 170, ['#fff27a', '#ffd23f', '#ffb000']), 10);
    const cols = ['#ff4d6d', '#3a86ff', '#06d6a0', '#ff7a18'], rots = [-.16, .1, -.08, .16], ys = [-6, 8, -10, 6];
    'WKWK'.split('').forEach((ch, i) => txt(c, ch, -102 + i * 68, ys[i] - 4, { size: 104, fam: FRED, weight: 700, fill: cols[i], stroke: INK, sw: 14, rot: rots[i] }));
    txt(c, 'hahaha', 44, 92, { size: 40, fam: CAV, weight: 700, fill: INK, rot: -.08 });
  }, { text: true });
  add('teks', 'mood', 'Mood', c => {
    c.save(); c.rotate(-.06); rr(c, -166, -72, 316, 144, 46); fs(c, lg(c, -160, -70, 160, 70, ['#ffb3c6', '#ff8fab', '#fb6f92']));
    txt(c, 'mood:', -10, -2, { size: 104, fam: FRED, weight: 700, fill: '#fff', stroke: '#9d174d', sw: 14, maxW: 250 });
    c.restore();
    c.save(); c.translate(124, -84); c.rotate(.2); circ(c, 0, 0, 48); fs(c, rg(c, 0, 0, 52, ['#fff27a', '#ffc300'], -14, -14), 8);
    c.fillStyle = INK; [-1, 1].forEach(d => { c.beginPath(); c.ellipse(d * 15, -10, 5, 9, 0, 0, TAU); c.fill(); });
    c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(0, 4, 22, .15 * Math.PI, .85 * Math.PI); c.stroke(); c.restore();
  }, { text: true });
  add('teks', 'slay', 'Slay', c => {
    txt(c, 'SLAY', 0, 14, { size: 230, fam: BEB, weight: 400, ls: .02, skew: -.14, maxW: 330, stroke: INK, sw: 18,
      fill: (k, s, a) => lg(k, 0, -a, 0, 0, [[0, '#ffffff'], [.3, '#d7dcff'], [.48, '#8f93c9'], [.52, '#ffffff'], [.75, '#e3c6ff'], [1, '#ffffff']]), stroke2: 'rgba(255,255,255,.9)', sw2: 4 });
    const cs = (x, y, r) => { twinkleP(c, x, y, r, .12); fs(c, lg(c, x - r, y - r, x + r, y + r, ['#ffffff', '#b8c4ff', '#ffffff', '#ffc8f2']), 7); };
    cs(-138, -110, 40); cs(146, 92, 32); cs(118, -128, 20);
  }, { text: true });
  add('teks', 'fyp', 'FYP', c => {
    rr(c, -168, -76, 336, 152, 76); fs(c, '#121018');
    const o = { size: 112, fam: POP, weight: 800, maxW: 270 };
    txt(c, '#FYP', -5, -4, Object.assign({ fill: '#25f4ee' }, o));
    txt(c, '#FYP', 5, 4, Object.assign({ fill: '#ff2d6f' }, o));
    txt(c, '#FYP', 0, 0, Object.assign({ fill: '#fff' }, o));
    twinkle(c, 150, -76, 24, '#fff');
  }, { text: true });
  add('teks', 'cuan', 'Cuan', c => {
    [[-134, -124, 26, -.3], [138, -6, 22, .4]].forEach(([x, y, r, rot]) => { c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); c.ellipse(0, 0, r, r, 0, 0, TAU); fs(c, rg(c, 0, 0, r, ['#fff3a3', '#ffc300', '#e09a00'], -r * .3, -r * .3), 7); c.restore(); });
    circ(c, 0, -46, 112); fs(c, rg(c, 0, -46, 120, ['#fff6bf', '#ffd23f', '#f0a000'], -40, -90), 10);
    circ(c, 0, -46, 88); c.lineWidth = 6; c.strokeStyle = 'rgba(176,104,0,.6)'; c.stroke();
    txt(c, 'Rp', 0, -46, { size: 84, fam: POP, weight: 800, fill: '#c27a00' });
    gloss(c, -50, -110, 30, 12, -.5, .6);
    c.save(); c.rotate(-.04); rr(c, -150, 56, 300, 94, 30); fs(c, lg(c, 0, 56, 0, 150, ['#4ade80', '#16a34a', '#0f766e'])); c.restore();
    txt(c, 'CUAN!', 0, 103, { size: 92, fam: BEB, weight: 400, ls: .08, rot: -.04, fill: '#fff', maxW: 260, shadow: 'rgba(0,0,0,.25)', sOff: [0, 5] });
  }, { text: true });
  add('teks', 'love-u', 'Love u', c => {
    heart(c, 0, 6, 330, lg(c, 0, -150, 0, 160, ['#ffe0ea', '#ffc2d4']));
    txt(c, 'Love u', 0, -2, { size: 92, fam: PAC, weight: 400, fill: lg(c, 0, -40, 0, 40, ['#ff4d6d', '#d00038']), stroke: '#fff', sw: 14, maxW: 250 });
    twinkle(c, 140, -128, 24, '#fff6b0');
  }, { text: true });
  add('teks', 'gas', 'Gas!', c => {
    c.beginPath(); c.moveTo(0, 165); c.bezierCurveTo(-130, 165, -170, 60, -120, -30); c.bezierCurveTo(-110, 10, -90, 20, -70, 20);
    c.bezierCurveTo(-110, -60, -40, -120, -30, -170); c.bezierCurveTo(10, -110, 40, -100, 40, -40); c.bezierCurveTo(60, -60, 70, -90, 60, -120);
    c.bezierCurveTo(140, -60, 170, 60, 120, 120); c.bezierCurveTo(90, 155, 50, 165, 0, 165); c.closePath();
    fs(c, lg(c, 0, -170, 0, 165, ['#ffd23f', '#ff9f1c', '#ff4d1a']));
    c.beginPath(); c.moveTo(0, 150); c.bezierCurveTo(-80, 150, -100, 80, -60, 40); c.bezierCurveTo(-40, 70, -20, 60, -20, 40); c.bezierCurveTo(-30, 0, 10, -30, 20, -50);
    c.bezierCurveTo(40, 0, 90, 40, 80, 100); c.bezierCurveTo(70, 140, 40, 150, 0, 150); c.closePath(); c.fillStyle = 'rgba(255,240,160,.75)'; c.fill();
    txt(c, 'GAS!', 0, 40, { size: 170, fam: BEB, weight: 400, ls: .02, skew: -.16, fill: '#fff', stroke: INK, sw: 18, shadow: INK, sOff: [8, 9], maxW: 330 });
  }, { text: true });
  add('teks', 'ootd', 'OOTD', c => {
    c.save(); c.rotate(.05); rr(c, -160, -100, 320, 200, 30); fs(c, lg(c, 0, -100, 0, 100, ['#ffe066', '#ffd23f', '#ffb703']));
    txt(c, 'OOTD', 0, -18, { size: 150, fam: BEB, weight: 400, ls: .06, fill: INK, maxW: 280 });
    c.fillStyle = '#ff4d6d'; rr(c, -110, 46, 220, 8, 4); c.fill();
    txt(c, 'outfit of the day', 0, 76, { size: 26, fam: SPG, weight: 700, ls: .1, fill: INK, maxW: 260 });
    c.restore();
    twinkle(c, -150, -108, 26, '#fff'); twinkle(c, 152, 104, 20, '#ff8fab');
  }, { text: true });
  add('teks', 'mantap', 'Mantul', c => {
    c.save(); c.rotate(-.08);
    rr(c, -168, -64, 336, 128, 22); fs(c, lg(c, -160, 0, 160, 0, ['#2b1b6e', '#4c1d95']));
    txt(c, 'Mantul!', 0, -2, { size: 92, fam: PLF, weight: 800, style: 'italic', fill: lg(c, 0, -40, 0, 40, ['#fff6bf', '#ffd23f', '#f0a000']), maxW: 290 });
    c.restore();
    twinkle(c, 146, -80, 30, '#ffd23f'); twinkle(c, -150, 74, 22, '#fff');
  }, { text: true });

  /* ===== GAYA (untuk wajah) ===== */
  add('gaya', 'kacamata', 'Kacamata Keren', c => {
    const lens = d => { c.save(); c.scale(d, 1); c.beginPath(); c.moveTo(-168, -50); c.lineTo(-20, -50); c.bezierCurveTo(-14, 10, -32, 58, -84, 58); c.bezierCurveTo(-144, 58, -166, 20, -168, -50); c.closePath(); c.restore(); };
    c.save(); c.lineCap = 'round'; c.beginPath(); c.moveTo(-26, -38); c.quadraticCurveTo(0, -58, 26, -38); c.lineWidth = 30; c.strokeStyle = INK; c.stroke(); c.lineWidth = 14; c.strokeStyle = '#1b1426'; c.stroke(); c.restore();
    [-1, 1].forEach(d => {
      lens(d); fs(c, lg(c, 0, -50, 0, 60, ['#3b2d5a', '#16101f', '#000']), 18, '#120c1a');
      c.save(); lens(d); c.clip(); c.fillStyle = 'rgba(255,255,255,.22)';
      c.beginPath(); c.moveTo(d * -130, -50); c.lineTo(d * -100, -50); c.lineTo(d * -160, 60); c.lineTo(d * -190, 60); c.fill();
      c.beginPath(); c.moveTo(d * -80, -50); c.lineTo(d * -68, -50); c.lineTo(d * -128, 60); c.lineTo(d * -140, 60); c.fill();
      c.fillStyle = 'rgba(255,122,24,.25)'; c.fillRect(d > 0 ? 20 : -170, 20, 150, 40); c.restore();
    });
    c.fillStyle = '#120c1a'; rr(c, -170, -62, 340, 22, 10); c.fill();
    gloss(c, -150, -54, 12, 4, 0, .35); gloss(c, 50, -54, 12, 4, 0, .35);
  });
  add('gaya', 'kacamata-hati', 'Kacamata Hati', c => {
    c.save(); c.lineCap = 'round'; c.beginPath(); c.moveTo(-30, -26); c.quadraticCurveTo(0, -46, 30, -26); c.lineWidth = 30; c.strokeStyle = INK; c.stroke(); c.lineWidth = 12; c.strokeStyle = '#ff2d6f'; c.stroke(); c.restore();
    [-1, 1].forEach(d => {
      heartP(c, d * 92, 4, 158, d * .08); fs(c, '#ff2d6f', 26, INK); heartP(c, d * 92, 4, 158, d * .08); fs(c, lg(c, 0, -70, 0, 80, ['#ff9ec4', '#ff4d8d', '#c9184a']), 12, '#ff2d6f');
      c.save(); heartP(c, d * 92, 4, 158, d * .08); c.clip(); gloss(c, d * 92 - 34, -28, 24, 10, -.6, .6); gloss(c, d * 92 + 30, 30, 8, 5, -.6, .4); c.restore();
    });
    twinkle(c, 150, -96, 24, '#fff6b0');
  });
  add('gaya', 'topi-pesta', 'Topi Pesta', c => {
    const cone = k => { k.beginPath(); k.moveTo(0, -132); k.lineTo(112, 118); k.quadraticCurveTo(0, 150, -112, 118); k.closePath(); };
    cone(c); fs(c, '#7b61ff'); c.save(); cone(c); c.clip();
    c.rotate(-.42); for (let i = -6; i < 6; i++) { c.fillStyle = i % 2 ? '#ffd23f' : '#ff6b9d'; c.fillRect(-300, i * 56, 600, 26); }
    c.restore(); c.save(); cone(c); c.clip(); c.fillStyle = 'rgba(255,255,255,.85)';
    [[-30, 60], [40, 20], [-10, -40], [60, 90], [-70, 100]].forEach(([x, y]) => { circ(c, x, y, 7); c.fill(); });
    c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.moveTo(0, -132); c.lineTo(-112, 118); c.lineTo(-40, 130); c.closePath(); c.fill();
    c.restore(); cone(c); fs(c, null);
    for (let i = 0; i <= 8; i++) { const t = i / 8, x = -112 + 224 * t, y = 118 + Math.sin(t * Math.PI) * 15; circ(c, x, y, 16); fs(c, i % 2 ? '#4cc9f0' : '#ffffff', 6); }
    union(c, [0, 1, 2, 3, 4, 5, 6].map(i => k => circ(k, i === 6 ? 0 : Math.cos(i / 6 * TAU) * 18, -146 + (i === 6 ? 0 : Math.sin(i / 6 * TAU) * 18), 17)), rg(c, 0, -150, 40, ['#fff', '#ffe3f1', '#ff8fbd'], -8, -158), LW * .8);
  });
  add('gaya', 'kumis', 'Kumis', c => {
    const half = d => { c.beginPath(); c.moveTo(0, -24); c.bezierCurveTo(d * 30, -62, d * 92, -66, d * 118, -26);
      c.bezierCurveTo(d * 132, -6, d * 154, -6, d * 160, -36); c.bezierCurveTo(d * 176, 14, d * 136, 56, d * 92, 48);
      c.bezierCurveTo(d * 54, 42, d * 26, 26, 0, 30); c.closePath(); };
    const f = lg(c, 0, -60, 0, 50, ['#6b4a35', '#3b2416', '#22140b']);
    half(-1); fs(c, f, 10, '#1a0e07'); half(1); fs(c, f, 10, '#1a0e07');
    half(-1); fs(c, f, 0); half(1); fs(c, f, 0);
    c.save(); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 5; c.lineCap = 'round';
    [-1, 1].forEach(d => { c.beginPath(); c.moveTo(d * 30, -20); c.quadraticCurveTo(d * 80, -44, d * 112, -20); c.stroke(); });
    c.restore();
  });
  add('gaya', 'bibir', 'Bibir', c => {
    const f = lg(c, 0, -90, 0, 100, ['#ff6b8b', '#e5133a', '#a3002a']);
    c.beginPath(); c.moveTo(-166, 0); c.bezierCurveTo(-110, -40, -64, -88, -26, -72); c.quadraticCurveTo(-8, -64, 0, -50);
    c.quadraticCurveTo(8, -64, 26, -72); c.bezierCurveTo(64, -88, 110, -40, 166, 0); c.bezierCurveTo(100, 12, 40, 6, 0, 14); c.bezierCurveTo(-40, 6, -100, 12, -166, 0); c.closePath(); fs(c, f);
    c.beginPath(); c.moveTo(-166, 0); c.bezierCurveTo(-100, 16, -40, 12, 0, 18); c.bezierCurveTo(40, 12, 100, 16, 166, 0);
    c.bezierCurveTo(124, 86, 46, 98, 0, 98); c.bezierCurveTo(-46, 98, -124, 86, -166, 0); c.closePath(); fs(c, f);
    gloss(c, -40, 52, 36, 12, -.05, .55); gloss(c, 40, 56, 14, 6, 0, .45); gloss(c, -70, -42, 22, 7, -.4, .4);
  });
  add('gaya', 'tiara', 'Tiara Ratu', c => {
    const silver = lg(c, -160, -140, 160, 120, ['#ffffff', '#cfd6ea', '#9aa6c7', '#eef1ff', '#b8c1dd']);
    c.beginPath(); c.moveTo(-160, 120); c.quadraticCurveTo(0, 40, 160, 120);
    const pts = [[-160, 120], [-150, 40], [-112, 74], [-86, -10], [-52, 50], [0, -100], [52, 50], [86, -10], [112, 74], [150, 40], [160, 120]];
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.quadraticCurveTo(0, 60, -160, 120); c.closePath(); fs(c, silver);
    c.beginPath(); c.moveTo(-160, 120); c.quadraticCurveTo(0, 60, 160, 120); c.lineWidth = 22; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); c.lineWidth = 10; c.strokeStyle = '#ffd23f'; c.stroke();
    [[-150, 40, 12, '#c7f0ff'], [-86, -10, 14, '#ffd1e8'], [86, -10, 14, '#ffd1e8'], [150, 40, 12, '#c7f0ff']].forEach(([x, y, r, col]) => { circ(c, x, y, r); fs(c, rg(c, x, y, r, ['#fff', col], x - 3, y - 3), 6); });
    heartP(c, 0, -16, 92); fs(c, lg(c, 0, -60, 0, 30, ['#ffc2dc', '#ff4d8d', '#c9184a']), 8);
    c.save(); heartP(c, 0, -16, 92); c.clip(); gloss(c, -18, -34, 14, 7, -.6, .7); c.restore();
    [[-52, 80, '#7b61ff'], [52, 80, '#4cc9f0']].forEach(([x, y, col]) => { c.beginPath(); c.moveTo(x, y - 18); c.lineTo(x + 13, y); c.lineTo(x, y + 18); c.lineTo(x - 13, y); c.closePath(); fs(c, col, 6); });
    twinkle(c, 0, -146, 24, '#fff6b0');
  });
  add('gaya', 'telinga-kelinci', 'Telinga Kelinci', c => {
    [-1, 1].forEach(d => {
      c.beginPath(); c.ellipse(d * 66, -46, 50, 122, d * .2, 0, TAU); fs(c, lg(c, 0, -170, 0, 80, ['#ffffff', '#f3eaff']));
      c.beginPath(); c.ellipse(d * 62, -30, 24, 88, d * .2, 0, TAU); c.fillStyle = lg(c, 0, -120, 0, 60, ['#ffb3cf', '#ff8fbd']); c.fill();
    });
    c.save(); c.lineCap = 'round'; c.beginPath(); c.arc(0, 280, 210, -Math.PI * .76, -Math.PI * .24);
    c.lineWidth = 50; c.strokeStyle = INK; c.stroke(); c.lineWidth = 32; c.strokeStyle = '#ff8fbd'; c.stroke();
    c.lineWidth = 6; c.strokeStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(0, 280, 216, -Math.PI * .7, -Math.PI * .4); c.stroke(); c.restore();
  });
  add('gaya', 'telinga-kucing', 'Telinga Kucing', c => {
    [-1, 1].forEach(d => {
      roundShape(c, k => { k.beginPath(); k.moveTo(d * 150, 124); k.lineTo(d * 122, -122); k.lineTo(d * 30, 62); k.closePath(); }, '#2b2433', 22);
      c.save(); c.beginPath(); c.moveTo(d * 128, 80); c.lineTo(d * 114, -56); c.lineTo(d * 66, 44); c.closePath();
      c.lineJoin = 'round'; c.lineWidth = 14; c.strokeStyle = c.fillStyle = lg(c, 0, -60, 0, 80, ['#ffc2dc', '#ff8fbd']); c.stroke(); c.fill(); c.restore();
    });
    c.save(); c.lineCap = 'round'; c.beginPath(); c.arc(0, 272, 190, -Math.PI * .75, -Math.PI * .25);
    c.lineWidth = 48; c.strokeStyle = INK; c.stroke(); c.lineWidth = 30; c.strokeStyle = '#2b2433'; c.stroke();
    c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(0, 272, 196, -Math.PI * .68, -Math.PI * .42); c.stroke(); c.restore();
    c.save(); c.translate(-96, 40); c.rotate(-.45); bowShape(c, 40, '#ff6fa5'); c.restore();
  });
  function bowShape(c, s, col) {
    [-1, 1].forEach(d => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(d * s * .3, -s * .8, d * s * 1.1, -s * .6, d * s * .95, 0); c.bezierCurveTo(d * s * 1.1, s * .6, d * s * .3, s * .8, 0, 0); c.closePath(); fs(c, col, 6); });
    circ(c, 0, 0, s * .22); fs(c, col, 6);
  }
  add('gaya', 'pipi-merona', 'Pipi Merona', c => {
    [-1, 1].forEach(d => {
      c.beginPath(); c.ellipse(d * 92, 10, 72, 44, 0, 0, TAU); fs(c, rg(c, d * 92, 10, 80, ['#ffb3c7', '#ff8fab', '#ff6f95']), 7, '#e0457b');
      c.save(); c.strokeStyle = '#e0457b'; c.lineWidth = 7; c.lineCap = 'round';
      [-30, 0, 30].forEach(o => { c.beginPath(); c.moveTo(d * 92 + o - 8, 26); c.lineTo(d * 92 + o + 10, -8); c.stroke(); }); c.restore();
      gloss(c, d * 92 - 30, -8, 12, 6, -.3, .6);
    });
    twinkle(c, 0, -80, 26, '#fff6b0'); twinkle(c, 150, -60, 16, '#fff');
  });

  /* ===== TECH / GADGET ===== */
  add('tech', 'laptop', 'Laptop', c => {
    rr(c, -138, -146, 276, 186, 20); fs(c, lg(c, 0, -146, 0, 40, ['#3d4060', '#1f2133']));
    rr(c, -120, -128, 240, 150, 8); c.fillStyle = lg(c, -120, -128, 120, 22, ['#ffb057', '#ff7a18', '#ff3d77', '#7b61ff']); c.fill();
    c.save(); rr(c, -120, -128, 240, 150, 8); c.clip(); c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.moveTo(-120, -128); c.lineTo(-20, -128); c.lineTo(-120, 0); c.fill(); c.restore();
    txt(c, '</>', 0, -54, { size: 72, fam: SPG, weight: 700, fill: '#fff', shadow: 'rgba(0,0,0,.2)', sOff: [0, 4] });
    c.beginPath(); c.moveTo(-168, 44); c.lineTo(168, 44); c.lineTo(156, 86); c.quadraticCurveTo(152, 96, 140, 96); c.lineTo(-140, 96); c.quadraticCurveTo(-152, 96, -156, 86); c.closePath();
    fs(c, lg(c, 0, 44, 0, 96, ['#eef1f8', '#c4cbdb', '#9aa3b8']));
    rr(c, -34, 44, 68, 12, 6); c.fillStyle = '#8a93a8'; c.fill();
  });
  add('tech', 'gamepad', 'Gamepad', c => {
    union(c, [k => rr(k, -150, -78, 300, 120, 58), k => circ(k, -100, 30, 66), k => circ(k, 100, 30, 66)], lg(c, 0, -80, 0, 100, ['#a48bff', '#7b61ff', '#5a3fd6']));
    gloss(c, -60, -56, 50, 10, 0, .35);
    c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 6;
    c.beginPath(); [[-12, -48], [12, -48], [12, -24], [36, -24], [36, 0], [12, 0], [12, 24], [-12, 24], [-12, 0], [-36, 0], [-36, -24], [-12, -24]].forEach(([x, y], i) => { const X = x - 92, Y = y + 2; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath(); c.fill(); c.stroke();
    [[94, -34, '#ffd23f'], [124, -6, '#ff4d6d'], [94, 22, '#06d6a0'], [64, -6, '#4cc9f0']].forEach(([x, y, col]) => { circ(c, x, y, 15); fs(c, col, 6); gloss(c, x - 4, y - 5, 4, 3, 0, .8); });
    rr(c, -34, -22, 26, 12, 6); fs(c, '#3b2d7a', 0); rr(c, 8, -22, 26, 12, 6); fs(c, '#3b2d7a', 0);
    circ(c, -42, 50, 20); fs(c, '#3b2d7a', 6); circ(c, 42, 50, 20); fs(c, '#3b2d7a', 6);
  });
  add('tech', 'headphone', 'Headphone', c => {
    c.save(); c.lineCap = 'round'; c.beginPath(); c.arc(0, 30, 124, Math.PI * 1.02, Math.PI * 1.98);
    c.lineWidth = 46; c.strokeStyle = INK; c.stroke(); c.lineWidth = 28; c.strokeStyle = lg(c, 0, -100, 0, 30, ['#ffb057', '#ff7a18']); c.stroke();
    c.lineWidth = 6; c.strokeStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.arc(0, 30, 128, Math.PI * 1.25, Math.PI * 1.6); c.stroke(); c.restore();
    [-1, 1].forEach(d => {
      rr(c, d > 0 ? 98 : -164, -6, 66, 140, 30); fs(c, lg(c, 0, -6, 0, 134, ['#ff9a3c', '#ff7a18', '#e0570b']));
      rr(c, d > 0 ? 80 : -104, 10, 24, 108, 12); fs(c, '#2b2433', 7);
      gloss(c, d * 140, 20, 8, 22, 0, .4);
    });
  });
  add('tech', 'mouse', 'Mouse Gaming', c => {
    c.save(); c.rotate(-.3);
    rr(c, -88, -132, 176, 268, 88); fs(c, lg(c, -80, -130, 80, 130, ['#f7f8fc', '#d5dae7', '#a8b0c5']));
    c.save(); rr(c, -88, -132, 176, 268, 88); c.clip();
    c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(0, -132); c.lineTo(0, -30); c.moveTo(-88, -30); c.quadraticCurveTo(0, -10, 88, -30); c.stroke();
    c.fillStyle = lg(c, -80, 0, 80, 0, ['#ff4d6d', '#ffd23f', '#06d6a0', '#4cc9f0', '#7b61ff']); c.fillRect(-90, 96, 180, 14);
    c.restore();
    rr(c, -13, -112, 26, 54, 13); fs(c, '#ff7a18', 6);
    gloss(c, -44, -84, 14, 30, .1, .6);
    c.restore();
  });
  add('tech', 'wifi', 'WiFi Kuat', c => {
    const cy = 120, a0 = -Math.PI * .75, a1 = -Math.PI * .25;
    c.save(); c.lineCap = 'round';
    [70, 140, 210].forEach(r => { c.beginPath(); c.arc(0, cy, r, a0, a1); c.lineWidth = 56; c.strokeStyle = INK; c.stroke(); });
    [70, 140, 210].forEach((r, i) => { c.beginPath(); c.arc(0, cy, r, a0, a1); c.lineWidth = 38; c.strokeStyle = ['#ffd23f', '#ff9f1c', '#ff7a18'][i]; c.stroke(); });
    c.restore();
    circ(c, 0, cy, 30); fs(c, '#ffe066');
    gloss(c, -8, cy - 10, 8, 6, 0, .7);
  });
  add('tech', 'baterai', 'Baterai 100%', c => {
    rr(c, 150, -34, 22, 68, 9); fs(c, '#2b2433');
    rr(c, -166, -82, 318, 164, 34); fs(c, '#ffffff', 12);
    const g = lg(c, 0, -60, 0, 60, ['#8ef0a8', '#38d97a', '#16a34a']);
    for (let i = 0; i < 4; i++) { rr(c, -146 + i * 72, -62, 62, 124, 14); c.fillStyle = g; c.fill(); }
    gloss(c, -40, -48, 90, 6, 0, .4);
    txt(c, '100%', -8, 2, { size: 76, fam: SPG, weight: 700, fill: '#fff', stroke: INK, sw: 14 });
  }, { text: true });
  add('tech', 'pixel-hati', 'Pixel Love', c => {
    const map = ['..KKK...KKK..', '.KRRRK.KRRRK.', 'KRWWRRKRRRRDK', 'KRWRRRRRRRRDK', 'KRRRRRRRRRRDK', '.KRRRRRRRRRK.', '..KRRRRRRRDK.', '...KRRRRRDK..', '....KRRRDK...', '.....KRDK....', '......K......'];
    const col = { K: INK, R: '#ff3b6b', W: '#ffffff', D: '#c9184a' }, cs = 25, ox = -13 * cs / 2, oy = -11 * cs / 2;
    map.forEach((row, y) => row.split('').forEach((ch, x) => { if (col[ch]) { c.fillStyle = col[ch]; c.fillRect(ox + x * cs - .5, oy + y * cs - .5, cs + 1, cs + 1); } }));
    c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(ox + 8 * cs, oy + 2 * cs, cs, cs);
  });
  add('tech', 'els-tag', 'ELS.ID', c => {
    c.save(); c.rotate(-.1);
    c.beginPath(); c.moveTo(-170, 0); c.lineTo(-112, -78); c.lineTo(146, -78); c.quadraticCurveTo(168, -78, 168, -56); c.lineTo(168, 56); c.quadraticCurveTo(168, 78, 146, 78); c.lineTo(-112, 78); c.closePath();
    fs(c, lg(c, 0, -78, 0, 78, ['#ffa04d', '#ff7a18', '#e85d00']), 10);
    circ(c, -118, 0, 14); fs(c, '#fff', 7);
    txt(c, 'ELS.ID', 24, -12, { size: 84, fam: POP, weight: 800, fill: '#fff', maxW: 240, shadow: 'rgba(120,40,0,.35)', sOff: [0, 5] });
    txt(c, 'COMPUTER STORE', 24, 46, { size: 22, fam: SPG, weight: 700, ls: .22, fill: '#fff3e6', maxW: 230 });
    c.restore();
    twinkle(c, 150, -110, 22, '#fff6b0');
  }, { text: true });
  add('tech', 'notif', 'Notif Love', c => {
    c.beginPath(); c.moveTo(-20, 60); c.lineTo(0, 108); c.lineTo(28, 60); fs(c, '#ff2d55');
    rr(c, -160, -92, 320, 156, 50); fs(c, lg(c, 0, -92, 0, 64, ['#ff5c7a', '#ff2d55', '#e0002e']));
    c.beginPath(); c.moveTo(-16, 56); c.lineTo(0, 96); c.lineTo(22, 56); c.fillStyle = '#ff1f4b'; c.fill();
    heartP(c, -86, -12, 88); c.fillStyle = '#fff'; c.fill();
    txt(c, '999+', 46, -12, { size: 76, fam: POP, weight: 800, fill: '#fff', maxW: 160 });
    gloss(c, -100, -70, 40, 8, 0, .35);
  }, { text: true });

  /* ===== SPESIAL ===== */
  add('spesial', 'hari-ibu', 'Hari Ibu', c => {
    polar(c, 0, -22, t => 138 + 9 * Math.cos(t * 18)); fs(c, lg(c, 0, -170, 0, 120, ['#ffb3cf', '#ff6fa5', '#e0457b']));
    circ(c, 0, -22, 110); fs(c, rg(c, 0, -22, 120, ['#fffaf3', '#ffeaf2']), 7, '#e0457b');
    c.save(); c.setLineDash([6, 8]); c.lineWidth = 3; c.strokeStyle = '#ff8fb8'; circ(c, 0, -22, 98); c.stroke(); c.restore();
    txt(c, 'I', -40, -70, { size: 70, fam: POP, weight: 800, fill: INK });
    heartP(c, 26, -70, 66); fs(c, lg(c, 0, -100, 0, -40, ['#ff6b8b', '#e5133a']), 6);
    txt(c, 'Mama', 0, 6, { size: 70, fam: PAC, weight: 400, fill: '#e0457b', maxW: 190 });
    ribbon(c, 0, 116, 270, 52, lg(c, 0, 90, 0, 142, ['#ff6fa5', '#d6336c']), '#a61e4d');
    txt(c, 'SELAMAT HARI IBU', 0, 116, { size: 26, fam: POP, weight: 800, ls: .08, fill: '#fff', maxW: 236 });
  }, { text: true });
  add('spesial', 'pohon-natal', 'Pohon Natal', c => {
    rr(c, -24, 102, 48, 56, 8); fs(c, lg(c, 0, 102, 0, 158, ['#a0522d', '#6b3410']));
    const tiers = [[-40, 120, 156], [-100, 40, 118], [-146, -40, 80]];
    tiers.forEach(([top, base, hw]) => {
      roundShape(c, k => { k.beginPath(); k.moveTo(0, top); k.lineTo(hw, base); k.quadraticCurveTo(0, base + 16, -hw, base); k.closePath(); }, lg(c, 0, top, 0, base, ['#52d273', '#1f9d55', '#137a3f']), 20);
    });
    c.save(); c.strokeStyle = '#ffd23f'; c.lineWidth = 7; c.lineCap = 'round';
    [[-100, 92, 18], [-60, 4, 12], [-30, -70, 6]].forEach(([x0, y0, dy]) => { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(0, y0 + dy + 22, -x0, y0 - 14); c.stroke(); });
    c.restore();
    [[-70, 80, '#ff4d6d'], [60, 64, '#4cc9f0'], [10, 100, '#ffd23f'], [-30, 20, '#ff9f1c'], [48, -10, '#ff4d6d'], [-16, -60, '#c77dff'], [110, 104, '#ffd23f']].forEach(([x, y, col]) => { circ(c, x, y, 13); fs(c, col, 5); gloss(c, x - 4, y - 4, 4, 3, 0, .85); });
    roundShape(c, k => starP(k, 0, -150, 38, 18), lg(c, 0, -190, 0, -110, ['#fff27a', '#ffc300']), 10);
  });
  add('spesial', 'kado', 'Kado', c => {
    rr(c, -128, -18, 256, 172, 16); fs(c, lg(c, 0, -18, 0, 154, ['#ff5c6c', '#ef233c', '#c1121f']));
    c.fillStyle = 'rgba(255,255,255,.55)'; [[-90, 30], [-60, 100], [80, 40], [96, 116], [-100, 136], [60, 136]].forEach(([x, y]) => { circ(c, x, y, 8); c.fill(); });
    rr(c, -24, -18, 48, 172, 0); fs(c, lg(c, -24, 0, 24, 0, ['#ffe066', '#ffc300', '#e0a000']), 6);
    rr(c, -150, -70, 300, 60, 14); fs(c, lg(c, 0, -70, 0, -10, ['#ff6b7a', '#d90429']));
    rr(c, -26, -70, 52, 60, 0); fs(c, lg(c, -26, 0, 26, 0, ['#ffe066', '#ffc300', '#e0a000']), 6);
    [-1, 1].forEach(d => { c.beginPath(); c.moveTo(0, -70); c.bezierCurveTo(d * 30, -170, d * 130, -150, d * 96, -96); c.bezierCurveTo(d * 80, -74, d * 30, -70, 0, -70); c.closePath(); fs(c, lg(c, 0, -160, 0, -70, ['#fff3a3', '#ffc300'])); });
    circ(c, 0, -76, 18); fs(c, '#ffc300');
    gloss(c, -100, -54, 26, 6, 0, .45);
  });
  add('spesial', 'kembang-api', 'Kembang Api', c => {
    const cols = ['#ffd23f', '#ff4d8d', '#4cc9f0', '#ff9f1c', '#9d7bff', '#06d6a0'];
    const cx = -14, cy = -14;
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * TAU - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
      const r0 = 38, r1 = 132, w = 13;
      c.beginPath(); c.moveTo(cx + ca * r0, cy + sa * r0); c.lineTo(cx + ca * r1 + px * w, cy + sa * r1 + py * w); c.quadraticCurveTo(cx + ca * (r1 + 18), cy + sa * (r1 + 18), cx + ca * r1 - px * w, cy + sa * r1 - py * w); c.closePath();
      fs(c, cols[i % cols.length], 6);
      circ(c, cx + ca * 156, cy + sa * 156, 8); fs(c, cols[(i + 2) % cols.length], 5);
    }
    twinkle(c, cx, cy, 46, '#fff6b0');
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; circ(c, 128 + Math.cos(a) * 36, 128 + Math.sin(a) * 36, 7); fs(c, cols[i % 6], 5); }
    twinkle(c, 128, 128, 16, '#fff');
  });
  add('spesial', 'tahun-baru', 'Tahun Baru', c => {
    const d = new Date(), yr = String(d.getMonth() >= 9 ? d.getFullYear() + 1 : d.getFullYear());
    confetti(c, [[-150, -40, 14, 30, .5, '#ff4d8d'], [150, -30, 14, 28, -.6, '#4cc9f0'], [-140, 120, 12, 26, -.3, '#06d6a0'], [146, 126, 14, 26, .7, '#ff9f1c'], [-30, 150, 12, 22, 1.1, '#9d7bff'], [70, 150, 10, 22, -.9, '#ffd23f']]);
    rr(c, -150, -158, 300, 54, 27); fs(c, '#1b1340');
    txt(c, 'HAPPY NEW YEAR', 0, -131, { size: 27, fam: POP, weight: 800, ls: .12, fill: '#ffd23f', maxW: 260 });
    txt(c, yr, 0, 30, { size: 216, fam: BEB, weight: 400, ls: .02, maxW: 320, stroke: INK, sw: 18, shadow: INK, sOff: [7, 9],
      fill: (k, s, a) => lg(k, 0, -a, 0, 0, ['#fff6bf', '#ffd23f', '#f0a000', '#ffe27a']), stroke2: 'rgba(255,255,255,.6)', sw2: 3 });
    twinkle(c, 148, -70, 22, '#fff6b0'); twinkle(c, -152, 50, 18, '#fff');
  }, { text: true });
  add('spesial', 'ketupat', 'Ketupat', c => {
    const cy = 30, hd = 132;
    c.save(); c.lineCap = 'round';
    [[-1, -70], [1, -60]].forEach(([d, ex]) => { const p = k => { k.beginPath(); k.moveTo(0, cy - hd + 6); k.bezierCurveTo(d * 20, -150, d * 70, -170, d * 96 + ex * 0, -132); }; p(c); c.lineWidth = 34; c.strokeStyle = INK; c.stroke(); p(c); c.lineWidth = 18; c.strokeStyle = d < 0 ? '#7cb518' : '#a7c957'; c.stroke(); });
    c.restore();
    const dia = k => { k.beginPath(); k.moveTo(0, cy - hd); k.lineTo(hd, cy); k.lineTo(0, cy + hd); k.lineTo(-hd, cy); k.closePath(); };
    dia(c); fs(c, '#7cb518'); c.save(); dia(c); c.clip(); c.translate(0, cy); c.rotate(Math.PI / 4);
    const n = 4, cs = hd * Math.SQRT2 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = -hd / Math.SQRT2 + i * cs, y = -hd / Math.SQRT2 + j * cs;
      c.fillStyle = (i + j) % 2 ? '#a7c957' : '#6a994e'; c.fillRect(x, y, cs, cs);
      c.fillStyle = 'rgba(255,255,255,.22)'; (i + j) % 2 ? c.fillRect(x, y, cs, cs * .18) : c.fillRect(x, y, cs * .18, cs);
    }
    c.restore(); dia(c); fs(c, null, 10);
    c.save(); c.translate(116, -118); c.rotate(-.3);
    c.beginPath(); c.arc(0, 0, 40, Math.PI * .3, Math.PI * 1.7, false); c.arc(14, -8, 32, Math.PI * 1.55, Math.PI * .45, true); c.closePath();
    fs(c, lg(c, -40, -40, 40, 40, ['#fff3a3', '#ffc300']), 7); c.restore();
    twinkle(c, -128, -100, 20, '#fff6b0');
  });
  add('spesial', 'merah-putih', 'Merah Putih', c => {
    rr(c, -156, -168, 14, 336, 7); fs(c, lg(c, -156, 0, -142, 0, ['#e6e9f0', '#9aa3b8']), 7);
    circ(c, -149, -166, 14); fs(c, rg(c, -149, -166, 16, ['#fff6bf', '#ffc300'], -153, -170), 6);
    const x0 = -142, x1 = 166, top = -142, hh = 96, n = 40, wy = x => 12 * Math.sin((x - x0) / (x1 - x0) * Math.PI * 1.6);
    const edge = (off, rev) => { for (let i = 0; i <= n; i++) { const t = rev ? 1 - i / n : i / n, x = x0 + (x1 - x0) * t; c.lineTo(x, top + off + wy(x) * t); } };
    c.beginPath(); edge(0); edge(hh, true); c.closePath(); c.fillStyle = '#e70011'; c.fill();
    c.beginPath(); edge(hh); edge(hh * 2, true); c.closePath(); c.fillStyle = '#ffffff'; c.fill();
    c.save(); c.beginPath(); edge(0); edge(hh * 2, true); c.closePath(); c.clip();
    const sh = c.createLinearGradient(x0, 0, x1, 0);
    for (let i = 0; i <= 8; i++) sh.addColorStop(i / 8, i % 2 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.14)');
    c.fillStyle = sh; c.fillRect(x0, top - 30, x1 - x0, hh * 2 + 60); c.restore();
    c.beginPath(); edge(0); edge(hh * 2, true); c.closePath(); fs(c, null, 10);
  });

  /* ---------------- RENDER DIE-CUT + CACHE ---------------- */
  const FONT_SPECS = ['800 40px Poppins', '700 40px Fredoka', '400 40px Pacifico', '400 40px "Bebas Neue"', '700 40px Caveat',
    '700 40px "Space Grotesk"', 'italic 800 40px "Playfair Display"'];
  const fontsOk = () => !document.fonts || FONT_SPECS.every(f => { try { return document.fonts.check(f); } catch (e) { return true; } });
  const fontsReady = document.fonts ? Promise.all(FONT_SPECS.map(f => document.fonts.load(f).catch(() => null))).then(() => true) : Promise.resolve(true);

  function render(def, px) {
    px = Math.max(8, Math.round(px));
    const k = px / U;
    const art = mk(px), a = art.getContext('2d');
    a.translate(px / 2, px / 2); a.scale(k, k); a.lineJoin = 'round'; a.lineCap = 'round';
    try { def.art(a); } catch (e) { console.warn('stiker', def.id, e); }
    // siluet putih
    const sil = mk(px), s = sil.getContext('2d');
    s.drawImage(art, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#fff'; s.fillRect(0, 0, px, px);
    // garis die-cut: siluet digeser melingkar (dilasi)
    const ol = mk(px), o = ol.getContext('2d'), R = (def.ol || 14) * k;
    [[1, 40], [.72, 28], [.42, 18]].forEach(([f, n]) => { for (let i = 0; i < n; i++) { const t = i / n * TAU; o.drawImage(sil, Math.cos(t) * R * f, Math.sin(t) * R * f); } });
    o.drawImage(sil, 0, 0);
    // komposisi akhir
    const fin = mk(px), f = fin.getContext('2d');
    f.save(); f.shadowColor = 'rgba(25,10,35,.34)'; f.shadowBlur = 14 * k; f.shadowOffsetY = 7 * k;
    if ('filter' in f && px >= 48) f.filter = 'blur(' + (0.45 * Math.max(1, k)).toFixed(2) + 'px)';
    f.drawImage(ol, 0, 0); f.restore();
    f.save(); f.globalCompositeOperation = 'source-atop'; f.fillStyle = lg(f, 0, 0, 0, px, ['rgba(255,255,255,0)', 'rgba(210,200,225,.35)']); f.fillRect(0, 0, px, px); f.restore();
    f.drawImage(art, 0, 0);
    art.width = sil.width = ol.width = 0;
    return fin;
  }

  const cache = new Map();
  function stickerCanvas(id, size) {
    const def = typeof id === 'object' ? id : S.find(x => x.id === id);
    if (!def) return null;
    const px = Math.max(8, Math.round(size || 256)), key = def.id + '@' + px;
    if (cache.has(key)) { const v = cache.get(key); cache.delete(key); cache.set(key, v); return v; }
    const cv = render(def, px);
    if (!def.text || fontsOk()) {
      cache.set(key, cv);
      if (cache.size > 160) cache.delete(cache.keys().next().value);
    }
    return cv;
  }
  S.forEach(def => {
    def.draw = function (ctx, s) {
      const m = ctx.getTransform ? ctx.getTransform() : { a: 1, b: 0 };
      const sc = Math.hypot(m.a, m.b) || 1, px = Math.min(2048, Math.ceil(s * sc));
      ctx.drawImage(stickerCanvas(def, px), -s / 2, -s / 2, s, s);
    };
  });

  Object.assign(PB, {
    STICKERS: S,
    STICKER_CATS: [['lucu', 'Lucu'], ['teks', 'Teks'], ['gaya', 'Gaya'], ['tech', 'Gadget'], ['spesial', 'Spesial']],
    stickerCanvas,
    stickersReady: fontsReady,
    clearStickerCache() { cache.clear(); }
  });
})();
