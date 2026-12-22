/* Latar v17 — Gradasi, Soft, Pola Lucu (polkadot, love, hexagon…), Tirai. Canvas 2D murni, tanpa gambar luar. */
(function () {
  const PB = window.PB;
  if (!PB || !PB.BACKGROUNDS) return;
  const TAU = Math.PI * 2;
  const rng = s => (PB.rng ? PB.rng(s) : Math.random);

  function lin(ctx, w, h, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(s => g.addColorStop(s[0], s[1])); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
  function rad(ctx, w, h, x, y, r, stops) { const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, r)); stops.forEach(s => g.addColorStop(s[0], s[1])); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
  function grain(ctx, w, h, seed, a) { const r = rng(seed), n = Math.round(w * h / 380), k = Math.max(1, w / 900); for (let i = 0; i < n; i++) { ctx.fillStyle = r() > .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; ctx.fillRect(r() * w, r() * h, 1.4 * k, 1.4 * k); } }
  function vignette(ctx, w, h, a) { rad(ctx, w, h, w / 2, h * .45, Math.hypot(w, h) * .62, [[0, 'rgba(0,0,0,0)'], [.6, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${a})`]]); }
  function soft(ctx, w, h, k, fn) { const c = document.createElement('canvas'); c.width = Math.max(8, Math.round(w * k)); c.height = Math.max(8, Math.round(h * k)); const x = c.getContext('2d'); x.scale(k, k); fn(x, w, h); ctx.save(); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(c, 0, 0, w, h); ctx.restore(); }
  /* gradasi mesh: beberapa titik warna besar yang menyatu */
  function mesh(ctx, w, h, base, blobs) {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    soft(ctx, w, h, .06, (x, W, H) => blobs.forEach(([fx, fy, fr, c]) => rad(x, W, H, fx * W, fy * H, fr * Math.max(W, H), [[0, c], [1, c.replace(/[\d.]+\)$/, '0)')]])));
  }
  function heart(ctx, x, y, s) { // hati, titik tengah (x,y), lebar ±s
    ctx.beginPath(); ctx.moveTo(x, y + s * .35);
    ctx.bezierCurveTo(x - s * .1, y + s * .25, x - s * .5, y + s * .05, x - s * .5, y - s * .18);
    ctx.bezierCurveTo(x - s * .5, y - s * .45, x - s * .18, y - s * .55, x, y - s * .28);
    ctx.bezierCurveTo(x + s * .18, y - s * .55, x + s * .5, y - s * .45, x + s * .5, y - s * .18);
    ctx.bezierCurveTo(x + s * .5, y + s * .05, x + s * .1, y + s * .25, x, y + s * .35); ctx.closePath();
  }
  function star(ctx, x, y, r, n, k) { ctx.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU - Math.PI / 2, rr = i % 2 ? r * (k || .45) : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); }
  function hexPath(ctx, x, y, r) { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); }
  function hexGrid(w, h, r, fn) { const dx = Math.sqrt(3) * r, dy = 1.5 * r; let row = 0; for (let y = -r; y < h + r * 2; y += dy, row++) for (let x = (row % 2 ? dx / 2 : 0) - dx; x < w + dx; x += dx) fn(x, y, row); }
  function dots(ctx, w, h, step, r, colors, stagger) {
    let row = 0;
    for (let y = step / 2; y < h + step; y += step, row++) for (let x = (stagger && row % 2 ? step : step / 2); x < w + step; x += step) {
      ctx.fillStyle = colors[(row + Math.round(x / step)) % colors.length]; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
  }
  /* tirai kain berlipit (versi lebih kaya: bayangan lipatan + kilap) */
  function curtain(ctx, w, h, c, folds, opt) {
    opt = opt || {};
    ctx.fillStyle = c.base; ctx.fillRect(0, 0, w, h);
    soft(ctx, w, h, .3, (x, W, H) => {
      const fw = W / folds;
      for (let i = -1; i <= folds; i++) {
        const x0 = i * fw, g = x.createLinearGradient(x0, 0, x0 + fw, 0);
        g.addColorStop(0, c.lo); g.addColorStop(.3, c.mid); g.addColorStop(.5, c.hi); g.addColorStop(.72, c.mid); g.addColorStop(1, c.lo);
        x.fillStyle = g; x.beginPath();
        const sw = opt.tied ? (i < folds / 2 ? -1 : 1) * fw * .25 * Math.abs(i - folds / 2 + .5) / folds : 0;
        x.moveTo(x0, 0); x.bezierCurveTo(x0 + fw * .08, H * .35, x0 - fw * .06 + sw, H * .7, x0 - fw * .03 + sw, H);
        x.lineTo(x0 + fw * 1.03 + sw, H); x.bezierCurveTo(x0 + fw * 1.06 + sw, H * .7, x0 + fw * .92, H * .35, x0 + fw, 0); x.closePath(); x.fill();
      }
    });
    rad(ctx, w, h, w / 2, h * .42, Math.max(w, h) * .6, [[0, 'rgba(255,255,255,' + (opt.glow || .18) + ')'], [1, 'rgba(255,255,255,0)']]);
    if (opt.valance) { // kain atas (lambrekin) panggung
      const vh = h * .12, n = 6, sw = w / n;
      for (let i = 0; i < n; i++) { const g = ctx.createLinearGradient(0, 0, 0, vh * 1.3); g.addColorStop(0, c.lo); g.addColorStop(.6, c.hi); g.addColorStop(1, c.mid); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(i * sw, 0); ctx.lineTo((i + 1) * sw, 0); ctx.lineTo((i + 1) * sw, vh * .55); ctx.quadraticCurveTo((i + .5) * sw, vh * 1.35, i * sw, vh * .55); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = opt.valance; ctx.fillRect(0, vh * .5, w, Math.max(2, h * .006));
      for (let i = 0; i <= n; i++) { ctx.beginPath(); ctx.arc(i * sw, vh * .58, w * .012, 0, TAU); ctx.fill(); }
    }
  }
  function stringLights(ctx, w, h, seed, rows, cols) { // tirai lampu (fairy light curtain)
    const r = rng(seed);
    for (let i = 0; i < rows; i++) {
      const x = (i + .5) * w / rows;
      ctx.strokeStyle = 'rgba(255,240,210,.18)'; ctx.lineWidth = Math.max(1, w / 900); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h * (.75 + r() * .25)); ctx.stroke();
      for (let j = 0; j < cols; j++) {
        const y = (j + .3 + r() * .4) * h / cols * (.75 + r() * .25), s = w * (.006 + r() * .006);
        const g = ctx.createRadialGradient(x, y, 0, x, y, s * 5); g.addColorStop(0, 'rgba(255,236,180,.95)'); g.addColorStop(.25, 'rgba(255,205,120,.5)'); g.addColorStop(1, 'rgba(255,190,90,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, s * 5, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff7df'; ctx.beginPath(); ctx.arc(x, y, s * .8, 0, TAU); ctx.fill();
      }
    }
  }

  /* ---------- 🌈 GRADASI ---------- */
  const G = (id, name, fn) => ({ id, name, cat: 'gradasi', draw: fn });
  const gradasi = [
    G('gr-peach', 'Peach Fuzz', (c, w, h) => { lin(c, w, h, 0, 0, w, h, [[0, '#ffe1c6'], [.5, '#ffb89a'], [1, '#f78f8f']]); grain(c, w, h, 21, .02); }),
    G('gr-cotton', 'Cotton Candy', (c, w, h) => { lin(c, w, h, 0, 0, w, h, [[0, '#a8d8ff'], [.5, '#e3c6ff'], [1, '#ffc1dc']]); grain(c, w, h, 22, .02); }),
    G('gr-sunrise', 'Sunrise', (c, w, h) => { lin(c, w, h, 0, 0, 0, h, [[0, '#ffd27a'], [.45, '#ff9e6b'], [1, '#ff6f91']]); grain(c, w, h, 23, .02); }),
    G('gr-lavender', 'Kabut Lavender', (c, w, h) => { lin(c, w, h, 0, 0, w * .3, h, [[0, '#f3e9ff'], [.5, '#cdb6f3'], [1, '#9d8de0']]); grain(c, w, h, 24, .02); }),
    G('gr-mint', 'Mint Sky', (c, w, h) => { lin(c, w, h, 0, 0, 0, h, [[0, '#d7fbf0'], [.55, '#a8e6e0'], [1, '#86b9f0']]); grain(c, w, h, 25, .02); }),
    G('gr-ocean', 'Biru Samudra', (c, w, h) => { lin(c, w, h, 0, 0, w, h, [[0, '#6fd6ff'], [.5, '#3a86ff'], [1, '#2b3a9c']]); grain(c, w, h, 26, .02); }),
    G('gr-els', 'Oranye ELS', (c, w, h) => { lin(c, w, h, 0, 0, w, h, [[0, '#ffd3a1'], [.45, '#ff8a3d'], [1, '#e2531a']]); rad(c, w, h, w * .3, h * .25, w * .9, [[0, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]); grain(c, w, h, 27, .02); }),
    G('gr-duo-sunset', 'Senja Duo', (c, w, h) => { lin(c, w, h, 0, 0, w, h, [[0, '#ff5f6d'], [1, '#ffc371']]); grain(c, w, h, 28, .02); }),
    G('gr-berry', 'Berry Ungu', (c, w, h) => { lin(c, w, h, 0, h, w, 0, [[0, '#5b2a86'], [.5, '#b5179e'], [1, '#f72585']]); grain(c, w, h, 29, .025); }),
    G('gr-lemon', 'Lemon Segar', (c, w, h) => { lin(c, w, h, 0, 0, w, h, [[0, '#fff6b7'], [.5, '#c8f5a3'], [1, '#7ee0b5']]); grain(c, w, h, 30, .02); }),
    G('gr-midnight', 'Midnight', (c, w, h) => { lin(c, w, h, 0, 0, 0, h, [[0, '#0f2027'], [.5, '#203a43'], [1, '#2c5364']]); grain(c, w, h, 31, .03); }),
    G('gr-mesh-pastel', 'Mesh Pastel', (c, w, h) => { mesh(c, w, h, '#fbe9f0', [[.15, .15, .6, 'rgba(255,190,215,.95)'], [.85, .2, .55, 'rgba(190,215,255,.95)'], [.25, .85, .6, 'rgba(200,245,225,.9)'], [.85, .85, .55, 'rgba(255,225,180,.9)']]); grain(c, w, h, 32, .02); }),
    G('gr-mesh-aurora', 'Mesh Aurora', (c, w, h) => { mesh(c, w, h, '#1d1240', [[.2, .2, .6, 'rgba(0,214,170,.85)'], [.8, .3, .6, 'rgba(120,90,255,.9)'], [.5, .9, .7, 'rgba(255,80,170,.8)']]); grain(c, w, h, 33, .03); }),
    G('gr-mesh-sunset', 'Mesh Senja', (c, w, h) => { mesh(c, w, h, '#ffb38a', [[.1, .1, .6, 'rgba(255,120,120,.9)'], [.9, .2, .55, 'rgba(255,210,120,.9)'], [.5, .95, .7, 'rgba(200,110,220,.85)']]); grain(c, w, h, 34, .02); }),
    G('gr-holo', 'Holo Lembut', (c, w, h) => { lin(c, w, h, 0, 0, w, h, [[0, '#ffdde1'], [.25, '#e0c3fc'], [.5, '#c2e9fb'], [.75, '#d4fc79'], [1, '#fbc2eb']]); grain(c, w, h, 35, .02); }),
    G('gr-radial-glow', 'Sorot Gradasi', (c, w, h) => { rad(c, w, h, w * .5, h * .42, Math.max(w, h) * .75, [[0, '#fff1e0'], [.4, '#ffb3c6'], [1, '#7b5ea7']]); grain(c, w, h, 36, .02); })
  ];

  /* ---------- 🌸 SOFT (warna lembut ala studio) ---------- */
  const S = (id, name, inner, mid, outer) => ({ id, name, cat: 'soft', draw(c, w, h) {
    rad(c, w, h, w * .5, h * .38, Math.max(w, h) * .85, [[0, inner], [.55, mid], [1, outer]]);
    vignette(c, w, h, .12); grain(c, w, h, id.length * 7, .018);
  } });
  const softs = [
    S('sf-krem', 'Krem Lembut', '#fffaf2', '#f4eadb', '#dccbb3'),
    S('sf-blush', 'Blush Pink', '#fff3f5', '#fbd9e0', '#e9b2bf'),
    S('sf-babyblue', 'Baby Blue', '#f5fbff', '#d6ebfb', '#a9cdeb'),
    S('sf-sage', 'Sage Muda', '#f6faf3', '#dfe9d6', '#b6c9a8'),
    S('sf-butter', 'Butter Yellow', '#fffdf1', '#fdf1c4', '#ecd58c'),
    S('sf-lilac', 'Lilac Kabut', '#fbf7ff', '#e8dcf8', '#c6b2e6'),
    S('sf-peach', 'Peach Studio', '#fff6ef', '#fde0cc', '#f0b896'),
    S('sf-mutiara', 'Abu Mutiara', '#fbfbfc', '#e7e8ec', '#c2c5cd'),
    S('sf-mocha', 'Mocha Susu', '#f7efe7', '#e0cbb8', '#b69780'),
    S('sf-mint', 'Mint Susu', '#f4fffb', '#d3f3e6', '#9fd8c2'),
    S('sf-coral', 'Coral Lembut', '#fff5f1', '#ffd6c9', '#f3a593'),
    S('sf-skyrose', 'Langit Rosé', '#fdf6fb', '#ead9f2', '#c7cdef')
  ];

  /* ---------- 🎀 POLA LUCU ---------- */
  const P = (id, name, fn) => ({ id, name, cat: 'pola', draw: fn });
  const pola = [
    P('pl-dot-pink', 'Polkadot Pink', (c, w, h) => { c.fillStyle = '#ffd6e3'; c.fillRect(0, 0, w, h); dots(c, w, h, w / 9, w / 40, ['#ffffff'], true); vignette(c, w, h, .1); }),
    P('pl-dot-krem', 'Polkadot Krem', (c, w, h) => { c.fillStyle = '#f7efe2'; c.fillRect(0, 0, w, h); dots(c, w, h, w / 10, w / 46, ['#e7b98f'], true); grain(c, w, h, 41, .02); }),
    P('pl-dot-navy', 'Polkadot Navy', (c, w, h) => { c.fillStyle = '#1f2a52'; c.fillRect(0, 0, w, h); dots(c, w, h, w / 10, w / 50, ['#fdf5e6'], true); vignette(c, w, h, .25); }),
    P('pl-dot-pelangi', 'Polkadot Pelangi', (c, w, h) => { c.fillStyle = '#fffaf3'; c.fillRect(0, 0, w, h); dots(c, w, h, w / 8, w / 34, ['#ffadad', '#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff', '#bdb2ff', '#ffc6ff'], true); }),
    P('pl-dot-besar', 'Polkadot Jumbo', (c, w, h) => { c.fillStyle = '#ffe9a8'; c.fillRect(0, 0, w, h); dots(c, w, h, w / 4.2, w / 13, ['#ffbf69'], true); grain(c, w, h, 42, .02); }),
    P('pl-love-pink', 'Love Love Pink', (c, w, h) => {
      lin(c, w, h, 0, 0, 0, h, [[0, '#ffe3ee'], [1, '#ffc2d6']]);
      const st = w / 7; let row = 0;
      for (let y = st * .5; y < h + st; y += st * .9, row++) for (let x = (row % 2 ? st * .5 : 0) + st * .25; x < w + st; x += st) { c.fillStyle = row % 2 ? '#ff7aa2' : '#ffffff'; heart(c, x, y, st * .45); c.fill(); }
    }),
    P('pl-love-merah', 'Love Merah', (c, w, h) => {
      c.fillStyle = '#c9184a'; c.fillRect(0, 0, w, h);
      const st = w / 8; let row = 0;
      for (let y = st * .5; y < h + st; y += st * .85, row++) for (let x = (row % 2 ? st * .5 : 0) + st * .3; x < w + st; x += st) { c.fillStyle = 'rgba(255,214,224,.9)'; heart(c, x, y, st * .38); c.fill(); }
      vignette(c, w, h, .25);
    }),
    P('pl-love-acak', 'Hujan Love', (c, w, h) => {
      lin(c, w, h, 0, 0, w, h, [[0, '#fff0f5'], [1, '#ffd1e1']]);
      const r = rng(43), cols = ['#ff8fab', '#ffb3c6', '#fb6f92', '#ffffff', '#ffc8dd'];
      soft(c, w, h, .2, (x, W, H) => { for (let i = 0; i < 18; i++) { x.fillStyle = 'rgba(255,143,171,.35)'; heart(x, r() * W, r() * H, W * (.12 + r() * .1)); x.fill(); } });
      for (let i = 0; i < 70; i++) { c.save(); const x = r() * w, y = r() * h; c.translate(x, y); c.rotate((r() - .5) * .8); c.fillStyle = cols[i % cols.length]; heart(c, 0, 0, w * (.025 + r() * .045)); c.fill(); c.restore(); }
    }),
    P('pl-love-garis', 'Love Garis', (c, w, h) => {
      c.fillStyle = '#fff6f8'; c.fillRect(0, 0, w, h);
      const sw = w / 12; for (let i = 0; i < 13; i += 2) { c.fillStyle = '#ffe0e9'; c.fillRect(i * sw, 0, sw, h); }
      const st = w / 6; for (let y = st * .5, row = 0; y < h + st; y += st, row++) for (let x = (row % 2 ? st / 2 : 0) + st * .25; x < w + st; x += st) { c.fillStyle = '#ff5d8f'; heart(c, x, y, st * .22); c.fill(); }
    }),
    P('pl-hex-light', 'Hexagon Light', (c, w, h) => {
      lin(c, w, h, 0, 0, 0, h, [[0, '#0d0f1a'], [1, '#151a2e']]);
      const r = w / 9;
      soft(c, w, h, .35, (x, W, H) => { x.lineWidth = W / 130; hexGrid(W, H, r, (cx, cy) => { x.strokeStyle = 'rgba(255,255,255,.55)'; hexPath(x, cx, cy, r * .9); x.stroke(); }); });
      c.lineWidth = Math.max(1.5, w / 500); hexGrid(w, h, r, (cx, cy) => { c.strokeStyle = 'rgba(255,255,255,.95)'; hexPath(c, cx, cy, r * .9); c.stroke(); });
      rad(c, w, h, w * .5, h * .4, w * .9, [[0, 'rgba(120,150,255,.12)'], [1, 'rgba(0,0,0,.45)']]);
    }),
    P('pl-hex-warm', 'Hexagon Hangat', (c, w, h) => {
      lin(c, w, h, 0, 0, 0, h, [[0, '#1b120c'], [1, '#2a1a10']]);
      const r = w / 8;
      soft(c, w, h, .3, (x, W, H) => { x.lineWidth = W / 110; hexGrid(W, H, r, (cx, cy) => { x.strokeStyle = 'rgba(255,190,110,.7)'; hexPath(x, cx, cy, r * .88); x.stroke(); }); });
      c.lineWidth = Math.max(1.5, w / 480); hexGrid(w, h, r, (cx, cy) => { c.strokeStyle = 'rgba(255,232,190,.95)'; hexPath(c, cx, cy, r * .88); c.stroke(); });
      vignette(c, w, h, .45);
    }),
    P('pl-hex-rgb', 'Hexagon RGB', (c, w, h) => {
      c.fillStyle = '#0b0b12'; c.fillRect(0, 0, w, h);
      const r = w / 9, col = (cx) => `hsl(${(cx / w) * 300 + 180},95%,62%)`;
      soft(c, w, h, .35, (x, W, H) => { x.lineWidth = W / 120; hexGrid(W, H, r, (cx, cy) => { x.strokeStyle = col(cx); hexPath(x, cx, cy, r * .9); x.stroke(); }); });
      c.lineWidth = Math.max(1.5, w / 520); hexGrid(w, h, r, (cx, cy) => { c.strokeStyle = 'rgba(255,255,255,.85)'; hexPath(c, cx, cy, r * .9); c.stroke(); });
      vignette(c, w, h, .4);
    }),
    P('pl-honey', 'Sarang Madu Pastel', (c, w, h) => {
      c.fillStyle = '#fff4d6'; c.fillRect(0, 0, w, h);
      const r = w / 10, cols = ['#ffe7a3', '#ffd98a', '#fff0c4'];
      hexGrid(w, h, r, (cx, cy, row) => { c.fillStyle = cols[(row + Math.round(cx / r)) % 3]; hexPath(c, cx, cy, r * .93); c.fill(); });
      grain(c, w, h, 44, .02);
    }),
    P('pl-bintang', 'Bintang Kecil', (c, w, h) => {
      lin(c, w, h, 0, 0, 0, h, [[0, '#2b2d6e'], [1, '#6a4c93']]);
      const r = rng(45);
      for (let i = 0; i < 90; i++) { c.fillStyle = ['#fff6c2', '#ffd6e8', '#ffffff'][i % 3]; star(c, r() * w, r() * h, w * (.008 + r() * .018), 5); c.fill(); }
    }),
    P('pl-candy', 'Garis Candy', (c, w, h) => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
      const cols = ['#ffc8dd', '#bde0fe', '#caffbf', '#fdffb6'], sw = w / 10;
      c.save(); c.translate(w / 2, h / 2); c.rotate(-Math.PI / 5);
      const L = Math.hypot(w, h); for (let i = -Math.ceil(L / sw); i < L / sw; i++) { c.fillStyle = cols[(i % 4 + 4) % 4]; c.fillRect(i * sw, -L, sw * .9, L * 2); }
      c.restore(); grain(c, w, h, 46, .015);
    }),
    P('pl-gingham', 'Kotak Gingham', (c, w, h) => {
      c.fillStyle = '#fff7f9'; c.fillRect(0, 0, w, h);
      const s = w / 10; c.fillStyle = 'rgba(255,143,171,.35)';
      for (let x = 0; x < w; x += s * 2) c.fillRect(x, 0, s, h);
      for (let y = 0; y < h; y += s * 2) c.fillRect(0, y, w, s);
      grain(c, w, h, 47, .015);
    }),
    P('pl-awan', 'Awan Lucu', (c, w, h) => {
      lin(c, w, h, 0, 0, 0, h, [[0, '#9fd3ff'], [1, '#d9efff']]);
      const r = rng(48), st = w / 4;
      for (let y = st * .4, row = 0; y < h + st; y += st * .8, row++) for (let x = (row % 2 ? st * .5 : 0); x < w + st; x += st) {
        const cx = x + (r() - .5) * st * .2, cy = y, s = st * .22; c.fillStyle = '#ffffff';
        c.beginPath(); c.arc(cx - s, cy, s * .7, 0, TAU); c.arc(cx, cy - s * .35, s, 0, TAU); c.arc(cx + s, cy, s * .75, 0, TAU); c.fill(); c.fillRect(cx - s, cy, s * 2, s * .7);
      }
    }),
    P('pl-ceri', 'Ceri Manis', (c, w, h) => {
      c.fillStyle = '#fff3f3'; c.fillRect(0, 0, w, h);
      const st = w / 6;
      for (let y = st * .5, row = 0; y < h + st; y += st * .9, row++) for (let x = (row % 2 ? st * .5 : 0) + st * .25; x < w + st; x += st) {
        const s = st * .12; c.strokeStyle = '#4f772d'; c.lineWidth = s * .35; c.beginPath(); c.moveTo(x - s, y); c.quadraticCurveTo(x - s * .2, y - s * 2.4, x + s * .6, y - s * 2.6); c.moveTo(x + s, y); c.quadraticCurveTo(x + s * .7, y - s * 1.6, x + s * .6, y - s * 2.6); c.stroke();
        c.fillStyle = '#e63946'; c.beginPath(); c.arc(x - s, y + s * .2, s, 0, TAU); c.arc(x + s * 1.1, y + s * .2, s, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(x - s * 1.3, y - s * .1, s * .25, 0, TAU); c.fill();
      }
    })
  ];

  /* ---------- 🎭 TIRAI ---------- */
  const T = (id, name, fn) => ({ id, name, cat: 'tirai', draw: fn });
  const tirai = [
    T('tr-panggung', 'Tirai Panggung Merah', (c, w, h) => { curtain(c, w, h, { base: '#5a0b14', lo: 'rgba(60,4,10,.95)', mid: 'rgba(150,18,32,.95)', hi: 'rgba(222,60,70,.95)' }, 9, { valance: '#e9b949', glow: .2 }); rad(c, w, h, w / 2, h * .55, w * .55, [[0, 'rgba(255,220,160,.22)'], [1, 'rgba(255,220,160,0)']]); vignette(c, w, h, .45); }),
    T('tr-pink', 'Tirai Pink', (c, w, h) => { curtain(c, w, h, { base: '#f6b8c9', lo: 'rgba(214,120,150,.9)', mid: 'rgba(246,184,201,.95)', hi: 'rgba(255,228,236,.95)' }, 10); grain(c, w, h, 51, .015); }),
    T('tr-krem', 'Tirai Krem', (c, w, h) => { curtain(c, w, h, { base: '#e6d3b8', lo: 'rgba(176,148,112,.85)', mid: 'rgba(230,211,184,.95)', hi: 'rgba(255,246,230,.95)' }, 11); grain(c, w, h, 52, .015); }),
    T('tr-sheer', 'Tirai Putih Tipis', (c, w, h) => {
      lin(c, w, h, 0, 0, w, 0, [[0, '#f7f4ef'], [.5, '#ffffff'], [1, '#efe9e1']]);
      soft(c, w, h, .2, (x, W, H) => { for (let i = 0; i < 16; i++) { const xx = i * W / 15; const g = x.createLinearGradient(xx - W / 30, 0, xx + W / 30, 0); g.addColorStop(0, 'rgba(210,200,185,0)'); g.addColorStop(.5, 'rgba(210,200,185,.45)'); g.addColorStop(1, 'rgba(210,200,185,0)'); x.fillStyle = g; x.fillRect(xx - W / 30, 0, W / 15, H); } });
      rad(c, w, h, w * .7, h * .2, w, [[0, 'rgba(255,236,200,.5)'], [1, 'rgba(255,236,200,0)']]); grain(c, w, h, 53, .015);
    }),
    T('tr-biru', 'Tirai Biru Malam', (c, w, h) => { curtain(c, w, h, { base: '#13204a', lo: 'rgba(8,14,40,.95)', mid: 'rgba(30,52,120,.95)', hi: 'rgba(84,120,210,.9)' }, 9, { valance: '#c0c8e8', glow: .12 }); vignette(c, w, h, .4); }),
    T('tr-emas', 'Tirai Emas', (c, w, h) => { curtain(c, w, h, { base: '#8a6119', lo: 'rgba(100,66,10,.95)', mid: 'rgba(196,146,48,.95)', hi: 'rgba(255,226,140,.95)' }, 10, { glow: .25 }); grain(c, w, h, 54, .02); vignette(c, w, h, .3); }),
    T('tr-sage', 'Tirai Sage', (c, w, h) => { curtain(c, w, h, { base: '#a7b79a', lo: 'rgba(110,128,98,.9)', mid: 'rgba(167,183,154,.95)', hi: 'rgba(224,233,214,.95)' }, 10); grain(c, w, h, 55, .015); }),
    T('tr-lampu', 'Tirai Lampu', (c, w, h) => { lin(c, w, h, 0, 0, 0, h, [[0, '#1d1420'], [1, '#2d1c25']]); curtain(c, w, h, { base: 'rgba(0,0,0,0)', lo: 'rgba(30,20,30,.6)', mid: 'rgba(70,45,60,.5)', hi: 'rgba(110,80,95,.45)' }, 9, { glow: .05 }); stringLights(c, w, h, 56, 14, 9); vignette(c, w, h, .35); }),
    T('tr-lampu-pink', 'Tirai Lampu Pink', (c, w, h) => { lin(c, w, h, 0, 0, 0, h, [[0, '#f9c5d5'], [1, '#f2a7c0']]); curtain(c, w, h, { base: 'rgba(0,0,0,0)', lo: 'rgba(214,120,150,.45)', mid: 'rgba(246,184,201,.35)', hi: 'rgba(255,235,242,.5)' }, 10); stringLights(c, w, h, 57, 12, 8); }),
    T('tr-ungu', 'Tirai Beludru Ungu', (c, w, h) => { curtain(c, w, h, { base: '#3b1450', lo: 'rgba(30,6,44,.95)', mid: 'rgba(92,32,120,.95)', hi: 'rgba(170,100,210,.9)' }, 9, { valance: '#e9c46a' }); vignette(c, w, h, .4); })
  ];

  [].concat(gradasi, softs, pola, tirai).forEach(b => PB.BACKGROUNDS.push(b));
})();
