/* Template hari spesial: Hari Ibu (22 Desember). Bunga digambar prosedural, tanpa aset gambar. */
(function () {
  if (!window.PB || !PB.TK) return;
  const TK = PB.TK;
  const { rr, text, pill, brand, shadowOn, shadowOff, hx, fk, heartSticker, goldGrad } = TK;
  const TAU = Math.PI * 2;
  const SCRIPT = '"Great Vibes", "Dancing Script", cursive';
  const SERIF = '"Cormorant Garamond", "Playfair Display", serif';
  const year = () => new Date().getFullYear();

  /* ---------- bunga ---------- */
  function leaf(ctx, x, y, len, ang, c1, c2) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    const g = ctx.createLinearGradient(0, 0, len, 0); g.addColorStop(0, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * .3, -len * .32, len * .75, -len * .26, len, 0);
    ctx.bezierCurveTo(len * .75, len * .26, len * .3, len * .32, 0, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = Math.max(1, len * .025);
    ctx.beginPath(); ctx.moveTo(len * .05, 0); ctx.quadraticCurveTo(len * .5, -len * .04, len * .92, 0); ctx.stroke();
    ctx.restore();
  }
  function rose(ctx, x, y, r, pal, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    const layers = [[6, 1, .0], [5, .78, .5], [4, .56, .2]];
    layers.forEach(([n, k, off], li) => {
      for (let i = 0; i < n; i++) {
        const a = off + i / n * TAU, pr = r * k;
        ctx.save(); ctx.rotate(a);
        const g = ctx.createRadialGradient(0, -pr * .35, pr * .05, 0, -pr * .35, pr * .75);
        g.addColorStop(0, li === 0 ? pal.light : pal.mid); g.addColorStop(.75, li === 0 ? pal.mid : pal.base); g.addColorStop(1, pal.dark);
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -pr * .42, pr * .5, pr * .52, 0, 0, TAU); ctx.fill();
        ctx.restore();
      }
    });
    // pusat spiral
    ctx.strokeStyle = pal.dark; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.lineWidth = r * .05; ctx.globalAlpha = .55;
      ctx.beginPath(); ctx.arc(0, 0, r * (.12 + i * .1), i * 1.7, i * 1.7 + 3.6); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const c = ctx.createRadialGradient(0, 0, 0, 0, 0, r * .22); c.addColorStop(0, pal.dark); c.addColorStop(1, pal.base);
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, r * .16, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function carnation(ctx, x, y, r, pal, seed) {
    const rnd = PB.rng(seed);
    ctx.save(); ctx.translate(x, y);
    for (let l = 0; l < 4; l++) {
      const R = r * (1 - l * .2), teeth = 22 - l * 3, ph = rnd() * TAU;
      ctx.beginPath();
      for (let i = 0; i <= teeth * 4; i++) {
        const a = i / (teeth * 4) * TAU, k = 1 + .09 * Math.sin(a * teeth + ph) + .04 * Math.sin(a * teeth * 2.3);
        const px = Math.cos(a) * R * k, py = Math.sin(a) * R * k * .92;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = [pal.light, pal.mid, pal.base, pal.dark][l]; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = Math.max(1, r * .02); ctx.stroke();
    }
    ctx.restore();
  }
  function bud(ctx, x, y, r, pal, ang) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = pal.base; ctx.beginPath(); ctx.ellipse(0, -r * .2, r * .45, r * .7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.dark; ctx.beginPath(); ctx.ellipse(r * .08, -r * .35, r * .22, r * .5, .2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7f9c74'; ctx.beginPath(); ctx.moveTo(-r * .45, r * .1); ctx.quadraticCurveTo(0, r * .7, r * .45, r * .1); ctx.quadraticCurveTo(0, r * .35, -r * .45, r * .1); ctx.fill();
    ctx.restore();
  }
  function breath(ctx, x, y, s, rnd, col) { // bunga baby's breath
    ctx.fillStyle = col;
    for (let i = 0; i < 9; i++) { const a = rnd() * TAU, d = rnd() * s; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, s * (.07 + rnd() * .06), 0, TAU); ctx.fill(); }
  }

  const BLUSH = { light: '#ffe9ec', mid: '#ffc2cc', base: '#f28fa3', dark: '#c4506d' };
  const PEACH = { light: '#fff0e4', mid: '#ffd2b5', base: '#f5a77f', dark: '#d0704d' };
  const ROSE = { light: '#ffd6e0', mid: '#ef8aa5', base: '#d65a7e', dark: '#9e2f55' };
  const CREAM = { light: '#fffaf0', mid: '#f7ecd6', base: '#ead6b4', dark: '#c9a874' };

  /* Rangkaian bunga di sudut: arah (dx,dy) menunjuk ke luar kanvas */
  function bouquet(ctx, cx, cy, s, seed, dir, palettes, leafC) {
    const rnd = PB.rng(seed);
    const base = Math.atan2(dir[1], dir[0]);
    ctx.save();
    shadowOn(ctx, 'rgba(120,40,60,.22)', s * .12, s * .04);
    for (let i = 0; i < 9; i++) { // daun mengipas
      const a = base + Math.PI + (i / 8 - .5) * 2.6 + (rnd() - .5) * .2;
      leaf(ctx, cx + Math.cos(a) * s * .25, cy + Math.sin(a) * s * .25, s * (.55 + rnd() * .35), a, leafC[0], leafC[1]);
    }
    for (let i = 0; i < 5; i++) {
      const a = base + Math.PI + (rnd() - .5) * 2.2, d = s * (.25 + rnd() * .45);
      breath(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, s * .14, rnd, 'rgba(255,255,255,.95)');
    }
    const spots = [[0, 0, .42, 'r'], [.42, -.28, .3, 'c'], [-.3, .38, .3, 'c'], [.62, .2, .22, 'r'], [-.12, -.5, .2, 'r'], [.2, .55, .18, 'b'], [-.6, .05, .18, 'b']];
    spots.forEach(([ox, oy, k, type], i) => {
      // putar posisi mengikuti arah sudut
      const x = cx + (ox * -dir[0] - oy * dir[1] * .3) * s, y = cy + (oy * -dir[1] + ox * dir[0] * .2) * s;
      const pal = palettes[i % palettes.length];
      if (type === 'r') rose(ctx, x, y, s * k, pal, rnd() * TAU);
      else if (type === 'c') carnation(ctx, x, y, s * k, pal, seed + i);
      else bud(ctx, x, y, s * k, pal, base + Math.PI + (rnd() - .5));
    });
    shadowOff(ctx);
    ctx.restore();
  }

  function petals(ctx, seed, n, cols, alpha) {
    const rnd = PB.rng(seed), W = TK.W, H = TK.H, m = Math.min(W, H);
    for (let i = 0; i < n; i++) {
      const x = rnd() * W, y = rnd() * H, s = m * (.008 + rnd() * .014), a = rnd() * TAU;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.globalAlpha = alpha * (.5 + rnd() * .5);
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath(); ctx.moveTo(0, s); ctx.bezierCurveTo(s * 1.1, s * .2, s * .6, -s, 0, -s * .7); ctx.bezierCurveTo(-s * .6, -s, -s * 1.1, s * .2, 0, s); ctx.fill();
      ctx.restore();
    }
  }
  function watercolor(ctx, seed, cols) {
    const rnd = PB.rng(seed), W = TK.W, H = TK.H;
    for (let i = 0; i < 9; i++) {
      const x = rnd() * W, y = rnd() * H, r = Math.max(W, H) * (.18 + rnd() * .25), c = cols[i % cols.length];
      const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c + '55'); g.addColorStop(.6, c + '22'); g.addColorStop(1, c + '00');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
  }
  function isNarrow(r) { return r.w < 800; }
  function deepGold(ctx, x0, x1) {
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, '#8a5a14'); g.addColorStop(.3, '#c4923a'); g.addColorStop(.5, '#7d5212'); g.addColorStop(.75, '#c08a33'); g.addColorStop(1, '#8a5a14');
    return g;
  }

  const THEMES = [
    /* ===== Hari Ibu — Bunga Blush ===== */
    { id: 'hari-ibu', name: 'Hari Ibu · Bunga', cat: 'spesial', season: [1210, 1224], radius: 26, shapeBorder: '#fff',
      bg(ctx) {
        const W = TK.W, H = TK.H;
        const g = ctx.createLinearGradient(0, 0, W * .3, H); g.addColorStop(0, '#fff4f1'); g.addColorStop(.55, '#ffe4e6'); g.addColorStop(1, '#ffd3da');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        watercolor(ctx, 901, ['#ffb3c1', '#ffd6b8', '#f7a1b5', '#ffe0ea']);
        petals(ctx, 902, 46, ['#f7a1b5', '#ffc2cc', '#ffd2b5'], .55);
      },
      panel(ctx, p) { // rangkaian bunga per panel → tiap strip potongan tetap lengkap
        const x0 = p.header.x, pw = p.header.w, H = TK.H, m = Math.min(pw, H), n = pw < 800;
        bouquet(ctx, x0 + pw * .02, H * .012, m * (n ? .19 : .26), 911, [-1, -1], [ROSE, BLUSH, PEACH], ['#7f9c74', '#b5cba5']);
        bouquet(ctx, x0 + pw * .98, H * .018, m * (n ? .15 : .2), 912, [1, -1], [BLUSH, PEACH, ROSE], ['#87a37c', '#c2d6b2']);
        bouquet(ctx, x0 + pw * .99, H * .988, m * (n ? .2 : .25), 913, [1, 1], [PEACH, ROSE, BLUSH], ['#7f9c74', '#b5cba5']);
        bouquet(ctx, x0 + pw * .01, H * .992, m * (n ? .14 : .17), 914, [-1, 1], [BLUSH, ROSE, PEACH], ['#87a37c', '#c2d6b2']);
      },
      under(ctx, s) {
        const p = Math.max(10, Math.min(s.w, s.h) * .03);
        shadowOn(ctx, 'rgba(160,60,90,.25)', p * 2.4, p * .7);
        ctx.fillStyle = '#fff'; rr(ctx, s.x - p, s.y - p, s.w + p * 2, s.h + p * 2, 34); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = '#f2b8c6'; ctx.lineWidth = Math.max(2, p * .18); rr(ctx, s.x - p * .5, s.y - p * .5, s.w + p, s.h + p, 30); ctx.stroke();
      },
      stickers(ctx, s, i) {
        const b = Math.min(s.w, s.h);
        if (i % 2 === 0) heartSticker(ctx, s.x + s.w - b * .06, s.y + b * .07, b * .075, '#ef6f8e', '#fff', .25);
        else { rose(ctx, s.x + b * .05, s.y + s.h - b * .05, b * .07, ROSE, .6); leaf(ctx, s.x + b * .09, s.y + s.h - b * .03, b * .1, -.4, '#7f9c74', '#b5cba5'); }
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2, n = isNarrow(r);
        brand(ctx, T, cx, hx(r, n ? .17 : .15), r.w * .34, r.h * .17, { color: '#c4506d', logoScale: 1.45 });
        text(ctx, 'Selamat Hari Ibu', cx, hx(r, n ? .64 : .62), { size: r.h * (n ? .52 : .56), fam: SCRIPT, weight: 400, color: '#b8325a', maxW: r.w * (n ? .62 : .86), shadow: 'rgba(255,255,255,.9)' });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), n = isNarrow(r);
        text(ctx, 'Terima kasih, Ibu — cintamu tak pernah habis', cx, hx(r, .2), { size: (n ? 30 : 40) * k, fam: SERIF, weight: '600 italic', color: '#8e2c4c', maxW: r.w * .84 });
        text(ctx, '22 Desember ' + year(), cx, hx(r, .44), { size: 24 * k, fam: SERIF, weight: 600, color: '#c4506d', ls: .22, maxW: r.w * .8 });
        heartSticker(ctx, cx, hx(r, .6), 16 * k, '#ef6f8e');
        pill(ctx, '#HariIbu  ' + (T.hashtag || ''), cx, hx(r, .8), { size: 22 * k, bg: '#fff', color: '#c4506d', border: '#f2b8c6', fam: 'Poppins, sans-serif', maxW: r.w * .8 });
      } },

    /* ===== Hari Ibu — Elegan Emas ===== */
    { id: 'hari-ibu-elegan', name: 'Hari Ibu · Elegan', cat: 'spesial', season: [1210, 1224], radius: 4, shapeBorder: '#fffaf0',
      bg(ctx) {
        const W = TK.W, H = TK.H, m = Math.min(W, H);
        const g = ctx.createRadialGradient(W / 2, H * .4, 0, W / 2, H * .4, Math.max(W, H) * .8);
        g.addColorStop(0, '#fffdf8'); g.addColorStop(1, '#f6ead8'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        watercolor(ctx, 921, ['#f3d9c4', '#f6dfe3', '#efe2c8']);
        // bingkai garis emas ganda
        const gold = goldGrad(ctx, 0, 0, W, H);
        ctx.strokeStyle = gold; ctx.lineWidth = m * .006; ctx.strokeRect(m * .03, m * .03, W - m * .06, H - m * .06);
        ctx.lineWidth = m * .002; ctx.strokeRect(m * .045, m * .045, W - m * .09, H - m * .09);
        petals(ctx, 933, 22, ['#ead6b4', '#f6cfd6'], .5);
      },
      panel(ctx, p) {
        const x0 = p.header.x, pw = p.header.w, H = TK.H, m = Math.min(pw, H), n = pw < 800;
        bouquet(ctx, x0 + pw * .04, H * .025, m * (n ? .16 : .2), 931, [-1, -1], [CREAM, BLUSH, PEACH], ['#a8b59a', '#d6dcc9']);
        bouquet(ctx, x0 + pw * .96, H * .978, m * (n ? .16 : .2), 932, [1, 1], [BLUSH, CREAM, PEACH], ['#a8b59a', '#d6dcc9']);
      },
      under(ctx, s) {
        const p = Math.max(8, Math.min(s.w, s.h) * .025);
        shadowOn(ctx, 'rgba(120,90,40,.22)', p * 2.2, p * .6);
        ctx.fillStyle = '#fffaf0'; ctx.fillRect(s.x - p, s.y - p, s.w + p * 2, s.h + p * 2); shadowOff(ctx);
        ctx.strokeStyle = goldGrad(ctx, s.x, s.y, s.x + s.w, s.y + s.h); ctx.lineWidth = Math.max(2, p * .22);
        ctx.strokeRect(s.x - p * .5, s.y - p * .5, s.w + p, s.h + p);
      },
      stickers(ctx, s, i) {
        const b = Math.min(s.w, s.h);
        if (i % 2 === 1) rose(ctx, s.x + s.w - b * .04, s.y + b * .04, b * .065, BLUSH, 1);
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2, n = isNarrow(r);
        brand(ctx, T, cx, hx(r, .15), r.w * .32, r.h * .16, { color: '#b98b3e', logoScale: 1.45 });
        text(ctx, 'Selamat Hari Ibu', cx, hx(r, n ? .64 : .63), { size: r.h * (n ? .5 : .55), fam: SCRIPT, weight: 400, color: deepGold(ctx, r.x + r.w * .2, r.x + r.w * .8), maxW: r.w * (n ? .66 : .84), shadow: 'rgba(120,80,20,.22)' });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r), n = isNarrow(r);
        text(ctx, '“Surga di telapak kakimu, cinta di setiap langkahmu.”', cx, hx(r, .22), { size: (n ? 27 : 36) * k, fam: SERIF, weight: '500 italic', color: '#6b4e2e', maxW: r.w * .84 });
        const lw = r.w * .16; ctx.strokeStyle = '#c9a15a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx - lw, hx(r, .44)); ctx.lineTo(cx - 16 * k, hx(r, .44)); ctx.moveTo(cx + 16 * k, hx(r, .44)); ctx.lineTo(cx + lw, hx(r, .44)); ctx.stroke();
        heartSticker(ctx, cx, hx(r, .44), 11 * k, '#d9a0aa');
        text(ctx, 'HARI IBU · 22 DESEMBER ' + year(), cx, hx(r, .62), { size: 21 * k, fam: SERIF, weight: 600, color: '#9b7a45', ls: .25, maxW: r.w * .84 });
        if (T.hashtag) text(ctx, T.hashtag, cx, hx(r, .82), { size: 19 * k, color: '#a8916c', weight: 600, ls: .1, maxW: r.w * .8 });
      } }
  ];
  PB.THEMES.push(...THEMES);
  // Musim tema hari spesial lain (tampil paling depan otomatis)
  const SEASONS = { xmas: [1225, 1226], 'ny-gold': [1227, 105], 'ny-fireworks': [1227, 105], 'ny-countdown': [1227, 105], 'ny-party': [1227, 105], imlek: [125, 215] };
  PB.THEMES.forEach(t => { if (!t.season && SEASONS[t.id]) t.season = SEASONS[t.id]; });
})();
