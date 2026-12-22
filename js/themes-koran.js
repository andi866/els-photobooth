/* Frame "Koran & Majalah" + "Estetik" (desain orisinal, Canvas 2D murni, tanpa gambar luar) */
(function () {
  const PB = window.PB;
  if (!PB || !PB.TK || !PB.THEMES) return;
  const TK = PB.TK;
  const { rr, setFont, text, brand, shadowOn, shadowOff, sparkle, chromeSparkle, tape, star } = TK;
  const TAU = Math.PI * 2;
  const POP = 'Poppins, sans-serif', PLAY = '"Playfair Display", serif', BEBAS = '"Bebas Neue", sans-serif', GROT = '"Space Grotesk", sans-serif',
    CAV = 'Caveat, cursive', CORM = '"Cormorant Garamond", serif', FRED = 'Fredoka, sans-serif', PACI = 'Pacifico, cursive', MONO = 'Consolas, "Courier New", monospace';
  const hx = (r, k) => r.y + r.h * k;
  const ks = r => Math.max(.55, Math.min(1.15, r.w / 1000)); // skala teks: strip 600 px vs penuh 1200 px
  const up = s => String(s || '').toUpperCase();
  const brandTxt = T => T.brand || 'ELS.ID';
  const W = () => TK.W, H = () => TK.H;

  /* ---------- helper ---------- */
  function paper(ctx, base, seed, dark, fibers) {
    ctx.fillStyle = base; ctx.fillRect(0, 0, W(), H());
    const r = PB.rng(seed), n = Math.round(W() * H() / 900);
    for (let i = 0; i < n; i++) { ctx.fillStyle = `rgba(${dark},${(r() * .06).toFixed(3)})`; ctx.fillRect(r() * W(), r() * H(), 1 + r() * 2.5, 1 + r() * 2.5); }
    if (fibers) { ctx.strokeStyle = `rgba(${dark},.05)`; ctx.lineWidth = 1; for (let i = 0; i < 90; i++) { const x = r() * W(), y = r() * H(); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 20 * r(), y + 10 * r(), x + 40 * r() - 20, y + 30 * r()); ctx.stroke(); } }
    const g = ctx.createRadialGradient(W() / 2, H() / 2, Math.min(W(), H()) * .3, W() / 2, H() / 2, Math.hypot(W(), H()) * .62);
    g.addColorStop(0, `rgba(${dark},0)`); g.addColorStop(1, `rgba(${dark},.16)`); ctx.fillStyle = g; ctx.fillRect(0, 0, W(), H());
  }
  /* kolom "teks" koran: garis abu-abu dengan panjang acak */
  function columns(ctx, x, y, w, h, cols, color, seed, lh) {
    const r = PB.rng(seed), gap = Math.max(8, w * .04), cw = (w - gap * (cols - 1)) / cols; lh = lh || Math.max(7, Math.min(13, w / 60));
    ctx.fillStyle = color;
    for (let c = 0; c < cols; c++) {
      const cx = x + c * (cw + gap);
      for (let yy = y; yy + lh * .5 < y + h; yy += lh) {
        const end = r() < .1 ? .35 + r() * .5 : 1; if (r() < .05) continue;
        ctx.fillRect(cx, yy, cw * end, Math.max(1.5, lh * .38));
      }
      if (c < cols - 1) { ctx.fillRect(cx + cw + gap / 2 - .5, y, 1, h); }
    }
  }
  function rule(ctx, x, y, w, t, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, t); }
  function halftone(ctx, x, y, w, h, color, step, fromRight) {
    ctx.fillStyle = color;
    for (let yy = y + step / 2; yy < y + h; yy += step) for (let xx = x + step / 2; xx < x + w; xx += step) {
      const t = fromRight ? (xx - x) / w : 1 - (xx - x) / w, rad = step * .45 * t; if (rad < .4) continue;
      ctx.beginPath(); ctx.arc(xx, yy, rad, 0, TAU); ctx.fill();
    }
  }
  function frameRect(ctx, s, pad, color, lw) { ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.strokeRect(s.x - pad, s.y - pad, s.w + pad * 2, s.h + pad * 2); }
  function torn(ctx, x, y, w, h, seed, fill, amp) {
    const r = PB.rng(seed), st = 14; amp = amp || 6;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let xx = x; xx <= x + w; xx += st) ctx.lineTo(xx, y + (r() - .5) * amp);
    for (let yy = y; yy <= y + h; yy += st) ctx.lineTo(x + w + (r() - .5) * amp, yy);
    for (let xx = x + w; xx >= x; xx -= st) ctx.lineTo(xx, y + h + (r() - .5) * amp);
    for (let yy = y + h; yy >= y; yy -= st) ctx.lineTo(x + (r() - .5) * amp, yy);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }
  function barcode(ctx, x, y, w, h, seed) {
    const r = PB.rng(seed); ctx.fillStyle = '#fff'; ctx.fillRect(x - 6, y - 6, w + 12, h + 22); ctx.fillStyle = '#111';
    for (let xx = x; xx < x + w;) { const bw = 1 + Math.floor(r() * 3); if (r() > .35) ctx.fillRect(xx, y, bw, h); xx += bw + 1; }
    text(ctx, '9 771234 567003', x + w / 2, y + h + 9, { size: 9, color: '#111', fam: MONO, weight: 600 });
  }
  function grain(ctx, a, seed) {
    const r = PB.rng(seed), n = Math.round(W() * H() / 260);
    for (let i = 0; i < n; i++) { ctx.fillStyle = r() > .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; ctx.fillRect(r() * W(), r() * H(), 1.6, 1.6); }
  }
  function leaf(ctx, x, y, len, ang, color, lw) { // ranting garis + daun
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * .3, -len * .08, len, 0); ctx.stroke();
    for (let i = 1; i <= 5; i++) {
      const t = i / 6, px = len * t, py = -len * .08 * Math.sin(t * Math.PI), sz = len * .16 * (1 - t * .5), sgn = i % 2 ? 1 : -1;
      ctx.save(); ctx.translate(px, py); ctx.rotate(sgn * .7);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(sz * .5, -sz * .35, sz, 0); ctx.quadraticCurveTo(sz * .5, sz * .35, 0, 0); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  function flower(ctx, x, y, rad, color, lw) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw;
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * rad * .55, y + Math.sin(a) * rad * .55, rad * .45, rad * .28, a, 0, TAU); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(x, y, rad * .18, 0, TAU); ctx.stroke(); ctx.restore();
  }

  const KORAN = [
    /* 1. Koran klasik sepia */
    { id: 'koran-klasik', name: 'Koran Klasik', cat: 'koran', radius: 0,
      bg(ctx) { paper(ctx, '#efe4cc', 11, '70,50,20', true); },
      under(ctx, s) { ctx.fillStyle = '#2a2116'; ctx.fillRect(s.x - 4, s.y - 4, s.w + 8, s.h + 8); },
      over(ctx, s, i) { ctx.fillStyle = 'rgba(70,50,20,.12)'; ctx.fillRect(s.x, s.y, s.w, s.h); },
      header(ctx, r, T) {
        const k = ks(r), cx = r.x + r.w / 2, m = r.w * .05;
        rule(ctx, r.x + m, r.y + r.h * .06, r.w - m * 2, 3 * k, '#2a2116');
        text(ctx, 'KABAR ' + up(brandTxt(T)), cx, hx(r, .44), { size: r.h * .46, fam: PLAY, weight: 800, color: '#1d160d', maxW: r.w * .9, ls: .02 });
        rule(ctx, r.x + m, hx(r, .78), r.w - m * 2, 3 * k, '#2a2116'); rule(ctx, r.x + m, hx(r, .78) + 6 * k, r.w - m * 2, 1, '#2a2116');
        text(ctx, ['EDISI SPESIAL', T.date, 'HARGA Rp 0,-'].join('   •   ').toUpperCase(), cx, hx(r, .9), { size: Math.max(9, 15 * k), fam: GROT, weight: 700, color: '#3b2f1e', maxW: r.w * .9, ls: .12 });
      },
      footer(ctx, r, T) {
        const k = ks(r), cx = r.x + r.w / 2, m = r.w * .06;
        text(ctx, up(T.title || 'Momen Terbaik Hari Ini'), cx, hx(r, .2), { size: 46 * k, fam: PLAY, weight: 800, color: '#1d160d', maxW: r.w - m * 2 });
        text(ctx, T.footer, cx, hx(r, .4), { size: 22 * k, fam: CORM, weight: '600 italic', color: '#3b2f1e', maxW: r.w - m * 2 });
        columns(ctx, r.x + m, hx(r, .52), r.w - m * 2, r.h * .32, r.w > 700 ? 4 : 2, 'rgba(42,33,22,.45)', 7);
        text(ctx, T.hashtag, cx, hx(r, .93), { size: 18 * k, fam: GROT, weight: 700, color: '#3b2f1e', maxW: r.w * .9, ls: .1 });
      } },

    /* 2. Tabloid merah heboh */
    { id: 'koran-tabloid', name: 'Tabloid Heboh', cat: 'koran', radius: 0,
      bg(ctx) { ctx.fillStyle = '#fbfaf6'; ctx.fillRect(0, 0, W(), H()); grain(ctx, .025, 3); },
      under(ctx, s) { ctx.fillStyle = '#111'; ctx.fillRect(s.x - 5, s.y - 5, s.w + 10, s.h + 10); },
      over(ctx, s, i) {
        const k = Math.max(.6, s.w / 900), t = ['WOW!', 'VIRAL', 'EKSKLUSIF', 'TERKINI'][i % 4];
        ctx.save(); ctx.translate(s.x + s.w - 70 * k, s.y + 34 * k); ctx.rotate(-.12);
        ctx.fillStyle = '#ffe600'; ctx.beginPath(); for (let a = 0; a < 24; a++) { const rad = (a % 2 ? 36 : 52) * k, an = a / 24 * TAU; ctx.lineTo(Math.cos(an) * rad * 1.3, Math.sin(an) * rad); } ctx.closePath(); ctx.fill();
        text(ctx, t, 0, 2 * k, { size: 22 * k, fam: BEBAS, weight: 400, color: '#d7141a', maxW: 80 * k }); ctx.restore();
      },
      header(ctx, r, T) {
        const k = ks(r); ctx.fillStyle = '#d7141a'; ctx.fillRect(r.x + r.w * .04, r.y + r.h * .08, r.w * .92, r.h * .7);
        text(ctx, up(brandTxt(T)) + ' POST', r.x + r.w / 2, hx(r, .45), { size: r.h * .56, fam: BEBAS, weight: 400, color: '#fff', maxW: r.w * .86, ls: .04 });
        text(ctx, ('Terbit ' + T.date).toUpperCase(), r.x + r.w / 2, hx(r, .9), { size: Math.max(9, 14 * k), fam: GROT, weight: 700, color: '#111', ls: .14, maxW: r.w * .9 });
      },
      footer(ctx, r, T) {
        const k = ks(r), m = r.w * .04; ctx.fillStyle = '#111'; ctx.fillRect(r.x + m, r.y + r.h * .06, r.w - m * 2, r.h * .5);
        text(ctx, up(T.title || 'Heboh! Foto Paling Kece'), r.x + r.w / 2, hx(r, .31), { size: 62 * k, fam: BEBAS, weight: 400, color: '#ffe600', maxW: r.w * .86, ls: .02 });
        text(ctx, T.footer, r.x + r.w / 2, hx(r, .68), { size: 24 * k, fam: POP, weight: 700, color: '#111', maxW: r.w * .9 });
        text(ctx, T.hashtag, r.x + r.w / 2, hx(r, .86), { size: 20 * k, fam: POP, weight: 800, color: '#d7141a', maxW: r.w * .9 });
      } },

    /* 3. Sampul majalah fashion */
    { id: 'koran-majalah', name: 'Sampul Majalah', cat: 'koran', radius: 0,
      bg(ctx) { const g = ctx.createLinearGradient(0, 0, W(), H()); g.addColorStop(0, '#f6e3dc'); g.addColorStop(1, '#e9cfc6'); ctx.fillStyle = g; ctx.fillRect(0, 0, W(), H()); grain(ctx, .02, 9); },
      under(ctx, s) { shadowOn(ctx, 'rgba(90,40,30,.25)', 24, 8); ctx.fillStyle = '#fff'; ctx.fillRect(s.x - 8, s.y - 8, s.w + 16, s.h + 16); shadowOff(ctx); },
      over(ctx, s, i) {
        const k = Math.max(.6, s.w / 900), lines = ['Rahasia Pose Kece', 'Gaya Hits Minggu Ini', 'Senyum Paling Manis', 'Tren Foto 2026'];
        text(ctx, lines[i % 4].toUpperCase(), s.x + 16 * k, s.y + s.h - 22 * k, { size: 22 * k, fam: GROT, weight: 700, color: '#fff', align: 'left', shadow: 'rgba(0,0,0,.6)', maxW: s.w * .8, ls: .06 });
      },
      header(ctx, r, T) {
        text(ctx, up(brandTxt(T)), r.x + r.w / 2, hx(r, .5), { size: r.h * .78, fam: PLAY, weight: 800, color: '#7a1f2b', maxW: r.w * .92, ls: .08 });
      },
      footer(ctx, r, T) {
        const k = ks(r), m = r.w * .06;
        text(ctx, 'EKSKLUSIF', r.x + m, hx(r, .16), { size: 20 * k, fam: GROT, weight: 700, color: '#7a1f2b', align: 'left', ls: .3 });
        text(ctx, T.title || 'Bintang Hari Ini', r.x + m, hx(r, .4), { size: 54 * k, fam: PLAY, weight: '600 italic', color: '#2b1418', align: 'left', maxW: r.w * .62 });
        text(ctx, T.footer, r.x + m, hx(r, .62), { size: 20 * k, fam: POP, weight: 600, color: '#5a3b3f', align: 'left', maxW: r.w * .62 });
        text(ctx, [T.date, T.hashtag].filter(Boolean).join(' · ').toUpperCase(), r.x + m, hx(r, .82), { size: 15 * k, fam: GROT, weight: 700, color: '#7a1f2b', align: 'left', maxW: r.w * .62, ls: .12 });
        const bw = Math.min(150, r.w * .22) * Math.max(.7, k); barcode(ctx, r.x + r.w - m - bw, hx(r, .3), bw, r.h * .3, 5);
      } },

    /* 4. Breaking news */
    { id: 'koran-breaking', name: 'Breaking News', cat: 'koran', radius: 0,
      bg(ctx) { const g = ctx.createLinearGradient(0, 0, 0, H()); g.addColorStop(0, '#0c1a3a'); g.addColorStop(1, '#050b1c'); ctx.fillStyle = g; ctx.fillRect(0, 0, W(), H());
        ctx.strokeStyle = 'rgba(80,140,255,.08)'; ctx.lineWidth = 1; for (let x = 0; x < W(); x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H()); ctx.stroke(); } for (let y = 0; y < H(); y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W(), y); ctx.stroke(); } },
      under(ctx, s) { ctx.fillStyle = '#e11d2a'; ctx.fillRect(s.x - 4, s.y - 4, s.w + 8, s.h + 8); },
      over(ctx, s, i) {
        const k = Math.max(.6, s.w / 900);
        ctx.fillStyle = '#e11d2a'; rr(ctx, s.x + 14 * k, s.y + 14 * k, 78 * k, 30 * k, 5 * k); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x + 28 * k, s.y + 29 * k, 6 * k, 0, TAU); ctx.fill();
        text(ctx, 'LIVE', s.x + 62 * k, s.y + 30 * k, { size: 18 * k, fam: GROT, weight: 700, color: '#fff' });
        text(ctx, '0' + (i + 1) + ':0' + (i * 2) + ' WIB', s.x + s.w - 14 * k, s.y + 30 * k, { size: 16 * k, fam: MONO, weight: 700, color: '#fff', align: 'right', shadow: 'rgba(0,0,0,.6)' });
      },
      header(ctx, r, T) {
        const k = ks(r);
        ctx.fillStyle = '#e11d2a'; ctx.fillRect(r.x + r.w * .04, r.y + r.h * .14, r.w * .58, r.h * .5);
        text(ctx, 'BREAKING NEWS', r.x + r.w * .33, hx(r, .4), { size: r.h * .34, fam: BEBAS, weight: 400, color: '#fff', maxW: r.w * .54, ls: .04 });
        ctx.fillStyle = '#fff'; ctx.fillRect(r.x + r.w * .62, r.y + r.h * .14, r.w * .34, r.h * .5);
        text(ctx, up(brandTxt(T)), r.x + r.w * .79, hx(r, .4), { size: r.h * .26, fam: BEBAS, weight: 400, color: '#0c1a3a', maxW: r.w * .3 });
        text(ctx, T.date, r.x + r.w / 2, hx(r, .84), { size: Math.max(10, 16 * k), fam: GROT, weight: 700, color: '#9fb6e8', maxW: r.w * .9, ls: .1 });
      },
      footer(ctx, r, T) {
        const k = ks(r), m = r.w * .04;
        ctx.fillStyle = '#fff'; ctx.fillRect(r.x + m, r.y + r.h * .08, r.w - m * 2, r.h * .42);
        text(ctx, up(T.title || 'Warga heboh lihat foto ini'), r.x + r.w / 2, hx(r, .29), { size: 44 * k, fam: BEBAS, weight: 400, color: '#0c1a3a', maxW: r.w * .86 });
        ctx.fillStyle = '#ffd400'; ctx.fillRect(r.x + m, r.y + r.h * .56, r.w - m * 2, r.h * .22);
        text(ctx, [T.footer, T.hashtag].filter(Boolean).join('  •  ').toUpperCase(), r.x + r.w / 2, hx(r, .67), { size: 18 * k, fam: GROT, weight: 700, color: '#111', maxW: r.w * .86 });
      } },

    /* 5. Editorial hitam putih */
    { id: 'koran-editorial', name: 'Editorial Hitam Putih', cat: 'koran', radius: 0,
      bg(ctx) { ctx.fillStyle = '#fafaf7'; ctx.fillRect(0, 0, W(), H()); halftone(ctx, 0, 0, W() * .5, H() * .12, 'rgba(0,0,0,.08)', 14); halftone(ctx, W() * .5, H() * .88, W() * .5, H() * .12, 'rgba(0,0,0,.08)', 14, true); },
      under(ctx, s) { ctx.fillStyle = '#000'; ctx.fillRect(s.x - 3, s.y - 3, s.w + 6, s.h + 6); },
      over(ctx, s, i) { const k = Math.max(.6, s.w / 900); text(ctx, 'NO. 0' + (i + 1), s.x + 12 * k, s.y + s.h + 14 * k, { size: 13 * k, fam: GROT, weight: 700, color: '#000', align: 'left', ls: .2 }); },
      header(ctx, r, T) {
        const k = ks(r), m = r.w * .05;
        rule(ctx, r.x + m, r.y + r.h * .12, r.w - m * 2, 8 * k, '#000');
        text(ctx, up(T.title || 'The Daily Moment'), r.x + r.w / 2, hx(r, .52), { size: r.h * .4, fam: GROT, weight: 700, color: '#000', maxW: r.w * .9, ls: -.01 });
        rule(ctx, r.x + m, hx(r, .82), r.w - m * 2, 2, '#000');
      },
      footer(ctx, r, T) {
        const k = ks(r), m = r.w * .05;
        text(ctx, up(brandTxt(T)), r.x + m, hx(r, .2), { size: 40 * k, fam: BEBAS, weight: 400, color: '#000', align: 'left', maxW: r.w * .45 });
        text(ctx, T.date, r.x + r.w - m, hx(r, .2), { size: 16 * k, fam: GROT, weight: 700, color: '#000', align: 'right', maxW: r.w * .45 });
        rule(ctx, r.x + m, hx(r, .34), r.w - m * 2, 2, '#000');
        columns(ctx, r.x + m, hx(r, .42), r.w - m * 2, r.h * .34, r.w > 700 ? 5 : 3, 'rgba(0,0,0,.35)', 21);
        text(ctx, [T.footer, T.hashtag].filter(Boolean).join('   /   '), r.x + r.w / 2, hx(r, .9), { size: 18 * k, fam: GROT, weight: 700, color: '#000', maxW: r.w * .9 });
      } },

    /* 6. Koran Minggu — kertas berita penuh teks, foto berbingkai sobekan */
    { id: 'koran-minggu', name: 'Koran Minggu', cat: 'koran', radius: 0,
      bg(ctx) { paper(ctx, '#e7e5df', 5, '30,30,30', false); },
      panel(ctx, p) { columns(ctx, p.x + 14, 10, p.w - 28, (p.h || H()) - 20, Math.max(2, Math.round(p.w / 220)), 'rgba(30,30,30,.13)', p.x + 3, 10); },
      under(ctx, s) { shadowOn(ctx, 'rgba(0,0,0,.25)', 14, 4); torn(ctx, s.x - 14, s.y - 14, s.w + 28, s.h + 28, Math.round(s.x + s.y), '#fbfbf8', 7); shadowOff(ctx); },
      header(ctx, r, T) {
        const k = ks(r); ctx.fillStyle = '#e7e5df'; ctx.fillRect(r.x + r.w * .06, r.y + r.h * .08, r.w * .88, r.h * .84);
        text(ctx, 'Minggu Ceria', r.x + r.w / 2, hx(r, .44), { size: r.h * .48, fam: CORM, weight: '600 italic', color: '#151515', maxW: r.w * .84 });
        text(ctx, (up(brandTxt(T)) + ' • ' + T.date).toUpperCase(), r.x + r.w / 2, hx(r, .82), { size: Math.max(9, 14 * k), fam: GROT, weight: 700, color: '#333', maxW: r.w * .84, ls: .12 });
      },
      footer(ctx, r, T) {
        const k = ks(r); ctx.fillStyle = '#e7e5df'; ctx.fillRect(r.x + r.w * .05, r.y + r.h * .04, r.w * .9, r.h * .9);
        text(ctx, T.title || 'Kabar Gembira dari Kami', r.x + r.w / 2, hx(r, .3), { size: 50 * k, fam: PLAY, weight: 800, color: '#151515', maxW: r.w * .86 });
        text(ctx, T.footer, r.x + r.w / 2, hx(r, .58), { size: 22 * k, fam: CORM, weight: '600 italic', color: '#333', maxW: r.w * .86 });
        text(ctx, T.hashtag, r.x + r.w / 2, hx(r, .8), { size: 18 * k, fam: GROT, weight: 700, color: '#151515', maxW: r.w * .86, ls: .1 });
      } }
  ];

  const ESTETIK = [
    /* 7. Polaroid beige */
    { id: 'est-polaroid', name: 'Polaroid Beige', cat: 'estetik', radius: 0,
      bg(ctx) { paper(ctx, '#e9dcc8', 31, '90,70,40', false); grain(ctx, .02, 32); },
      tilt(i) { return [-.02, .018, -.012, .022][i % 4]; },
      under(ctx, s) { shadowOn(ctx, 'rgba(80,60,30,.28)', 18, 6); ctx.fillStyle = '#fdfaf3'; ctx.fillRect(s.x - 14, s.y - 14, s.w + 28, s.h + 28); shadowOff(ctx); },
      stickers(ctx, s, i) { tape(ctx, s.x + s.w / 2, s.y - 12, Math.min(130, s.w * .28), 30, (i % 2 ? .06 : -.05), 'rgba(232,212,180,.85)'); },
      header(ctx, r, T) { text(ctx, T.title || 'our little moments', r.x + r.w / 2, hx(r, .55), { size: r.h * .55, fam: CAV, weight: 700, color: '#5b4632', maxW: r.w * .9 }); },
      footer(ctx, r, T) {
        const k = ks(r);
        text(ctx, T.footer || 'kenangan manis', r.x + r.w / 2, hx(r, .32), { size: 46 * k, fam: CAV, weight: 700, color: '#5b4632', maxW: r.w * .9 });
        text(ctx, [T.date, T.hashtag].filter(Boolean).join('  ·  '), r.x + r.w / 2, hx(r, .62), { size: 18 * k, fam: MONO, weight: 600, color: '#7d6650', maxW: r.w * .9 });
        brand(ctx, T, r.x + r.w / 2, hx(r, .85), r.w * .3, r.h * .16, { color: '#7d6650', fam: POP, weight: 800 });
      } },

    /* 8. Bunga kering line-art */
    { id: 'est-bunga', name: 'Bunga Kering', cat: 'estetik', radius: 6,
      bg(ctx) {
        ctx.fillStyle = '#f7f2ea'; ctx.fillRect(0, 0, W(), H()); grain(ctx, .015, 41);
        const c = 'rgba(140,110,80,.55)';
        leaf(ctx, -10, H() * .08, W() * .28, .35, c, 2); leaf(ctx, W() + 10, H() * .92, W() * .28, Math.PI + .35, c, 2);
        leaf(ctx, W() * .02, H() * .96, W() * .2, -.6, c, 2); flower(ctx, W() * .93, H() * .05, 26, c, 2); flower(ctx, W() * .08, H() * .55, 18, 'rgba(140,110,80,.25)', 1.5);
      },
      under(ctx, s) { ctx.strokeStyle = 'rgba(140,110,80,.6)'; ctx.lineWidth = 1.5; ctx.strokeRect(s.x - 10, s.y - 10, s.w + 20, s.h + 20); },
      header(ctx, r, T) {
        const k = ks(r);
        text(ctx, T.title || 'Hari yang Indah', r.x + r.w / 2, hx(r, .46), { size: r.h * .42, fam: CORM, weight: '600 italic', color: '#6d5640', maxW: r.w * .82 });
        text(ctx, up(brandTxt(T)), r.x + r.w / 2, hx(r, .82), { size: Math.max(9, 14 * k), fam: POP, weight: 600, color: '#a08a72', ls: .4, maxW: r.w * .8 });
      },
      footer(ctx, r, T) {
        const k = ks(r), cx = r.x + r.w / 2;
        flower(ctx, cx, hx(r, .16), 14 * k, 'rgba(140,110,80,.6)', 1.5);
        text(ctx, T.footer, cx, hx(r, .42), { size: 40 * k, fam: CORM, weight: '600 italic', color: '#6d5640', maxW: r.w * .86 });
        text(ctx, [T.date, T.hashtag].filter(Boolean).join('   ·   ').toUpperCase(), cx, hx(r, .68), { size: 15 * k, fam: POP, weight: 600, color: '#a08a72', ls: .2, maxW: r.w * .86 });
      } },

    /* 9. Y2K pastel chrome */
    { id: 'est-y2k', name: 'Y2K Pastel', cat: 'estetik', radius: 30,
      bg(ctx) {
        const g = ctx.createLinearGradient(0, 0, W(), H()); g.addColorStop(0, '#ffd6f0'); g.addColorStop(.5, '#d9e4ff'); g.addColorStop(1, '#e6d4ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, W(), H());
        const r = PB.rng(52); for (let i = 0; i < 26; i++) chromeSparkle(ctx, r() * W(), r() * H(), 10 + r() * 22);
        grain(ctx, .02, 53);
      },
      under(ctx, s) { shadowOn(ctx, 'rgba(140,90,200,.3)', 26, 8); const g = ctx.createLinearGradient(s.x, s.y, s.x + s.w, s.y + s.h); g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#c9d0e6'); g.addColorStop(1, '#ffffff'); ctx.fillStyle = g; rr(ctx, s.x - 12, s.y - 12, s.w + 24, s.h + 24, 40); ctx.fill(); shadowOff(ctx); },
      header(ctx, r, T) { text(ctx, (T.title || 'bestie era').toLowerCase(), r.x + r.w / 2, hx(r, .5), { size: r.h * .55, fam: FRED, weight: 700, color: '#ffffff', stroke: '#b37fe0', strokeW: r.h * .06, maxW: r.w * .88 }); },
      footer(ctx, r, T) {
        const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, T.footer, cx, hx(r, .3), { size: 40 * k, fam: FRED, weight: 700, color: '#8f5ad1', maxW: r.w * .88 });
        text(ctx, [T.hashtag, T.date].filter(Boolean).join(' ✦ '), cx, hx(r, .58), { size: 18 * k, fam: POP, weight: 700, color: '#a77fd9', maxW: r.w * .88 });
        brand(ctx, T, cx, hx(r, .82), r.w * .3, r.h * .16, { color: '#8f5ad1', weight: 800 });
      } },

    /* 10. Scrapbook kertas kraft */
    { id: 'est-scrapbook', name: 'Scrapbook', cat: 'estetik', radius: 0,
      bg(ctx) {
        paper(ctx, '#d8c3a0', 61, '80,55,20', true);
        const r = PB.rng(62), cols = ['#f3d9d6', '#e2ecd9', '#f6efd9', '#dbe4f0'];
        for (let i = 0; i < 10; i++) { ctx.save(); ctx.translate(r() * W(), r() * H()); ctx.rotate((r() - .5) * .6); torn(ctx, -60, -40, 120 + r() * 80, 70 + r() * 60, i + 70, cols[i % 4], 5); ctx.restore(); }
      },
      tilt(i) { return [.015, -.02, .01, -.015][i % 4]; },
      under(ctx, s) { shadowOn(ctx, 'rgba(60,40,10,.3)', 14, 5); torn(ctx, s.x - 12, s.y - 12, s.w + 24, s.h + 24, Math.round(s.y), '#fffdf7', 5); shadowOff(ctx); },
      stickers(ctx, s, i) {
        const tw = Math.min(110, s.w * .24), cols = ['rgba(255,170,190,.8)', 'rgba(160,210,190,.8)', 'rgba(255,215,120,.8)', 'rgba(170,190,240,.8)'];
        tape(ctx, s.x + 10, s.y + 8, tw, 26, -.7, cols[i % 4]); tape(ctx, s.x + s.w - 10, s.y + s.h - 8, tw, 26, -.7, cols[(i + 1) % 4]);
      },
      header(ctx, r, T) { text(ctx, T.title || 'memory book', r.x + r.w / 2, hx(r, .52), { size: r.h * .6, fam: CAV, weight: 700, color: '#4a3320', maxW: r.w * .88 }); },
      footer(ctx, r, T) {
        const k = ks(r), cx = r.x + r.w / 2;
        ctx.fillStyle = '#fffdf7'; ctx.save(); ctx.translate(cx, hx(r, .38)); ctx.rotate(-.02); ctx.fillRect(-r.w * .38, -r.h * .26, r.w * .76, r.h * .52); ctx.restore();
        text(ctx, T.footer || 'sayang kalian ♡', cx, hx(r, .3), { size: 40 * k, fam: CAV, weight: 700, color: '#4a3320', maxW: r.w * .7 });
        text(ctx, [T.date, T.hashtag].filter(Boolean).join(' · '), cx, hx(r, .5), { size: 16 * k, fam: MONO, weight: 600, color: '#6e5038', maxW: r.w * .7 });
        brand(ctx, T, cx, hx(r, .82), r.w * .28, r.h * .15, { color: '#4a3320', weight: 800 });
      } },

    /* 11. Film gelap moody */
    { id: 'est-film', name: 'Film Moody', cat: 'estetik', radius: 0,
      bg(ctx) {
        ctx.fillStyle = '#16110e'; ctx.fillRect(0, 0, W(), H());
        const lk = (x, y, rad, c) => { const g = ctx.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, c); g.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W(), H()); };
        lk(0, H() * .1, W() * .5, 'rgba(255,110,30,.35)'); lk(W(), H() * .85, W() * .45, 'rgba(255,60,40,.25)');
        grain(ctx, .05, 71);
      },
      panel(ctx, p) {
        const ph = p.h || H(); ctx.fillStyle = '#0b0807'; ctx.fillRect(p.x + 4, 0, 22, ph); ctx.fillRect(p.x + p.w - 26, 0, 22, ph);
        ctx.fillStyle = '#3a2c22'; for (let y = 14; y < ph; y += 34) { rr(ctx, p.x + 9, y, 12, 18, 3); ctx.fill(); rr(ctx, p.x + p.w - 21, y, 12, 18, 3); ctx.fill(); }
      },
      under(ctx, s) { ctx.fillStyle = '#000'; ctx.fillRect(s.x - 4, s.y - 4, s.w + 8, s.h + 8); },
      over(ctx, s, i) {
        const k = Math.max(.6, s.w / 900), d = new Date(), stamp = `'${String(d.getFullYear()).slice(2)}  ${d.getMonth() + 1}  ${d.getDate()}`;
        text(ctx, stamp, s.x + s.w - 16 * k, s.y + s.h - 22 * k, { size: 24 * k, fam: MONO, weight: 700, color: '#ff9a3c', align: 'right', glow: 'rgba(255,120,30,.8)' });
        const g = ctx.createLinearGradient(s.x, s.y, s.x + s.w * .4, s.y); g.addColorStop(0, 'rgba(255,120,40,.22)'); g.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = g; ctx.fillRect(s.x, s.y, s.w, s.h);
      },
      header(ctx, r, T) { text(ctx, up(T.title || 'Kodak Moments'), r.x + r.w / 2, hx(r, .5), { size: r.h * .36, fam: GROT, weight: 700, color: '#f4e6d4', ls: .22, maxW: r.w * .78 }); },
      footer(ctx, r, T) {
        const k = ks(r), cx = r.x + r.w / 2;
        text(ctx, T.footer, cx, hx(r, .3), { size: 30 * k, fam: CORM, weight: '600 italic', color: '#f4e6d4', maxW: r.w * .78 });
        text(ctx, ('ISO 400  ·  ' + [T.date, T.hashtag].filter(Boolean).join('  ·  ')).toUpperCase(), cx, hx(r, .56), { size: 14 * k, fam: MONO, weight: 600, color: '#ff9a3c', maxW: r.w * .78 });
        brand(ctx, T, cx, hx(r, .8), r.w * .28, r.h * .15, { color: '#f4e6d4', weight: 800 });
      } },

    /* 12. Kotak-kotak retro pastel */
    { id: 'est-retro', name: 'Kotak Retro', cat: 'estetik', radius: 26,
      bg(ctx) {
        const sz = Math.round(W() / 14); for (let y = 0; y < H(); y += sz) for (let x = 0; x < W(); x += sz) { ctx.fillStyle = ((x + y) / sz) % 2 ? '#f6eedf' : '#d9cdf2'; ctx.fillRect(x, y, sz, sz); }
        grain(ctx, .02, 81);
      },
      under(ctx, s) { shadowOn(ctx, 'rgba(70,40,120,.3)', 0, 0); ctx.shadowOffsetX = 8; ctx.shadowOffsetY = 8; ctx.shadowBlur = 0; ctx.fillStyle = '#fffaf0'; rr(ctx, s.x - 14, s.y - 14, s.w + 28, s.h + 28, 36); ctx.fill(); shadowOff(ctx); ctx.strokeStyle = '#3b2a5c'; ctx.lineWidth = 3; rr(ctx, s.x - 14, s.y - 14, s.w + 28, s.h + 28, 36); ctx.stroke(); },
      stickers(ctx, s, i) { const k = Math.max(.6, s.w / 900); sparkle(ctx, s.x + s.w + 4 * k, s.y - 2 * k, 18 * k, '#ffd84d', '#3b2a5c'); if (i % 2) star(ctx, s.x - 4 * k, s.y + s.h, 14 * k, '#ff8fb8'); },
      header(ctx, r, T) {
        ctx.fillStyle = '#fffaf0'; rr(ctx, r.x + r.w * .1, r.y + r.h * .1, r.w * .8, r.h * .78, r.h * .39); ctx.fill(); ctx.strokeStyle = '#3b2a5c'; ctx.lineWidth = 3; ctx.stroke();
        text(ctx, T.title || 'good vibes only', r.x + r.w / 2, hx(r, .5), { size: r.h * .4, fam: PACI, weight: 400, color: '#3b2a5c', maxW: r.w * .72 });
      },
      footer(ctx, r, T) {
        const k = ks(r), cx = r.x + r.w / 2;
        ctx.fillStyle = '#fffaf0'; rr(ctx, r.x + r.w * .08, r.y + r.h * .08, r.w * .84, r.h * .8, 30); ctx.fill(); ctx.strokeStyle = '#3b2a5c'; ctx.lineWidth = 3; ctx.stroke();
        text(ctx, T.footer, cx, hx(r, .32), { size: 34 * k, fam: FRED, weight: 700, color: '#3b2a5c', maxW: r.w * .76 });
        text(ctx, [T.date, T.hashtag].filter(Boolean).join(' ✿ '), cx, hx(r, .56), { size: 17 * k, fam: POP, weight: 700, color: '#7a64a8', maxW: r.w * .76 });
        brand(ctx, T, cx, hx(r, .76), r.w * .26, r.h * .13, { color: '#3b2a5c', weight: 800 });
      } },

    /* 13. Korea minimal */
    { id: 'est-korea', name: 'Korea Minimal', cat: 'estetik', radius: 0,
      bg(ctx) {
        ctx.fillStyle = '#f5f3ef'; ctx.fillRect(0, 0, W(), H());
        ctx.strokeStyle = 'rgba(60,60,60,.06)'; ctx.lineWidth = 1; for (let x = 0; x < W(); x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H()); ctx.stroke(); } for (let y = 0; y < H(); y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W(), y); ctx.stroke(); }
      },
      under(ctx, s) { ctx.strokeStyle = '#2f2f2f'; ctx.lineWidth = 1; ctx.strokeRect(s.x - 8, s.y - 8, s.w + 16, s.h + 16); },
      over(ctx, s, i) { const k = Math.max(.6, s.w / 900); text(ctx, '0' + (i + 1), s.x - 6 * k, s.y - 20 * k, { size: 14 * k, fam: GROT, weight: 700, color: '#2f2f2f', align: 'left' }); text(ctx, '♡', s.x + s.w + 2 * k, s.y - 20 * k, { size: 15 * k, color: '#e48aa0', align: 'right', weight: 700 }); },
      header(ctx, r, T) {
        const k = ks(r);
        text(ctx, (T.title || 'today, with you').toLowerCase(), r.x + r.w / 2, hx(r, .45), { size: r.h * .34, fam: CORM, weight: '600 italic', color: '#2f2f2f', maxW: r.w * .84 });
        text(ctx, up(brandTxt(T)) + '  PHOTO  STUDIO', r.x + r.w / 2, hx(r, .8), { size: Math.max(9, 12 * k), fam: GROT, weight: 700, color: '#8b8b8b', ls: .35, maxW: r.w * .84 });
      },
      footer(ctx, r, T) {
        const k = ks(r), cx = r.x + r.w / 2;
        ctx.fillStyle = '#2f2f2f'; ctx.fillRect(cx - 30 * k, hx(r, .14), 60 * k, 1.5);
        text(ctx, T.footer, cx, hx(r, .34), { size: 28 * k, fam: CORM, weight: '600 italic', color: '#2f2f2f', maxW: r.w * .84 });
        text(ctx, [T.date, T.hashtag].filter(Boolean).join('    ').toUpperCase(), cx, hx(r, .58), { size: 13 * k, fam: GROT, weight: 700, color: '#8b8b8b', ls: .3, maxW: r.w * .84 });
        brand(ctx, T, cx, hx(r, .8), r.w * .24, r.h * .12, { color: '#2f2f2f', weight: 800 });
      } }
  ];

  function safe(t) {
    ['bg', 'panel', 'under', 'over', 'stickers', 'header', 'footer'].forEach(k => {
      const f = t[k]; if (!f) return;
      t[k] = function (ctx, a, b, c) { ctx.save(); try { return f.call(this, ctx, a, b, c); } catch (e) { if (window.console) console.warn('[themes-koran]', t.id, k, e); } finally { ctx.restore(); } };
    });
    return t;
  }
  KORAN.concat(ESTETIK).forEach(t => PB.THEMES.push(safe(t)));
})();
