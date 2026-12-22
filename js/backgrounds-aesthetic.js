/* Latar estetik (backdrop foto) — Canvas 2D murni, tanpa gambar luar */
(function () {
  const PB = window.PB;
  if (!PB || !PB.BACKGROUNDS) return;
  const TAU = Math.PI * 2;
  const rng = s => (PB.rng ? PB.rng(s) : Math.random);

  function lin(ctx, w, h, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(s => g.addColorStop(s[0], s[1])); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
  function rad(ctx, w, h, x, y, r, stops) { const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, r)); stops.forEach(s => g.addColorStop(s[0], s[1])); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
  function grain(ctx, w, h, seed, a) { const r = rng(seed), n = Math.round(w * h / 300), k = Math.max(1, w / 900); for (let i = 0; i < n; i++) { ctx.fillStyle = r() > .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; ctx.fillRect(r() * w, r() * h, 1.4 * k, 1.4 * k); } }
  function vignette(ctx, w, h, a) { rad(ctx, w, h, w / 2, h * .45, Math.hypot(w, h) * .62, [[0, 'rgba(0,0,0,0)'], [.55, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${a})`]]); }
  /* gambar di kanvas kecil lalu diperbesar → lembut seperti di luar fokus */
  function soft(ctx, w, h, k, fn) { const c = document.createElement('canvas'); c.width = Math.max(8, Math.round(w * k)); c.height = Math.max(8, Math.round(h * k)); const x = c.getContext('2d'); x.scale(k, k); fn(x, w, h); ctx.save(); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(c, 0, 0, w, h); ctx.restore(); }
  function bokeh(ctx, w, h, seed, n, cols, r0, r1, a) {
    const r = rng(seed);
    for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, rr = (r0 + r() * (r1 - r0)) * w, c = cols[i % cols.length];
      const g = ctx.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(.7, `rgba(${c},${a * .6})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill(); }
  }
  function drape(ctx, w, h, base, hi, lo, folds) { // tirai kain berlipit
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    const fw = w / folds;
    for (let i = 0; i < folds; i++) {
      const x = i * fw, g = ctx.createLinearGradient(x, 0, x + fw, 0);
      g.addColorStop(0, lo); g.addColorStop(.35, hi); g.addColorStop(.55, hi); g.addColorStop(1, lo);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x + fw * .1, h * .4, x - fw * .08, h * .75, x - fw * .04, h);
      ctx.lineTo(x + fw * 1.04, h); ctx.bezierCurveTo(x + fw * 1.08, h * .75, x + fw * .9, h * .4, x + fw, 0); ctx.closePath(); ctx.fill();
    }
  }

  const list = [
    { id: 'est-tirai-beige', name: 'Tirai Beige', cat: 'estetik', draw(ctx, w, h) {
      soft(ctx, w, h, .25, (x, W, H) => drape(x, W, H, '#d9c4a8', 'rgba(250,238,220,.9)', 'rgba(150,120,90,.55)', 9));
      rad(ctx, w, h, w * .3, h * .2, w * .8, [[0, 'rgba(255,240,215,.45)'], [1, 'rgba(255,240,215,0)']]);
      vignette(ctx, w, h, .25); grain(ctx, w, h, 1, .025);
    } },
    { id: 'est-pastel-grain', name: 'Pastel Bertekstur', cat: 'estetik', draw(ctx, w, h) {
      lin(ctx, w, h, 0, 0, w, h, [[0, '#f9d5df'], [.45, '#f3e2d2'], [1, '#d7d8f2']]);
      soft(ctx, w, h, .1, (x, W, H) => { bokeh(x, W, H, 4, 6, ['255,255,255', '255,210,230', '210,220,255'], .2, .4, .5); });
      grain(ctx, w, h, 2, .035);
    } },
    { id: 'est-senja-bokeh', name: 'Bokeh Senja', cat: 'estetik', draw(ctx, w, h) {
      lin(ctx, w, h, 0, 0, 0, h, [[0, '#3b2154'], [.45, '#c4566b'], [.8, '#f2a25c'], [1, '#f7c77d']]);
      soft(ctx, w, h, .2, (x, W, H) => { bokeh(x, W, H, 7, 26, ['255,214,150', '255,170,120', '255,240,200'], .02, .07, .55); });
      bokeh(ctx, w, h, 8, 14, ['255,230,180'], .008, .02, .7);
      vignette(ctx, w, h, .3); grain(ctx, w, h, 3, .02);
    } },
    { id: 'est-cahaya-jendela', name: 'Cahaya Jendela', cat: 'estetik', draw(ctx, w, h) {
      lin(ctx, w, h, 0, 0, w, h, [[0, '#efe6da'], [1, '#d8cab7']]);
      soft(ctx, w, h, .09, (x, W, H) => { // bayangan kisi jendela miring (lembut)
        x.save(); x.translate(W * .2, -H * .1); x.rotate(-.35); x.fillStyle = 'rgba(255,246,225,.75)';
        for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) x.fillRect(i * W * .3, j * H * .24, W * .26, H * .2);
        x.restore();
      });
      soft(ctx, w, h, .04, (x, W, H) => { x.fillStyle = 'rgba(120,95,70,.12)'; x.beginPath(); x.ellipse(W * .9, H * .3, W * .1, H * .22, .3, 0, TAU); x.fill(); }); // bayangan tanaman samar
      vignette(ctx, w, h, .22); grain(ctx, w, h, 5, .02);
    } },
    { id: 'est-awan-pink', name: 'Langit Awan Pink', cat: 'estetik', draw(ctx, w, h) {
      lin(ctx, w, h, 0, 0, 0, h, [[0, '#a9c3f5'], [.5, '#f6c7da'], [1, '#fde3d6']]);
      soft(ctx, w, h, .12, (x, W, H) => { const r = rng(9); for (let i = 0; i < 14; i++) { const cx = r() * W, cy = H * (.2 + r() * .7), s = W * (.12 + r() * .18); x.fillStyle = `rgba(255,${235 + r() * 20},${240 + r() * 15},.75)`; for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(cx + (k - 2) * s * .45, cy + Math.sin(k) * s * .1, s * .5, s * .32, 0, 0, TAU); x.fill(); } } });
      grain(ctx, w, h, 6, .02);
    } },
    { id: 'est-kotak-retro', name: 'Dinding Kotak Retro', cat: 'estetik', draw(ctx, w, h) {
      ctx.fillStyle = '#f4e9d8'; ctx.fillRect(0, 0, w, h);
      const fy = h * .66, sz = w / 9; ctx.save(); // dinding polos + lantai kotak-kotak perspektif
      lin(ctx, w, fy, 0, 0, 0, fy, [[0, '#e9d7c0'], [1, '#f5e8d6']]);
      for (let r = 0; r < 8; r++) for (let c = -6; c < 15; c++) {
        const y0 = fy + Math.pow(r / 8, 1.6) * (h - fy), y1 = fy + Math.pow((r + 1) / 8, 1.6) * (h - fy), sp0 = 1 + r * .35, sp1 = 1 + (r + 1) * .35;
        const xa = w / 2 + (c * sz - w / 2) * sp0, xb = w / 2 + ((c + 1) * sz - w / 2) * sp0, xc = w / 2 + ((c + 1) * sz - w / 2) * sp1, xd = w / 2 + (c * sz - w / 2) * sp1;
        ctx.fillStyle = (r + c) % 2 ? '#cbb7e8' : '#fbf4ea'; ctx.beginPath(); ctx.moveTo(xa, y0); ctx.lineTo(xb, y0); ctx.lineTo(xc, y1); ctx.lineTo(xd, y1); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      rad(ctx, w, h, w / 2, fy, w * .7, [[0, 'rgba(255,255,255,.25)'], [1, 'rgba(255,255,255,0)']]);
      vignette(ctx, w, h, .2); grain(ctx, w, h, 7, .02);
    } },
    { id: 'est-sorot-gelap', name: 'Sorot Gelap Moody', cat: 'estetik', draw(ctx, w, h) {
      ctx.fillStyle = '#17120f'; ctx.fillRect(0, 0, w, h);
      rad(ctx, w, h, w * .5, h * .38, Math.max(w, h) * .55, [[0, 'rgba(176,132,96,.75)'], [.5, 'rgba(90,62,44,.35)'], [1, 'rgba(23,18,15,0)']]);
      soft(ctx, w, h, .15, (x, W, H) => { x.fillStyle = 'rgba(255,220,180,.12)'; x.beginPath(); x.moveTo(W * .35, 0); x.lineTo(W * .65, 0); x.lineTo(W * .9, H); x.lineTo(W * .1, H); x.closePath(); x.fill(); });
      grain(ctx, w, h, 8, .04);
    } },
    { id: 'est-dinding-bunga', name: 'Dinding Bunga', cat: 'estetik', draw(ctx, w, h) {
      ctx.fillStyle = '#f3dfe3'; ctx.fillRect(0, 0, w, h);
      soft(ctx, w, h, .3, (x, W, H) => {
        const r = rng(12), cols = [['#f7b6c8', '#e98aa6'], ['#fde2e8', '#f2b8c6'], ['#fff3f0', '#f0cfd4'], ['#f9cfa8', '#eaa57a']], step = W / 7;
        for (let yy = -step / 2; yy < H + step; yy += step * .62) for (let xx = -step / 2; xx < W + step; xx += step * .7) {
          const cx = xx + (r() - .5) * step * .4, cy = yy + (r() - .5) * step * .3, s = step * (.32 + r() * .14), c = cols[Math.floor(r() * 4)];
          x.fillStyle = '#8fb59a'; x.beginPath(); x.ellipse(cx + s * .7, cy + s * .4, s * .35, s * .14, .6, 0, TAU); x.fill();
          for (let p = 0; p < 6; p++) { const a = p / 6 * TAU + r(); x.fillStyle = c[p % 2]; x.beginPath(); x.ellipse(cx + Math.cos(a) * s * .38, cy + Math.sin(a) * s * .38, s * .42, s * .3, a, 0, TAU); x.fill(); }
          x.fillStyle = c[1]; x.beginPath(); x.arc(cx, cy, s * .22, 0, TAU); x.fill();
        }
      });
      rad(ctx, w, h, w / 2, h * .45, w * .7, [[0, 'rgba(255,255,255,.25)'], [1, 'rgba(255,255,255,0)']]);
      vignette(ctx, w, h, .18);
    } },
    { id: 'est-studio-sage', name: 'Studio Sage', cat: 'estetik', draw(ctx, w, h) {
      lin(ctx, w, h, 0, 0, 0, h, [[0, '#9fae98'], [.62, '#c4cfbd'], [.75, '#b7c3af'], [1, '#97a690']]);
      rad(ctx, w, h, w * .5, h * .42, w * .75, [[0, 'rgba(255,255,245,.35)'], [1, 'rgba(255,255,245,0)']]);
      vignette(ctx, w, h, .28); grain(ctx, w, h, 10, .025);
    } },
    { id: 'est-studio-terakota', name: 'Studio Terakota', cat: 'estetik', draw(ctx, w, h) {
      lin(ctx, w, h, 0, 0, 0, h, [[0, '#b56a4d'], [.62, '#d89a7a'], [.75, '#cc8a6a'], [1, '#a95f43']]);
      rad(ctx, w, h, w * .5, h * .42, w * .75, [[0, 'rgba(255,235,215,.35)'], [1, 'rgba(255,235,215,0)']]);
      vignette(ctx, w, h, .3); grain(ctx, w, h, 11, .025);
    } },
    { id: 'est-golden-hour', name: 'Golden Hour', cat: 'estetik', draw(ctx, w, h) {
      lin(ctx, w, h, 0, 0, w, h, [[0, '#f8d28a'], [.5, '#f2b57a'], [1, '#d98a6a']]);
      rad(ctx, w, h, w * .85, h * .12, Math.max(w, h) * .7, [[0, 'rgba(255,250,220,.95)'], [.25, 'rgba(255,220,150,.45)'], [1, 'rgba(255,200,120,0)']]);
      const fx = w * .85, fy = h * .12; // kilau lensa sepanjang garis diagonal
      [[.25, .05, '255,240,200'], [.45, .03, '255,200,150'], [.62, .06, '255,230,190'], [.8, .025, '255,190,160']].forEach(([t, r, c]) => {
        const x = fx + (w * .3 - fx) * t * 1.6, y = fy + (h * .8 - fy) * t * 1.2;
        rad(ctx, w, h, x, y, r * w * 2, [[0, `rgba(${c},.35)`], [.6, `rgba(${c},.12)`], [1, `rgba(${c},0)`]]);
      });
      grain(ctx, w, h, 12, .02);
    } }
  ];
  list.forEach(b => PB.BACKGROUNDS.push(b));
})();
