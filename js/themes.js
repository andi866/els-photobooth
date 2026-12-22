/* Tata letak + template. Cetak: kanvas 1200×1800 (4R / 4×6 inci @300dpi). Story: 1080×1920 (9:16). */
(function () {
  // Ukuran kanvas aktif — diatur ulang oleh compose() sesuai tata letak
  let W = 1200, H = 1800;

  /* ---------------- TATA LETAK ---------------- */
  function panel(x, w, header, footer, slots, h) { return { x, y: 0, w, h: h || 1800, header, footer, slots }; }
  const stripPanel = x => panel(x, 600,
    { x: x, y: 30, w: 600, h: 120 },
    { x: x, y: 1450, w: 600, h: 320 },
    [0, 1, 2].map(i => ({ x: x + 50, y: 170 + i * 430, w: 500, h: 400, shot: i })));
  const strip4Panel = x => panel(x, 600,
    { x: x, y: 18, w: 600, h: 105 },
    { x: x, y: 1570, w: 600, h: 215 },
    [0, 1, 2, 3].map(i => ({ x: x + 40, y: 130 + i * 360, w: 520, h: 340, shot: i })));

  const LAYOUTS = [
    { id: 'single', name: 'Single', desc: '1 foto · cetak 4R', shots: 1, aspect: 1020 / 1275, icon: [1, 1],
      panels: [panel(0, 1200, { x: 0, y: 40, w: 1200, h: 170 }, { x: 0, y: 1530, w: 1200, h: 240 },
        [{ x: 90, y: 230, w: 1020, h: 1275, shot: 0 }])] },
    { id: 'strip4', name: '4-Cut Strip', desc: '4 foto · ala Korea', shots: 4, aspect: 520 / 340, icon: [1, 4],
      panels: [strip4Panel(0), strip4Panel(600)] },
    { id: 'strip', name: 'Photo Strip', desc: '3 foto · 2 strip', shots: 3, aspect: 500 / 400, icon: [1, 3],
      panels: [stripPanel(0), stripPanel(600)] },
    { id: 'grid', name: 'Grid 2×2', desc: '4 foto', shots: 4, aspect: 510 / 640, icon: [2, 2],
      panels: [panel(0, 1200, { x: 0, y: 50, w: 1200, h: 170 }, { x: 0, y: 1575, w: 1200, h: 200 },
        [0, 1, 2, 3].map(i => ({ x: 70 + (i % 2) * 550, y: 240 + Math.floor(i / 2) * 670, w: 510, h: 640, shot: i })))] },
    { id: 'heart', name: 'Love', desc: '1 foto bentuk hati', shots: 1, aspect: 1000 / 900, icon: [1, 1], heart: true,
      panels: [panel(0, 1200, { x: 0, y: 50, w: 1200, h: 190 }, { x: 0, y: 1270, w: 1200, h: 470 },
        [{ x: 100, y: 280, w: 1000, h: 900, shot: 0, shape: 'heart' }])] },
    { id: 'polaroid', name: 'Polaroid', desc: '1 foto kotak', shots: 1, aspect: 1, icon: [1, 1],
      panels: [panel(0, 1200, { x: 0, y: 60, w: 1200, h: 170 }, { x: 0, y: 1270, w: 1200, h: 470 },
        [{ x: 110, y: 250, w: 980, h: 980, shot: 0 }])] },
    { id: 'story', name: 'Story IG', desc: '1 foto · 9:16', shots: 1, aspect: 900 / 1200, icon: [1, 1], cw: 1080, ch: 1920, story: true,
      panels: [panel(0, 1080, { x: 0, y: 90, w: 1080, h: 200 }, { x: 0, y: 1550, w: 1080, h: 300 },
        [{ x: 90, y: 320, w: 900, h: 1200, shot: 0 }], 1920)] },
    { id: 'story4', name: 'Story 4 Foto', desc: '4 foto · 9:16', shots: 4, aspect: 450 / 600, icon: [2, 2], cw: 1080, ch: 1920, story: true,
      panels: [panel(0, 1080, { x: 0, y: 70, w: 1080, h: 190 }, { x: 0, y: 1540, w: 1080, h: 330 },
        [0, 1, 2, 3].map(i => ({ x: 70 + (i % 2) * 490, y: 280 + Math.floor(i / 2) * 630, w: 450, h: 600, shot: i })), 1920)] },
    // tata letak tersembunyi untuk GIF berbingkai dari strip (slot lanskap, rasio sama dengan slot strip)
    { id: 'gif-l4', name: 'GIF 4-Cut', hidden: true, shots: 1, aspect: 520 / 340, icon: [1, 1], cw: 1200, ch: 1140,
      panels: [panel(0, 1200, { x: 0, y: 25, w: 1200, h: 150 }, { x: 0, y: 915, w: 1200, h: 205 }, [{ x: 60, y: 190, w: 1080, h: 706, shot: 0 }], 1140)] },
    { id: 'gif-l3', name: 'GIF Strip', hidden: true, shots: 1, aspect: 500 / 400, icon: [1, 1], cw: 1200, ch: 1300,
      panels: [panel(0, 1200, { x: 0, y: 25, w: 1200, h: 150 }, { x: 0, y: 1072, w: 1200, h: 210 }, [{ x: 60, y: 190, w: 1080, h: 864, shot: 0 }], 1300)] }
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
  /* Warna logo: asli (oranye) di latar terang; putih/emas di latar gelap atau berwarna */
  function lum(c) {
    const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c || ''); if (!m) return 1;
    let h = m[1]; if (h.length === 3) h = h.replace(/./g, x => x + x);
    const n = parseInt(h, 16); return ((n >> 16) * .299 + ((n >> 8) & 255) * .587 + (n & 255) * .114) / 255;
  }
  function tintedLogo(img, fill, w, h) {
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = fill === 'gold' ? goldGrad(x, 0, 0, c.width, 0) : fill; x.fillRect(0, 0, c.width, c.height);
    return c;
  }
  function brand(ctx, T, cx, cy, maxW, maxH, o) {
    if (T.logo) {
      o = o || {};
      const s = Math.min(maxW / T.logo.width, maxH * 1.25 * (o.logoScale || 1) / T.logo.height); // logo punya baris tagline
      const w = T.logo.width * s, h = T.logo.height * s;
      const col = o.logoColor || (o.color === undefined ? '#fff' : o.color);
      let img = T.logo;
      if (col !== 'original') {
        if (typeof col !== 'string') img = tintedLogo(T.logo, 'gold', w, h);
        else if (lum(col) > .72) img = tintedLogo(T.logo, col, w, h);
      }
      ctx.save();
      if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = h * .35; }
      else if (o.shadow) { ctx.shadowColor = o.shadow; ctx.shadowBlur = h * .2; ctx.shadowOffsetY = h * .05; }
      if (o.stroke) { // garis tepi ala stiker
        const st = tintedLogo(T.logo, o.stroke, w, h), d = Math.max(2, (o.strokeW || h * .1) * .5);
        for (let a = 0; a < 16; a++) ctx.drawImage(st, cx - w / 2 + Math.cos(a / 8 * Math.PI) * d, cy - h / 2 + Math.sin(a / 8 * Math.PI) * d, w, h);
      }
      ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
      ctx.restore(); return;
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
        for (let i = 0; i < 12; i++) { const y = H * .83 + Math.pow(i / 11, 1.8) * H * .17; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        for (let i = -10; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 30, H * .83); ctx.lineTo(W / 2 + i * 200, H); ctx.stroke(); }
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
        brand(ctx, T, cx, hx(r, .36), r.w * .72, r.h * .62, { fam: '"Bebas Neue", sans-serif', weight: 400, color: '#ff5f6d', stroke: '#1d1a24', ls: .06, logoScale: .66 });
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

  /* ---------------- STIKER DOODLE (digambar sendiri, tanpa aset) ---------------- */
  function sparkle(ctx, x, y, r, fill, stroke) {
    ctx.beginPath(); ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + r * .12, y - r * .12, x + r, y); ctx.quadraticCurveTo(x + r * .12, y + r * .12, x, y + r);
    ctx.quadraticCurveTo(x - r * .12, y + r * .12, x - r, y); ctx.quadraticCurveTo(x - r * .12, y - r * .12, x, y - r); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(2, r * .12); ctx.lineJoin = 'round'; ctx.stroke(); }
  }
  function chromeSparkle(ctx, x, y, r) {
    const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(.35, '#b8c4ff'); g.addColorStop(.55, '#ffffff'); g.addColorStop(.8, '#ffc8f2'); g.addColorStop(1, '#ffffff');
    ctx.save(); shadowOn(ctx, 'rgba(90,60,200,.35)', r * .4, r * .08); sparkle(ctx, x, y, r, g); ctx.restore();
    sparkle(ctx, x, y, r, null, 'rgba(255,255,255,.9)');
  }
  function heartSticker(ctx, cx, cy, size, fill, stroke, rot) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0);
    heartPath(ctx, -size / 2, -size * .45, size, size * .9);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = Math.max(2, size * .07); ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.stroke(); }
    ctx.restore();
  }
  function starShape(ctx, cx, cy, r, fill, stroke, rot) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0); ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * .45 : r; ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = Math.max(2, r * .1); ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.stroke(); }
    ctx.restore();
  }
  function squiggle(ctx, x, y, len, amp, color, lw, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.beginPath(); ctx.moveTo(0, 0);
    for (let i = 1; i <= 6; i++) ctx.quadraticCurveTo((i - .5) * len / 6, (i % 2 ? -1 : 1) * amp, i * len / 6, 0);
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore();
  }
  function crown(ctx, cx, cy, w, fill, stroke, rot) {
    const h = w * .62; ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0); ctx.beginPath();
    ctx.moveTo(-w / 2, h / 2); ctx.lineTo(-w / 2, -h / 2); ctx.lineTo(-w / 4, 0); ctx.lineTo(0, -h / 2); ctx.lineTo(w / 4, 0); ctx.lineTo(w / 2, -h / 2); ctx.lineTo(w / 2, h / 2); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.lineWidth = Math.max(2, w * .06); ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.fillStyle = stroke; [-w / 2, 0, w / 2].forEach(x => { ctx.beginPath(); ctx.arc(x, -h / 2, w * .06, 0, 7); ctx.fill(); });
    ctx.restore();
  }
  function smiley(ctx, cx, cy, r, fill, stroke) {
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = fill; ctx.fill();
    ctx.lineWidth = Math.max(2, r * .09); ctx.strokeStyle = stroke; ctx.stroke();
    ctx.fillStyle = stroke;
    ctx.beginPath(); ctx.ellipse(cx - r * .33, cy - r * .2, r * .09, r * .17, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + r * .33, cy - r * .2, r * .09, r * .17, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy + r * .02, r * .52, .18 * Math.PI, .82 * Math.PI); ctx.lineCap = 'round'; ctx.stroke(); ctx.restore();
  }
  function tape(ctx, cx, cy, w, h, rot, color) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.beginPath();
    const z = h * .1; ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2);
    for (let i = 1; i <= 6; i++) ctx.lineTo(w / 2 - (i % 2 ? z : 0), -h / 2 + i * h / 6);
    ctx.lineTo(-w / 2, h / 2);
    for (let i = 1; i <= 6; i++) ctx.lineTo(-w / 2 + (i % 2 ? z : 0), h / 2 - i * h / 6);
    ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = h * .12;
    for (let x = -w / 2; x < w / 2 + h; x += h * .45) { ctx.beginPath(); ctx.moveTo(x, -h / 2); ctx.lineTo(x - h * .5, h / 2); ctx.stroke(); }
    ctx.restore();
  }
  function bow(ctx, cx, cy, s, color, rot) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0); ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(120,20,60,.25)'; ctx.lineWidth = Math.max(1.5, s * .03); ctx.lineJoin = 'round';
    [-1, 1].forEach(d => { // ekor pita
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(d * s * .28, s * .45, d * s * .42, s * .92);
      ctx.lineTo(d * s * .22, s * .8); ctx.quadraticCurveTo(d * s * .1, s * .42, 0, 0); ctx.fill(); ctx.stroke();
    });
    [-1, 1].forEach(d => { // lingkar pita
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(d * s * .22, -s * .55, d * s * .78, -s * .4, d * s * .62, 0);
      ctx.bezierCurveTo(d * s * .78, s * .32, d * s * .22, s * .36, 0, 0); ctx.fill(); ctx.stroke();
    });
    ctx.beginPath(); ctx.ellipse(0, 0, s * .12, s * .15, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function label(ctx, str, x, y, size, rot, o) {
    o = Object.assign({ bg: '#fff', color: '#3a2a1a', fam: 'Caveat, cursive' }, o);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    pill(ctx, str, 0, 0, { size, bg: o.bg, color: o.color, fam: o.fam, weight: 700, square: true, maxW: size * 12 });
    ctx.restore();
  }
  function arrowDoodle(ctx, x1, y1, x2, y2, color, lw) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const mx = (x1 + x2) / 2 + (y2 - y1) * .35, my = (y1 + y2) / 2 - (x2 - x1) * .35;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx, my, x2, y2); ctx.stroke();
    const a = Math.atan2(y2 - my, x2 - mx), L = lw * 5;
    ctx.beginPath(); ctx.moveTo(x2 - Math.cos(a - .5) * L, y2 - Math.sin(a - .5) * L); ctx.lineTo(x2, y2); ctx.lineTo(x2 - Math.cos(a + .5) * L, y2 - Math.sin(a + .5) * L); ctx.stroke();
    ctx.restore();
  }
  function dotGrid(ctx, gap, color) {
    ctx.fillStyle = color;
    for (let y = gap / 2; y < H; y += gap) for (let x = gap / 2; x < W; x += gap) { ctx.beginPath(); ctx.arc(x, y, gap * .06, 0, 7); ctx.fill(); }
  }
  function polka(ctx, gap, r, color) {
    ctx.fillStyle = color; let row = 0;
    for (let y = 0; y < H + gap; y += gap, row++) for (let x = (row % 2) * gap / 2; x < W + gap; x += gap) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  }
  function ymd() { const d = new Date(); return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0'); }
  const fk = r => kw(r) * (r.h >= 290 ? 1.25 : 1);

  /* ---------------- TEMPLATE CUTE / TREN ---------------- */
  const CUTE = [
    { id: 'korea', name: 'Seoul 4-Cut', radius: 6,
      bg(ctx) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); },
      under(ctx, s) { ctx.fillStyle = '#efefef'; rr(ctx, s.x - 3, s.y - 3, s.w + 6, s.h + 6, 8); ctx.fill(); },
      shapeBorder: '#f4f4f4',
      stickers(ctx, s, i) {
        const b = Math.min(s.w, s.h);
        if (i % 2 === 0) heartSticker(ctx, s.x + s.w - b * .09, s.y + b * .1, b * .1, '#ff6b9a', '#fff', .2);
        else sparkle(ctx, s.x + b * .09, s.y + s.h - b * .1, b * .07, '#ffd23f', '#fff');
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .42), r.w * .5, r.h * .36, { fam: '"Space Grotesk", sans-serif', weight: 700, color: '#111', ls: .18 });
        text(ctx, (T.title || '').toLowerCase(), cx, hx(r, .82), { size: r.h * .2, fam: '"Space Grotesk", sans-serif', weight: 500, color: '#999', ls: .3, maxW: r.w * .8 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, ymd(), cx, hx(r, .3), { size: 54 * k, fam: '"Space Grotesk", sans-serif', weight: 700, color: '#111', ls: .05, maxW: r.w * .85 });
        heartSticker(ctx, cx, hx(r, .56), 26 * k, '#ff6b9a');
        text(ctx, [T.hashtag, (T.brand || '').toUpperCase()].filter(Boolean).join('  ·  '), cx, hx(r, .8), { size: 22 * k, fam: '"Space Grotesk", sans-serif', weight: 500, color: '#888', ls: .12, maxW: r.w * .88 });
      } },

    { id: 'doodle', name: 'Doodle Lucu', radius: 18,
      bg(ctx) { ctx.fillStyle = '#fffaf0'; ctx.fillRect(0, 0, W, H); dotGrid(ctx, 44, 'rgba(120,100,80,.2)'); },
      under(ctx, s) { ctx.fillStyle = '#1d1a24'; rr(ctx, s.x - 7, s.y - 7, s.w + 14, s.h + 14, 24); ctx.fill(); },
      shapeBorder: '#1d1a24',
      stickers(ctx, s, i) {
        const r = PB.rng(100 + i * 13), b = Math.min(s.w, s.h), ink = '#1d1a24';
        if (i % 2 === 0) crown(ctx, s.x + s.w - b * .12, s.y + b * .01, b * .2, '#ffd23f', ink, .25 + (r() - .5) * .2);
        else {
          heartSticker(ctx, s.x + s.w - b * .05, s.y + b * .03, b * .16, '#ff7eb3', ink, .25);
          heartSticker(ctx, s.x + s.w - b * .19, s.y - b * .02, b * .08, '#ff7eb3', ink, -.2);
        }
        sparkle(ctx, s.x + b * .07, s.y + s.h - b * .09, b * .09, '#ffd23f', ink);
        sparkle(ctx, s.x + b * .19, s.y + s.h - b * .03, b * .045, '#7cc6ff', ink);
        starShape(ctx, s.x + s.w - b * .06, s.y + s.h - b * .07, b * .075, '#7ee0a8', ink, r());
        if (i % 2) squiggle(ctx, s.x + b * .06, s.y + b * .07, b * .22, b * .025, '#ff7eb3', b * .022, -.1);
        else smiley(ctx, s.x + b * .03, s.y + b * .05, b * .085, '#ffd23f', ink);
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .4), r.w * .6, r.h * .5, { fam: 'Fredoka, sans-serif', weight: 700, color: '#ff7eb3', stroke: '#1d1a24', strokeW: r.h * .045, ls: .06 });
        text(ctx, T.title, cx, hx(r, .86), { size: r.h * .26, fam: 'Caveat, cursive', weight: 700, color: '#1d1a24', maxW: r.w * .8 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, T.footer, cx, hx(r, .26), { size: 52 * k, fam: 'Caveat, cursive', weight: 700, color: '#1d1a24', maxW: r.w * .78 });
        if (T.hashtag) pill(ctx, T.hashtag, cx, hx(r, .57), { size: 26 * k, bg: '#ffd23f', color: '#1d1a24', border: '#1d1a24', fam: 'Fredoka, sans-serif', square: true, rot: -.03, maxW: r.w * .8 });
        text(ctx, T.date, cx, hx(r, .85), { size: 22 * k, color: '#6b6560', weight: 600, maxW: r.w * .8 });
        sparkle(ctx, r.x + r.w * .09, hx(r, .4), 22 * k, '#ffd23f', '#1d1a24');
        heartSticker(ctx, r.x + r.w * .91, hx(r, .45), 34 * k, '#ff7eb3', '#1d1a24', .2);
      } },

    { id: 'coquette', name: 'Pita Pink', radius: 28,
      bg(ctx) { ctx.fillStyle = '#ffe3ec'; ctx.fillRect(0, 0, W, H); polka(ctx, 70, 7, 'rgba(255,255,255,.9)'); },
      under(ctx, s) {
        shadowOn(ctx, 'rgba(214,92,140,.25)', 30, 10); ctx.fillStyle = '#fff'; rr(ctx, s.x - 14, s.y - 14, s.w + 28, s.h + 28, 40); ctx.fill(); shadowOff(ctx);
        ctx.strokeStyle = '#f7a8c4'; ctx.lineWidth = 3; ctx.setLineDash([12, 10]); rr(ctx, s.x - 7, s.y - 7, s.w + 14, s.h + 14, 34); ctx.stroke(); ctx.setLineDash([]);
      },
      stickers(ctx, s, i) {
        const b = Math.min(s.w, s.h);
        bow(ctx, s.x + b * .03, s.y + b * .02, b * .22, '#ff8fb8', -.35);
        if (i % 2 === 0) bow(ctx, s.x + s.w - b * .03, s.y + b * .02, b * .16, '#ffc2d6', .35);
        heartSticker(ctx, s.x + s.w - b * .08, s.y + s.h - b * .08, b * .11, '#ff5d8f', '#fff', .2);
        heartSticker(ctx, s.x + s.w - b * .19, s.y + s.h - b * .04, b * .06, '#ff9fbf', '#fff', -.2);
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .34), r.w * .55, r.h * .38, { fam: '"Playfair Display", serif', weight: 800, color: '#d6457a', ls: .18 });
        text(ctx, T.title, cx, hx(r, .78), { size: r.h * .3, fam: 'Pacifico, cursive', weight: 400, color: '#ff6b9a', maxW: r.w * .85 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, T.footer, cx, hx(r, .26), { size: 44 * k, fam: 'Pacifico, cursive', weight: 400, color: '#d6457a', maxW: r.w * .85 });
        bow(ctx, cx, hx(r, .5), 46 * k, '#ff8fb8');
        text(ctx, [T.date, T.hashtag].filter(Boolean).join('  ♡  '), cx, hx(r, .84), { size: 22 * k, color: '#c06a8c', weight: 600, ls: .06, maxW: r.w * .88 });
      } },

    { id: 'y2k', name: 'Y2K Chrome', radius: 32,
      bg(ctx) {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, '#c9b8ff'); g.addColorStop(.35, '#a6f0ff'); g.addColorStop(.7, '#ffc6f0'); g.addColorStop(1, '#fff3b0');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        const r = PB.rng(77); for (let i = 0; i < 26; i++) chromeSparkle(ctx, r() * W, r() * H, 14 + r() * 34);
      },
      under(ctx, s) { ctx.fillStyle = '#7b5cff'; rr(ctx, s.x + 2, s.y + 16, s.w + 16, s.h + 14, 40); ctx.fill(); ctx.fillStyle = '#fff'; rr(ctx, s.x - 10, s.y - 10, s.w + 20, s.h + 20, 40); ctx.fill(); },
      stickers(ctx, s, i) {
        const b = Math.min(s.w, s.h);
        if (i % 2 === 0) smiley(ctx, s.x + s.w - b * .05, s.y + b * .07, b * .11, '#ffe14d', '#1d1a24');
        else starShape(ctx, s.x + s.w - b * .06, s.y + b * .06, b * .12, '#ff7ad9', '#1d1a24', .2);
        chromeSparkle(ctx, s.x + b * .06, s.y + s.h - b * .08, b * .11);
        chromeSparkle(ctx, s.x + b * .18, s.y + s.h - b * .02, b * .055);
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .38), r.w * .6, r.h * .5, { fam: 'Fredoka, sans-serif', weight: 700, color: '#fff', stroke: '#7b5cff', strokeW: r.h * .06, ls: .05 });
        text(ctx, T.title, cx, hx(r, .84), { size: r.h * .24, fam: 'Fredoka, sans-serif', weight: 700, color: '#7b5cff', ls: .08, maxW: r.w * .8 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, T.footer, cx, hx(r, .26), { size: 42 * k, fam: 'Fredoka, sans-serif', weight: 700, color: '#fff', stroke: '#7b5cff', strokeW: 9 * k, maxW: r.w * .86 });
        if (T.hashtag) pill(ctx, T.hashtag, cx, hx(r, .56), { size: 26 * k, bg: '#7b5cff', color: '#fff', fam: 'Fredoka, sans-serif', maxW: r.w * .8 });
        text(ctx, T.date, cx, hx(r, .84), { size: 22 * k, color: '#5b45c9', weight: 600, maxW: r.w * .8 });
      } },

    { id: 'scrapbook', name: 'Scrapbook', radius: 2,
      tilt(i) { return [-.028, .024, -.02, .03][i % 4]; },
      bg(ctx) {
        ctx.fillStyle = '#efe3cf'; ctx.fillRect(0, 0, W, H);
        const r = PB.rng(55);
        for (let i = 0; i < 2600; i++) { ctx.fillStyle = r() > .5 ? `rgba(120,90,50,${r() * .1})` : `rgba(255,255,255,${r() * .25})`; ctx.fillRect(r() * W, r() * H, 2 + r() * 3, 2 + r() * 3); }
      },
      under(ctx, s) { shadowOn(ctx, 'rgba(60,40,20,.3)', 18, 6); ctx.fillStyle = '#fffdf7'; ctx.fillRect(s.x - 16, s.y - 16, s.w + 32, s.h + 32); shadowOff(ctx); },
      shapeBorder: '#fffdf7',
      stickers(ctx, s, i) {
        const b = Math.min(s.w, s.h), cols = ['rgba(255,160,185,.85)', 'rgba(140,205,185,.85)', 'rgba(255,210,110,.85)', 'rgba(165,185,255,.85)'];
        tape(ctx, s.x + b * .03, s.y + b * .01, b * .36, b * .09, -.7, cols[i % 4]);
        tape(ctx, s.x + s.w - b * .03, s.y + s.h - b * .01, b * .36, b * .09, -.7, cols[(i + 1) % 4]);
        const notes = ['cheese~ ♡', 'best day!', 'bestie ✿', 'smile :)'];
        label(ctx, notes[i % 4], s.x + s.w - b * .22, s.y + b * .09, b * .06, .05);
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        ctx.save(); ctx.translate(cx, hx(r, .45)); ctx.rotate(-.02);
        ctx.fillStyle = '#fffdf7'; shadowOn(ctx, 'rgba(60,40,20,.2)', 10, 3);
        const w = r.w * .62, h = r.h * .62; ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2);
        for (let x = -w / 2; x <= w / 2; x += w / 18) ctx.lineTo(x, -h / 2 + ((x / 7) % 2 ? 4 : -4));
        ctx.lineTo(w / 2, h / 2); for (let x = w / 2; x >= -w / 2; x -= w / 18) ctx.lineTo(x, h / 2 + ((x / 9) % 2 ? 4 : -4));
        ctx.closePath(); ctx.fill(); shadowOff(ctx); ctx.restore();
        brand(ctx, T, cx, hx(r, .34), r.w * .5, r.h * .3, { fam: '"Courier New", monospace', weight: 700, color: '#3a2a1a', ls: .25 });
        text(ctx, T.title, cx, hx(r, .62), { size: r.h * .24, fam: 'Caveat, cursive', weight: 700, color: '#c0563b', maxW: r.w * .55 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, T.footer, cx, hx(r, .27), { size: 52 * k, fam: 'Caveat, cursive', weight: 700, color: '#3a2a1a', maxW: r.w * .8 });
        arrowDoodle(ctx, r.x + r.w * .14, hx(r, .62), r.x + r.w * .3, hx(r, .45), '#c0563b', 4 * k);
        text(ctx, T.hashtag, cx, hx(r, .58), { size: 28 * k, fam: 'Caveat, cursive', weight: 700, color: '#c0563b', maxW: r.w * .6 });
        text(ctx, T.date.toUpperCase(), cx, hx(r, .84), { size: 20 * k, fam: '"Courier New", monospace', weight: 700, color: '#6b5a48', ls: .1, maxW: r.w * .85 });
      } },

    { id: 'noir', name: 'Aesthetic Hitam', radius: 22,
      bg(ctx) {
        ctx.fillStyle = '#0b0b0b'; ctx.fillRect(0, 0, W, H);
        const r = PB.rng(8); for (let i = 0; i < 70; i++) { ctx.fillStyle = `rgba(255,255,255,${.2 + r() * .5})`; ctx.beginPath(); ctx.arc(r() * W, r() * H, 1 + r() * 2.5, 0, 7); ctx.fill(); }
      },
      under(ctx, s) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; rr(ctx, s.x - 12, s.y - 12, s.w + 24, s.h + 24, 32); ctx.stroke(); },
      stickers(ctx, s, i) {
        const b = Math.min(s.w, s.h);
        sparkle(ctx, s.x - b * .01, s.y + b * .01, b * .08, '#fff');
        sparkle(ctx, s.x + b * .1, s.y - b * .05, b * .04, '#fff');
        starShape(ctx, s.x + s.w, s.y + s.h, b * .065, '#0b0b0b', '#fff', .3);
        if (i % 2) sparkle(ctx, s.x + s.w + b * .01, s.y + b * .13, b * .05, '#ff7a18');
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .2), r.w * .4, r.h * .2, { weight: 700, color: '#ff7a18', ls: .4, logoScale: 1.35 });
        text(ctx, (T.title || '').toUpperCase(), cx, hx(r, .66), { size: r.h * .58, fam: '"Bebas Neue", sans-serif', weight: 400, color: '#fff', ls: .06, maxW: r.w * .86 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, T.footer, cx, hx(r, .27), { size: 36 * k, weight: 600, color: '#fff', maxW: r.w * .86 });
        text(ctx, '✦  ' + ymd() + '  ✦', cx, hx(r, .55), { size: 30 * k, fam: '"Space Grotesk", sans-serif', weight: 700, color: '#fff', ls: .1, maxW: r.w * .86 });
        text(ctx, T.hashtag, cx, hx(r, .8), { size: 24 * k, color: '#ff9d57', weight: 600, maxW: r.w * .8 });
      } },

    { id: 'love', name: 'Love Story', radius: 26,
      bg(ctx) {
        const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ff4d6d'); g.addColorStop(1, '#c9184a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        const r = PB.rng(14); for (let i = 0; i < 40; i++) heartSticker(ctx, r() * W, r() * H, 20 + r() * 50, `rgba(255,255,255,${(.08 + r() * .15).toFixed(2)})`, null, (r() - .5) * .8);
      },
      under(ctx, s) { shadowOn(ctx, 'rgba(80,0,20,.35)', 30, 12); ctx.fillStyle = '#fff'; rr(ctx, s.x - 14, s.y - 14, s.w + 28, s.h + 28, 36); ctx.fill(); shadowOff(ctx); },
      stickers(ctx, s, i) {
        const b = Math.min(s.w, s.h);
        heartSticker(ctx, s.x + s.w - b * .04, s.y + b * .04, b * .17, '#ff2e63', '#fff', .25);
        heartSticker(ctx, s.x + s.w - b * .18, s.y - b * .03, b * .085, '#ffb3c6', '#fff', -.2);
        text(ctx, 'xoxo', s.x + b * .14, s.y + s.h - b * .07, { size: b * .1, fam: 'Pacifico, cursive', weight: 400, color: '#ff2e63', stroke: '#fff', strokeW: b * .025 });
      },
      header(ctx, r, T) {
        const cx = r.x + r.w / 2;
        brand(ctx, T, cx, hx(r, .34), r.w * .55, r.h * .38, { fam: '"Playfair Display", serif', weight: 800, color: '#fff', ls: .2 });
        text(ctx, T.title, cx, hx(r, .78), { size: r.h * .3, fam: 'Pacifico, cursive', weight: 400, color: '#ffe0e8', maxW: r.w * .85 });
      },
      footer(ctx, r, T) {
        const cx = r.x + r.w / 2, k = fk(r);
        text(ctx, T.footer, cx, hx(r, .27), { size: 44 * k, fam: 'Pacifico, cursive', weight: 400, color: '#fff', maxW: r.w * .86 });
        if (T.hashtag) pill(ctx, T.hashtag, cx, hx(r, .57), { size: 26 * k, bg: '#fff', color: '#c9184a', maxW: r.w * .8 });
        text(ctx, T.date, cx, hx(r, .84), { size: 22 * k, color: '#ffd6e0', weight: 600, ls: .08, maxW: r.w * .8 });
      } }
  ];
  THEMES.unshift(...CUTE);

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

  function heartPath(ctx, x, y, w, h) {
    const cx = x + w / 2;
    ctx.beginPath();
    ctx.moveTo(cx, y + h * .27);
    ctx.bezierCurveTo(cx - w * .04, y - h * .02, x - w * .02, y + h * .02, x, y + h * .3);
    ctx.bezierCurveTo(x + w * .01, y + h * .58, cx - w * .14, y + h * .78, cx, y + h);
    ctx.bezierCurveTo(cx + w * .14, y + h * .78, x + w * .99, y + h * .58, x + w, y + h * .3);
    ctx.bezierCurveTo(x + w * 1.02, y + h * .02, cx + w * .04, y - h * .02, cx, y + h * .27);
    ctx.closePath();
  }
  function slotPath(ctx, s, radius, grow) {
    const g = grow || 0;
    if (s.shape === 'heart') heartPath(ctx, s.x - g, s.y - g, s.w + g * 2, s.h + g * 2);
    else rr(ctx, s.x - g, s.y - g, s.w + g * 2, s.h + g * 2, radius + (radius ? g : 0));
  }

  const fCache = new WeakMap();
  function drawCover(ctx, img, s, radius, filterCss) {
    const PB = window.PB;
    const iw = img.width, ih = img.height, sc = Math.max(s.w / iw, s.h / ih);
    const sw = s.w / sc, sh = s.h / sc, sx = (iw - sw) / 2, sy = (ih - sh) / 2;
    ctx.save(); slotPath(ctx, s, radius); ctx.clip();
    if (filterCss && typeof filterCss === 'object' && filterCss.id !== 'normal' && PB.filterImage) {
      // filter piksel hanya pada potongan seukuran slot di hasil (jauh lebih ringan dari foto penuh; jalan di Safari)
      const t = ctx.getTransform ? ctx.getTransform() : { a: 1 }, k = Math.abs(t.a) || 1;
      const pw = Math.max(1, Math.round(Math.min(sw, s.w * k))), ph = Math.max(1, Math.round(pw * s.h / s.w));
      const key = filterCss.id + ':' + filterCss.k + ':' + pw + 'x' + ph, hit = fCache.get(img);
      let out = hit && hit.key === key ? hit.c : null;
      if (!out) {
        const crop = document.createElement('canvas'); crop.width = pw; crop.height = ph;
        const cx = crop.getContext('2d'); cx.imageSmoothingQuality = 'high';
        cx.drawImage(img, sx, sy, sw, sh, 0, 0, pw, ph);
        out = PB.filterImage(crop, filterCss.id, filterCss.k);
        fCache.set(img, { key, c: out });
      }
      ctx.drawImage(out, s.x, s.y, s.w, s.h);
    } else {
      if (typeof filterCss === 'string' && filterCss !== 'none') ctx.filter = filterCss;
      ctx.drawImage(img, sx, sy, sw, sh, s.x, s.y, s.w, s.h);
    }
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
    W = L.cw || 1200; H = L.ch || 1800;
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
        const tilt = T.tilt ? T.tilt(s.shot, L) : 0;
        ctx.save();
        if (tilt) { const cx = s.x + s.w / 2, cy = s.y + s.h / 2; ctx.translate(cx, cy); ctx.rotate(tilt); ctx.translate(-cx, -cy); }
        if (s.shape) { // bingkai bentuk khusus (hati)
          shadowOn(ctx, 'rgba(0,0,0,.28)', 40, 14);
          ctx.fillStyle = T.shapeBorder || '#fff'; slotPath(ctx, s, 0, 22); ctx.fill(); shadowOff(ctx);
        } else if (T.under) T.under(ctx, s);
        drawCover(ctx, img, s, T.radius, opts.filter);
        if (!s.shape && T.over) T.over(ctx, s, s.shot, tx);
        ctx.restore();
        if (T.stickers) T.stickers(ctx, s, s.shot, L);
      });
      T.header(ctx, p.header, tx);
      T.footer(ctx, p.footer, tx);
    });
    if (L.panels.length > 1) { // garis potong strip
      ctx.save(); ctx.strokeStyle = 'rgba(128,128,128,.35)'; ctx.lineWidth = 2; ctx.setLineDash([10, 10]);
      ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke(); ctx.restore();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return canvas;
  }

  const FONT_LIST = ['800 40px Poppins', '600 40px Poppins', 'italic 600 40px "Playfair Display"', '800 40px "Playfair Display"', '700 40px Caveat',
    '700 40px "Space Grotesk"', '500 40px "Space Grotesk"', '400 40px "Bebas Neue"', '800 40px Orbitron', '600 40px Orbitron', '700 40px Fredoka', '400 40px Pacifico', '400 40px "Great Vibes"', '700 40px "Dancing Script"', 'italic 600 40px "Cormorant Garamond"', '600 40px "Cormorant Garamond"'];
  function fontsReady() {
    if (!document.fonts) return Promise.resolve();
    return Promise.race([Promise.all(FONT_LIST.map(f => document.fonts.load(f).catch(() => null))), new Promise(r => setTimeout(r, 4000))]);
  }

  // Kategori template (filter di layar pilih template)
  const CATS = { korea: 'tren', doodle: 'tren', coquette: 'tren', y2k: 'tren', scrapbook: 'tren', love: 'tren', noir: 'elegan',
    'els-orange': 'elegan', minimal: 'elegan', luxe: 'elegan', film: 'elegan', neon: 'seru', pastel: 'seru', party: 'seru', tech: 'tech', xmas: 'tahunbaru' };
  THEMES.forEach(t => { if (!t.cat) t.cat = CATS[t.id] || 'seru'; });

  // Toolkit untuk file template tambahan (themes-extra.js)
  const TK = { rr, setFont, text, pill, brand, goldGrad, star, snowflake, shadowOn, shadowOff, hx, kw, fk, sparkle, chromeSparkle,
    heartSticker, starShape, squiggle, crown, smiley, tape, bow, label, arrowDoodle, dotGrid, polka, ymd };
  Object.defineProperty(TK, 'W', { get: () => W }); Object.defineProperty(TK, 'H', { get: () => H });

  Object.assign(window.PB, { W, H, LAYOUTS, THEMES, compose, fontsReady, TK });
})();
