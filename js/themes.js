/* Tata letak + template modern. Semua digambar di kanvas desain 1200×1800 (4R / 4×6 inci @300dpi). */
(function () {
  const W = 1200, H = 1800;

  /* ---------------- TATA LETAK ---------------- */
  function panel(x, w, header, footer, slots) { return { x, y: 0, w, h: H, header, footer, slots }; }
  const stripPanel = (x, offset) => panel(x, 600,
    { x: x, y: 30, w: 600, h: 120 },
    { x: x, y: 1450, w: 600, h: 320 },
    [0, 1, 2].map(i => ({ x: x + 50, y: 170 + i * 430, w: 500, h: 400, shot: i })));

  const LAYOUTS = [
    { id: 'single', name: 'Single', desc: '1 foto besar', shots: 1, aspect: 1020 / 1275, icon: [1, 1],
      panels: [panel(0, W, { x: 0, y: 40, w: W, h: 170 }, { x: 0, y: 1530, w: W, h: 240 },
        [{ x: 90, y: 230, w: 1020, h: 1275, shot: 0 }])] },
    { id: 'polaroid', name: 'Polaroid', desc: '1 foto kotak', shots: 1, aspect: 1, icon: [1, 1],
      panels: [panel(0, W, { x: 0, y: 60, w: W, h: 170 }, { x: 0, y: 1270, w: W, h: 470 },
        [{ x: 110, y: 250, w: 980, h: 980, shot: 0 }])] },
    { id: 'strip', name: 'Photo Strip', desc: '3 foto · 2 strip', shots: 3, aspect: 500 / 400, icon: [1, 3],
      panels: [stripPanel(0), stripPanel(600)] },
    { id: 'grid', name: 'Grid 2×2', desc: '4 foto', shots: 4, aspect: 510 / 640, icon: [2, 2],
      panels: [panel(0, W, { x: 0, y: 50, w: W, h: 170 }, { x: 0, y: 1575, w: W, h: 200 },
        [0, 1, 2, 3].map(i => ({ x: 70 + (i % 2) * 550, y: 240 + Math.floor(i / 2) * 670, w: 510, h: 640, shot: i })))] }
  ];

  /* ---------------- HELPER GAMBAR ---------------- */
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r || 0, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function setFont(ctx, weight, size, fam, ls) {
    ctx.font = `${weight} ${Math.round(size)}px ${fam}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = ls ? Math.round(size * ls) + 'px' : '0px';
  }
  /* Teks yang otomatis mengecil agar muat */
  function text(ctx, str, x, y, o) {
    if (!str) return 0;
    o = Object.assign({ size: 40, weight: 600, fam: 'Poppins, sans-serif', color: '#fff', align: 'center', base: 'middle', ls: 0 }, o);
    let s = o.size;
    setFont(ctx, o.weight, s, o.fam, o.ls);
    if (o.maxW) while (s > 8 && ctx.measureText(str).width > o.maxW) { s *= 0.93; setFont(ctx, o.weight, s, o.fam, o.ls); }
    ctx.textAlign = o.align; ctx.textBaseline = o.base;
    ctx.save();
    if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = s * .45; }
    if (o.shadow) { ctx.shadowColor = o.shadow; ctx.shadowBlur = s * .25; ctx.shadowOffsetY = s * .06; }
    if (o.stroke) { ctx.lineWidth = o.strokeW || s * .12; ctx.strokeStyle = o.stroke; ctx.lineJoin = 'round'; ctx.strokeText(str, x, y); }
    ctx.fillStyle = o.color; ctx.fillText(str, x, y);
    if (o.glow) { ctx.shadowBlur = s * .15; ctx.fillText(str, x, y); }
    ctx.restore();
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    return s;
  }
  function pill(ctx, str, cx, cy, o) {
    o = Object.assign({ size: 30, bg: '#fff', color: '#ff7a18', fam: 'Poppins, sans-serif', weight: 700, maxW: 600 }, o);
    setFont(ctx, o.weight, o.size, o.fam, 0);
    let s = o.size; while (s > 8 && ctx.measureText(str).width > o.maxW - s) { s *= .93; setFont(ctx, o.weight, s, o.fam, 0); }
    const tw = ctx.measureText(str).width, pw = tw + s * 1.4, ph = s * 1.7;
    ctx.save(); if (o.rot) { ctx.translate(cx, cy); ctx.rotate(o.rot); ctx.translate(-cx, -cy); }
    ctx.fillStyle = o.bg; rr(ctx, cx - pw / 2, cy - ph / 2, pw, ph, o.square ? 4 : ph / 2); ctx.fill();
    if (o.border) { ctx.lineWidth = 4; ctx.strokeStyle = o.border; ctx.stroke(); }
    ctx.fillStyle = o.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(str, cx, cy + s * .05);
    ctx.restore();
  }
  /* Logo (jika diunggah) atau teks brand */
  function brand(ctx, T, cx, cy, maxW, maxH, o) {
    if (T.logo) {
      const s = Math.min(maxW / T.logo.width, maxH / T.logo.height);
      const w = T.logo.width * s, h = T.logo.height * s;
      ctx.drawImage(T.logo, cx - w / 2, cy - h / 2, w, h); return;
    }
    text(ctx, (T.brand || '').toUpperCase(), cx, cy, Object.assign({ size: maxH, maxW }, o));
  }
  function goldGrad(ctx, x0, y0, x1, y1) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#a87822'); g.addColorStop(.3, '#f7e08a'); g.addColorStop(.5, '#c8962e'); g.addColorStop(.75, '#fbe9a0'); g.addColorStop(1, '#a87822');
    return g;
  }
  function star(ctx, x, y, r, color) {
    ctx.fillStyle = color; ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rad = i % 2 ? r * .25 : r; ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
    ctx.closePath(); ctx.fill();
  }
  function snowflake(ctx, x, y, r, color, lw) {
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r);
      ctx.moveTo(0, -r * .55); ctx.lineTo(-r * .25, -r * .8); ctx.moveTo(0, -r * .55); ctx.lineTo(r * .25, -r * .8); ctx.stroke();
    }
    ctx.restore();
  }
  const shadowOn = (ctx, c, b, y) => { ctx.shadowColor = c; ctx.shadowBlur = b; ctx.shadowOffsetY = y || 0; ctx.shadowOffsetX = 0; };
  const shadowOff = ctx => { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; ctx.shadowOffsetX = 0; };
  const hx = (r, k) => r.y + r.h * k; // posisi vertikal relatif area
  const kw = r => Math.max(.78, Math.min(1, r.w / 1200)); // skala teks footer (strip tetap terbaca)

  /* ---------------- TEMPLATE ---------------- */
  const THEMES = [
    { id: 'els-orange', name: 'Oranye Elegan', radius: 22,
      bg(ctx) {
        const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#ff9a3c'); g.addColorStop(.55, '#ff7a18'); g.addColorStop(1, '#f2542d');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,255,255,.10)';
        [[100, 80, 260], [1120, 700, 330], [180, 1650, 300], [900, 1750, 160]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); });
      },
      under(ctx, s) { shadowOn(ctx, 'rgba(90,30,0,.35)', 40, 14); ctx.fillStyle = '#fff'; rr(ctx, s.x - 14, s.y - 14, s.w + 28, s.h + 28, 34); ctx.fill(); shadowOff(ctx); },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .38), r.w * .7, r.h * .46, { weight: 800, ls: .25, shadow: 'rgba(0,0,0,.2)' });
        text(ctx, T.title, cx, hx(r, .82), { size: r.h * .28, fam: '"Playfair Display", serif', weight: '600 italic', maxW: r.w * .85 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = kw(r) * (r.h > 300 ? 1.2 : 1);
        text(ctx, T.footer, cx, hx(r, .26), { size: 42 * k, weight: 700, maxW: r.w * .88 });
        text(ctx, T.date, cx, hx(r, .48), { size: 28 * k, weight: 400, color: 'rgba(255,255,255,.9)', ls: .1, maxW: r.w * .8 });
        if (T.hashtag) pill(ctx, T.hashtag, cx, hx(r, .75), { size: 30 * k, maxW: r.w * .8 });
      } },

    { id: 'neon', name: 'Neon Night', radius: 18,
      bg(ctx) {
        ctx.fillStyle = '#0a0618'; ctx.fillRect(0, 0, W, H);
        [[150, 150, '#ff2fd0'], [1100, 1650, '#22e1ff'], [1050, 250, '#7b2fff']].forEach(([x, y, c]) => {
          const g = ctx.createRadialGradient(x, y, 0, x, y, 700); g.addColorStop(0, c + '66'); g.addColorStop(1, c + '00'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        });
        ctx.strokeStyle = 'rgba(255,47,208,.25)'; ctx.lineWidth = 2;
        for (let i = 0; i < 12; i++) { const y = 1500 + Math.pow(i / 11, 1.8) * 300; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        for (let i = -10; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(600 + i * 30, 1500); ctx.lineTo(600 + i * 200, H); ctx.stroke(); }
      },
      under(ctx, s) { ctx.fillStyle = '#000'; rr(ctx, s.x, s.y, s.w, s.h, 18); ctx.fill(); },
      over(ctx, s) {
        const g = ctx.createLinearGradient(s.x, s.y, s.x + s.w, s.y + s.h); g.addColorStop(0, '#ff2fd0'); g.addColorStop(1, '#22e1ff');
        ctx.save(); ctx.strokeStyle = g; ctx.lineWidth = 8; shadowOn(ctx, '#ff2fd0', 30);
        rr(ctx, s.x - 6, s.y - 6, s.w + 12, s.h + 12, 24); ctx.stroke(); ctx.stroke(); ctx.restore();
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .4), r.w * .75, r.h * .42, { fam: 'Orbitron, sans-serif', weight: 800, color: '#fff', glow: '#ff2fd0', ls: .15 });
        text(ctx, (T.title || '').toUpperCase(), cx, hx(r, .82), { size: r.h * .2, fam: 'Orbitron, sans-serif', weight: 600, color: '#22e1ff', glow: '#22e1ff', ls: .3, maxW: r.w * .85 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = kw(r) * (r.h > 300 ? 1.2 : 1);
        text(ctx, T.footer, cx, hx(r, .26), { size: 38 * k, weight: 600, color: '#fff', glow: '#7b2fff', maxW: r.w * .88 });
        text(ctx, T.hashtag, cx, hx(r, .55), { size: 44 * k, fam: 'Orbitron, sans-serif', weight: 800, color: '#ff8af0', glow: '#ff2fd0', maxW: r.w * .85 });
        text(ctx, T.date, cx, hx(r, .8), { size: 24 * k, color: '#9be9ff', ls: .2, maxW: r.w * .8 });
      } },

    { id: 'minimal', name: 'Minimal Putih', radius: 0,
      bg(ctx) { ctx.fillStyle = '#f8f6f2'; ctx.fillRect(0, 0, W, H); },
      over(ctx, s) { ctx.strokeStyle = '#1d1a24'; ctx.lineWidth = 2; ctx.strokeRect(s.x - 12, s.y - 12, s.w + 24, s.h + 24); },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .4), r.w * .7, r.h * .44, { fam: '"Playfair Display", serif', weight: 800, color: '#1d1a24', ls: .12 });
        ctx.fillStyle = '#1d1a24'; ctx.fillRect(cx - 40, hx(r, .66), 80, 3);
        text(ctx, (T.title || '').toUpperCase(), cx, hx(r, .85), { size: r.h * .14, color: '#6b6560', weight: 600, ls: .45, maxW: r.w * .8 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = kw(r) * (r.h > 300 ? 1.25 : 1);
        text(ctx, T.footer, cx, hx(r, .3), { size: 44 * k, fam: '"Playfair Display", serif', weight: '600 italic', color: '#1d1a24', maxW: r.w * .88 });
        text(ctx, [T.date, T.hashtag].filter(Boolean).join('   ·   ').toUpperCase(), cx, hx(r, .62), { size: 22 * k, color: '#8a827b', weight: 600, ls: .25, maxW: r.w * .88 });
      } },

    { id: 'pastel', name: 'Pastel Dream', radius: 40,
      bg(ctx) {
        const bg = PB.BACKGROUNDS.find(b => b.id === 'pastel'); bg.draw(ctx, W, H);
        const r = PB.rng(4);
        for (let i = 0; i < 40; i++) star(ctx, r() * W, r() * H, 8 + r() * 18, `rgba(255,255,255,${.5 + r() * .5})`);
      },
      under(ctx, s) { shadowOn(ctx, 'rgba(123,92,196,.25)', 30, 10); ctx.fillStyle = '#fff'; rr(ctx, s.x - 16, s.y - 16, s.w + 32, s.h + 32, 54); ctx.fill(); shadowOff(ctx); },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .38), r.w * .7, r.h * .44, { weight: 800, color: '#7b5cc4', ls: .12 });
        text(ctx, T.title, cx, hx(r, .82), { size: r.h * .34, fam: 'Caveat, cursive', weight: 700, color: '#e0679a', maxW: r.w * .85 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = kw(r) * (r.h > 300 ? 1.25 : 1);
        text(ctx, T.footer, cx, hx(r, .28), { size: 58 * k, fam: 'Caveat, cursive', weight: 700, color: '#7b5cc4', maxW: r.w * .9 });
        text(ctx, T.date, cx, hx(r, .52), { size: 24 * k, color: '#9a86c9', weight: 600, ls: .1, maxW: r.w * .8 });
        if (T.hashtag) pill(ctx, T.hashtag, cx, hx(r, .77), { size: 28 * k, bg: '#c9b6ff', color: '#fff', maxW: r.w * .8 });
      } },

    { id: 'film', name: 'Retro Film', radius: 4,
      bg(ctx) { ctx.fillStyle = '#141210'; ctx.fillRect(0, 0, W, H); },
      panel(ctx, p) {
        ctx.fillStyle = '#efe6d6';
        const hw = 22, hh = 30;
        for (let y = 20; y < H - 20; y += 62) { rr(ctx, p.x + 12, y, hw, hh, 5); ctx.fill(); rr(ctx, p.x + p.w - 12 - hw, y, hw, hh, 5); ctx.fill(); }
      },
      over(ctx, s, i, T) {
        const d = new Date(); const stamp = "'" + String(d.getFullYear()).slice(2) + ' ' + String(d.getMonth() + 1).padStart(2, '0') + ' ' + String(d.getDate()).padStart(2, '0');
        text(ctx, stamp, s.x + s.w - 20, s.y + s.h - 26, { size: Math.max(20, s.w * .055), fam: '"Courier New", monospace', weight: 700, color: '#ff9a1f', glow: '#ff6a00', align: 'right' });
        text(ctx, String(i + 1) + 'A', s.x + 4, s.y - 16 < 0 ? s.y + 20 : s.y + s.h + 18, { size: 18, fam: '"Courier New", monospace', weight: 700, color: '#e0a04a', align: 'left' });
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .42), r.w * .6, r.h * .56, { fam: '"Bebas Neue", sans-serif', weight: 400, color: '#efe6d6', ls: .15 });
        text(ctx, (T.title || '').toUpperCase(), cx, hx(r, .86), { size: r.h * .2, fam: '"Courier New", monospace', weight: 700, color: '#e0a04a', ls: .3, maxW: r.w * .78 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = kw(r) * (r.h > 300 ? 1.3 : 1);
        text(ctx, (T.footer || '').toUpperCase(), cx, hx(r, .28), { size: 54 * k, fam: '"Bebas Neue", sans-serif', weight: 400, color: '#efe6d6', ls: .05, maxW: r.w * .82 });
        text(ctx, 'ELS 400  ▸  ' + T.date.toUpperCase(), cx, hx(r, .52), { size: 22 * k, fam: '"Courier New", monospace', weight: 700, color: '#e0a04a', maxW: r.w * .8 });
        text(ctx, T.hashtag, cx, hx(r, .75), { size: 30 * k, fam: '"Courier New", monospace', weight: 700, color: '#efe6d6', maxW: r.w * .8 });
      } },

    { id: 'tech', name: 'Tech Futuristik', radius: 6,
      bg(ctx) { PB.BACKGROUNDS.find(b => b.id === 'tech').draw(ctx, W, H); },
      under(ctx, s) { ctx.fillStyle = '#020a18'; ctx.fillRect(s.x - 8, s.y - 8, s.w + 16, s.h + 16); },
      over(ctx, s, i) {
        const L = Math.min(s.w, s.h) * .12, o = 16; ctx.strokeStyle = '#4fe3ff'; ctx.lineWidth = 6; ctx.lineCap = 'square';
        [[s.x - o, s.y - o, 1, 1], [s.x + s.w + o, s.y - o, -1, 1], [s.x - o, s.y + s.h + o, 1, -1], [s.x + s.w + o, s.y + s.h + o, -1, -1]].forEach(([x, y, dx, dy]) => {
          ctx.beginPath(); ctx.moveTo(x + dx * L, y); ctx.lineTo(x, y); ctx.lineTo(x, y + dy * L); ctx.stroke();
        });
        const fs = Math.max(16, s.w * .035);
        text(ctx, 'CAM 0' + (i + 1), s.x + 18, s.y + fs, { size: fs, fam: '"Space Grotesk", monospace', weight: 700, color: '#bff6ff', align: 'left', shadow: 'rgba(0,0,0,.6)' });
        ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.arc(s.x + s.w - fs * 3.2, s.y + fs, fs * .3, 0, Math.PI * 2); ctx.fill();
        text(ctx, 'REC', s.x + s.w - 18, s.y + fs, { size: fs, fam: '"Space Grotesk", monospace', weight: 700, color: '#fff', align: 'right', shadow: 'rgba(0,0,0,.6)' });
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .4), r.w * .7, r.h * .44, { fam: '"Space Grotesk", sans-serif', weight: 700, color: '#fff', glow: '#00b4ff', ls: .2 });
        text(ctx, '// ' + (T.title || '').toUpperCase() + ' //', cx, hx(r, .84), { size: r.h * .17, fam: '"Space Grotesk", monospace', weight: 500, color: '#4fe3ff', ls: .2, maxW: r.w * .85 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = kw(r) * (r.h > 300 ? 1.25 : 1);
        text(ctx, T.footer, cx, hx(r, .3), { size: 40 * k, fam: '"Space Grotesk", sans-serif', weight: 700, color: '#fff', maxW: r.w * .88 });
        text(ctx, ['> ' + T.date, T.hashtag].filter(Boolean).join('  |  '), cx, hx(r, .62), { size: 24 * k, fam: '"Space Grotesk", monospace', weight: 500, color: '#4fe3ff', ls: .08, maxW: r.w * .9 });
      } },

    { id: 'luxe', name: 'Gold Luxe', radius: 0,
      bg(ctx) {
        ctx.fillStyle = '#0c0b0a'; ctx.fillRect(0, 0, W, H);
        const g = ctx.createRadialGradient(600, 800, 0, 600, 800, 1100); g.addColorStop(0, 'rgba(80,60,20,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      },
      panel(ctx, p) {
        const gg = goldGrad(ctx, p.x, 0, p.x + p.w, H); ctx.strokeStyle = gg;
        ctx.lineWidth = 4; ctx.strokeRect(p.x + 22, 22, p.w - 44, H - 44);
        ctx.lineWidth = 1.5; ctx.strokeRect(p.x + 34, 34, p.w - 68, H - 68);
        [[p.x + 34, 34, 1, 1], [p.x + p.w - 34, 34, -1, 1], [p.x + 34, H - 34, 1, -1], [p.x + p.w - 34, H - 34, -1, -1]].forEach(([x, y, dx, dy]) => {
          for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.arc(x, y, 18 * i, dx > 0 ? (dy > 0 ? 0 : -Math.PI / 2) : (dy > 0 ? Math.PI / 2 : Math.PI), dx > 0 ? (dy > 0 ? Math.PI / 2 : 0) : (dy > 0 ? Math.PI : Math.PI * 1.5)); ctx.stroke(); }
        });
      },
      under(ctx, s) { ctx.fillStyle = goldGrad(ctx, s.x, s.y, s.x + s.w, s.y + s.h); ctx.fillRect(s.x - 8, s.y - 8, s.w + 16, s.h + 16); },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .42), r.w * .62, r.h * .46, { fam: '"Playfair Display", serif', weight: 800, color: goldGrad(ctx, r.x + r.w * .2, 0, r.x + r.w * .8, 0), ls: .2 });
        text(ctx, T.title, cx, hx(r, .85), { size: r.h * .24, fam: '"Playfair Display", serif', weight: '600 italic', color: '#e9d38c', maxW: r.w * .75 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = kw(r) * (r.h > 300 ? 1.25 : 1);
        text(ctx, T.footer, cx, hx(r, .28), { size: 44 * k, fam: '"Playfair Display", serif', weight: '600 italic', color: goldGrad(ctx, r.x + r.w * .15, 0, r.x + r.w * .85, 0), maxW: r.w * .78 });
        ctx.fillStyle = '#c8962e'; ctx.fillRect(cx - 60, hx(r, .46), 120, 2);
        text(ctx, [T.date, T.hashtag].filter(Boolean).join('  ◆  ').toUpperCase(), cx, hx(r, .62), { size: 20 * k, color: '#e9d38c', weight: 600, ls: .25, maxW: r.w * .78 });
      } },

    { id: 'party', name: 'Confetti Party', radius: 12,
      bg(ctx) {
        ctx.fillStyle = '#fff6e5'; ctx.fillRect(0, 0, W, H);
        const r = PB.rng(17), cols = ['#ff5f6d', '#ffc542', '#3ecf8e', '#4f8cff', '#b06bff', '#ff7a18'];
        for (let i = 0; i < 220; i++) {
          ctx.save(); ctx.translate(r() * W, r() * H); ctx.rotate(r() * Math.PI); ctx.fillStyle = cols[Math.floor(r() * cols.length)];
          if (r() > .5) ctx.fillRect(-10, -4, 20, 8); else { ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill(); }
          ctx.restore();
        }
      },
      under(ctx, s) { ctx.fillStyle = '#1d1a24'; rr(ctx, s.x + 4, s.y + 4, s.w + 16, s.h + 16, 16); ctx.fill(); ctx.fillStyle = '#1d1a24'; rr(ctx, s.x - 8, s.y - 8, s.w + 16, s.h + 16, 16); ctx.fill(); },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .4), r.w * .72, r.h * .62, { fam: '"Bebas Neue", sans-serif', weight: 400, color: '#ff5f6d', stroke: '#1d1a24', ls: .06 });
        pill(ctx, (T.title || '').toUpperCase(), cx, hx(r, .86), { size: r.h * .24, bg: '#ffc542', color: '#1d1a24', fam: '"Bebas Neue", sans-serif', weight: 400, square: true, border: '#1d1a24', rot: -0.03, maxW: r.w * .8 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = kw(r) * (r.h > 300 ? 1.3 : 1);
        text(ctx, (T.footer || '').toUpperCase(), cx, hx(r, .3), { size: 64 * k, fam: '"Bebas Neue", sans-serif', weight: 400, color: '#1d1a24', ls: .04, maxW: r.w * .9 });
        if (T.hashtag) pill(ctx, T.hashtag, cx, hx(r, .62), { size: 30 * k, bg: '#4f8cff', color: '#fff', square: true, border: '#1d1a24', rot: .02, maxW: r.w * .8 });
        text(ctx, T.date, cx, hx(r, .86), { size: 22 * k, color: '#6b6560', weight: 600, maxW: r.w * .8 });
      } },

    { id: 'xmas', name: 'Natal & Tahun Baru', radius: 20,
      bg(ctx) {
        const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#7a0c18'); g.addColorStop(1, '#c0262d'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        const r = PB.rng(31);
        for (let i = 0; i < 26; i++) snowflake(ctx, r() * W, r() * H, 14 + r() * 26, 'rgba(255,255,255,.35)', 3);
        for (let i = 0; i < 70; i++) { ctx.fillStyle = `rgba(255,215,120,${.3 + r() * .5})`; ctx.beginPath(); ctx.arc(r() * W, r() * H, 2 + r() * 4, 0, Math.PI * 2); ctx.fill(); }
      },
      under(ctx, s) { shadowOn(ctx, 'rgba(0,0,0,.35)', 30, 10); ctx.fillStyle = '#fff'; rr(ctx, s.x - 14, s.y - 14, s.w + 28, s.h + 28, 30); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = '#1f7a3f'; ctx.lineWidth = 5; ctx.setLineDash([18, 12]); rr(ctx, s.x - 7, s.y - 7, s.w + 14, s.h + 14, 24); ctx.stroke(); ctx.setLineDash([]); },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .36), r.w * .6, r.h * .4, { weight: 800, color: '#fff', ls: .2 });
        text(ctx, 'Selamat Natal & Tahun Baru', cx, hx(r, .8), { size: r.h * .3, fam: '"Playfair Display", serif', weight: '600 italic', color: '#ffd87a', maxW: r.w * .9 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = kw(r) * (r.h > 300 ? 1.25 : 1);
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.moveTo(r.x, r.y + r.h);
        for (let x = 0; x <= r.w; x += r.w / 12) ctx.lineTo(r.x + x, r.y + r.h - 26 - Math.sin(x / r.w * Math.PI * 3) * 14);
        ctx.lineTo(r.x + r.w, r.y + r.h + 40); ctx.lineTo(r.x, r.y + r.h + 40); ctx.closePath(); ctx.fill();
        text(ctx, T.footer, cx, hx(r, .22), { size: 40 * k, weight: 700, color: '#fff', maxW: r.w * .88 });
        if (T.hashtag) pill(ctx, T.hashtag, cx, hx(r, .48), { size: 28 * k, bg: '#1f7a3f', color: '#fff', maxW: r.w * .8 });
        text(ctx, T.date, cx, hx(r, .7), { size: 22 * k, color: '#ffe3a8', weight: 600, ls: .1, maxW: r.w * .8 });
      } }
  ];

  /* Foto contoh untuk thumbnail template */
  const phCache = {};
  function placeholder(i, aspect) {
    const key = i + ':' + aspect.toFixed(3);
    if (phCache[key]) return phCache[key];
    const w = 300, h = Math.round(300 / aspect), c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), hues = [28, 330, 200, 150];
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, `hsl(${hues[i % 4]},70%,78%)`); g.addColorStop(1, `hsl(${hues[i % 4] + 30},60%,60%)`);
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,.85)';
    const cx = w / 2, by = h, hr = Math.min(w, h) * .17;
    x.beginPath(); x.arc(cx, by - hr * 3.3, hr, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.ellipse(cx, by, hr * 2.2, hr * 2, 0, Math.PI, 0); x.fill();
    return (phCache[key] = c);
  }

  function drawCover(ctx, img, s, radius, filterCss) {
    const iw = img.width, ih = img.height, sc = Math.max(s.w / iw, s.h / ih);
    const sw = s.w / sc, sh = s.h / sc;
    ctx.save(); rr(ctx, s.x, s.y, s.w, s.h, radius); ctx.clip();
    if (filterCss && filterCss !== 'none') ctx.filter = filterCss;
    ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, s.x, s.y, s.w, s.h);
    ctx.restore();
  }

  /**
   * Menyusun foto akhir.
   * @param canvas  kanvas tujuan
   * @param opts    { layout, theme, photos:[canvas], filter, texts:{brand,title,footer,hashtag,logo}, scale }
   */
  function compose(canvas, opts) {
    const L = LAYOUTS.find(l => l.id === opts.layout) || LAYOUTS[0];
    const T = THEMES.find(t => t.id === opts.theme) || THEMES[0];
    const sc = opts.scale || 1;
    canvas.width = Math.round(W * sc); canvas.height = Math.round(H * sc);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(sc, 0, 0, sc, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    const tx = Object.assign({}, opts.texts || {});
    tx.date = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

    T.bg(ctx);
    L.panels.forEach(p => {
      if (T.panel) T.panel(ctx, p);
      p.slots.forEach(s => {
        const img = (opts.photos && opts.photos[s.shot]) || placeholder(s.shot, s.w / s.h);
        if (T.under) T.under(ctx, s);
        drawCover(ctx, img, s, T.radius, opts.filter);
        if (T.over) T.over(ctx, s, s.shot, tx);
      });
      T.header(ctx, p.header, tx);
      T.footer(ctx, p.footer, tx);
    });
    if (L.panels.length > 1) { // garis potong strip
      ctx.save(); ctx.strokeStyle = 'rgba(128,128,128,.35)'; ctx.lineWidth = 2; ctx.setLineDash([10, 10]);
      ctx.beginPath(); ctx.moveTo(600, 0); ctx.lineTo(600, H); ctx.stroke(); ctx.restore();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return canvas;
  }

  const FONT_LIST = ['800 40px Poppins', '600 40px Poppins', 'italic 600 40px "Playfair Display"', '800 40px "Playfair Display"', '700 40px Caveat',
    '700 40px "Space Grotesk"', '500 40px "Space Grotesk"', '400 40px "Bebas Neue"', '800 40px Orbitron', '600 40px Orbitron'];
  function fontsReady() {
    if (!document.fonts) return Promise.resolve();
    return Promise.race([Promise.all(FONT_LIST.map(f => document.fonts.load(f).catch(() => null))), new Promise(r => setTimeout(r, 4000))]);
  }

  Object.assign(window.PB, { W, H, LAYOUTS, THEMES, compose, fontsReady });
})();
