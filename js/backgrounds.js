/* Latar belakang virtual (digambar prosedural, tanpa aset eksternal) + filter foto */
(function () {
  function rng(seed) { // mulberry32: acak tapi selalu sama untuk seed yang sama
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function radial(ctx, w, h, cx, cy, r, stops) {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
  function linear(ctx, x0, y0, x1, y1, stops, w, h) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
  function bokeh(ctx, w, h, seed, n, colors, minR, maxR, alpha) {
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = r() * h, rad = (minR + r() * (maxR - minR)) * Math.min(w, h);
      const c = colors[Math.floor(r() * colors.length)];
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, c.replace('A', (alpha * (0.5 + r() * 0.5)).toFixed(2)));
      g.addColorStop(0.7, c.replace('A', (alpha * 0.35).toFixed(2)));
      g.addColorStop(1, c.replace('A', '0'));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
    }
  }

  const BACKGROUNDS = [
    { id: 'none', name: 'Asli' },
    { id: 'blur', name: 'Blur Latar' },
    { id: 'studio-orange', name: 'Studio Oranye', draw(ctx, w, h) {
      radial(ctx, w, h, w * .5, h * .42, Math.max(w, h) * .75, [[0, '#ffd6a8'], [.45, '#ff9a4d'], [1, '#b3460c']]);
    } },
    { id: 'studio-white', name: 'Studio Putih', draw(ctx, w, h) {
      radial(ctx, w, h, w * .5, h * .4, Math.max(w, h) * .8, [[0, '#ffffff'], [.6, '#eceae7'], [1, '#bdb8b2']]);
    } },
    { id: 'studio-dark', name: 'Studio Gelap', draw(ctx, w, h) {
      radial(ctx, w, h, w * .5, h * .45, Math.max(w, h) * .7, [[0, '#4a4f5c'], [.5, '#262a33'], [1, '#08090c']]);
    } },
    { id: 'bokeh', name: 'Bokeh Lampu', draw(ctx, w, h) {
      linear(ctx, 0, 0, w, h, [[0, '#1b1030'], [1, '#3a1d12']], w, h);
      bokeh(ctx, w, h, 7, 70, ['rgba(255,190,90,A)', 'rgba(255,120,60,A)', 'rgba(255,230,170,A)', 'rgba(255,90,140,A)'], .02, .09, .55);
    } },
    { id: 'synth', name: 'Neon Retro', draw(ctx, w, h) {
      linear(ctx, 0, 0, 0, h, [[0, '#120428'], [.5, '#5b1666'], [.62, '#ff4f8b'], [.63, '#14052b'], [1, '#14052b']], w, h);
      const sunR = Math.min(w, h) * .26, cx = w / 2, cy = h * .5;
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, sunR, Math.PI, 0); ctx.closePath(); ctx.clip();
      linear(ctx, 0, cy - sunR, 0, cy, [[0, '#ffe66b'], [1, '#ff4f8b']], w, h);
      ctx.fillStyle = '#5b1666';
      for (let i = 0; i < 6; i++) { const y = cy - sunR * .45 + i * sunR * .09; ctx.fillRect(cx - sunR, y, sunR * 2, sunR * .018 * (i + 1)); }
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,79,200,.8)'; ctx.lineWidth = Math.max(1, w / 500);
      const hy = h * .625;
      for (let i = 0; i < 14; i++) { const t = i / 13; const y = hy + Math.pow(t, 2.2) * (h - hy); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      for (let i = -12; i <= 12; i++) { ctx.beginPath(); ctx.moveTo(cx + i * w * .02, hy); ctx.lineTo(cx + i * w * .22, h); ctx.stroke(); }
    } },
    { id: 'sunset', name: 'Langit Senja', draw(ctx, w, h) {
      linear(ctx, 0, 0, 0, h, [[0, '#2b4a8b'], [.45, '#f08a5d'], [.7, '#ffcf87'], [1, '#f6a46a']], w, h);
      radial(ctx, w, h, w * .7, h * .62, Math.min(w, h) * .35, [[0, 'rgba(255,250,220,.95)'], [.25, 'rgba(255,220,150,.6)'], [1, 'rgba(255,200,120,0)']]);
      const r = rng(3); ctx.fillStyle = 'rgba(255,255,255,.18)';
      for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h * .45, s = (0.06 + r() * .08) * w;
        ctx.beginPath(); ctx.ellipse(x, y, s * 1.8, s * .35, 0, 0, Math.PI * 2); ctx.fill(); }
    } },
    { id: 'pastel', name: 'Pastel Mesh', draw(ctx, w, h) {
      ctx.fillStyle = '#fde2f3'; ctx.fillRect(0, 0, w, h);
      [[.15, .2, '#c9b6ff'], [.85, .15, '#ffd1dc'], [.2, .85, '#b8f2e6'], [.85, .8, '#ffe5b4'], [.5, .5, '#f7c6ff']].forEach(([x, y, c]) => {
        const g = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, Math.max(w, h) * .55);
        g.addColorStop(0, c); g.addColorStop(1, c + '00'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      });
    } },
    { id: 'aurora', name: 'Aurora', draw(ctx, w, h) {
      linear(ctx, 0, 0, 0, h, [[0, '#020617'], [1, '#0b1b3a']], w, h);
      const r = rng(11);
      for (let i = 0; i < 90; i++) { ctx.fillStyle = `rgba(255,255,255,${.3 + r() * .6})`; ctx.fillRect(r() * w, r() * h * .7, 1 + r() * w / 700, 1 + r() * w / 700); }
      ctx.globalCompositeOperation = 'lighter';
      [['rgba(40,255,170,', .35], ['rgba(80,140,255,', .5], ['rgba(190,90,255,', .62]].forEach(([c, base], k) => {
        for (let j = 0; j < 3; j++) {
          ctx.beginPath(); ctx.moveTo(0, h);
          for (let x = 0; x <= w; x += w / 40) ctx.lineTo(x, h * base + Math.sin(x / w * 6 + k * 2 + j) * h * .08 - j * h * .04);
          ctx.lineTo(w, h); ctx.closePath();
          const g = ctx.createLinearGradient(0, h * (base - .2), 0, h); g.addColorStop(0, c + '0)'); g.addColorStop(.3, c + '.35)'); g.addColorStop(1, c + '0)');
          ctx.fillStyle = g; ctx.fill();
        }
      });
      ctx.globalCompositeOperation = 'source-over';
    } },
    { id: 'tech', name: 'Tech Lab', draw(ctx, w, h) {
      linear(ctx, 0, 0, w, h, [[0, '#06132b'], [1, '#0d3b66']], w, h);
      const r = rng(5), s = w / 24; ctx.strokeStyle = 'rgba(80,200,255,.12)'; ctx.lineWidth = Math.max(1, w / 900);
      for (let x = 0; x < w; x += s) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += s) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(80,220,255,.6)'; ctx.fillStyle = 'rgba(120,240,255,.9)';
      for (let i = 0; i < 26; i++) {
        let x = Math.round(r() * 24) * s, y = Math.round(r() * 24) * s; ctx.beginPath(); ctx.moveTo(x, y);
        for (let k = 0; k < 3; k++) { if (r() > .5) x += (r() > .5 ? 1 : -1) * s * (1 + Math.floor(r() * 3)); else y += (r() > .5 ? 1 : -1) * s * (1 + Math.floor(r() * 3)); ctx.lineTo(x, y); }
        ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, s * .12, 0, Math.PI * 2); ctx.fill();
      }
      radial(ctx, w, h, w / 2, h / 2, Math.max(w, h) * .6, [[0, 'rgba(0,180,255,.18)'], [1, 'rgba(0,0,0,0)']]);
    } },
    { id: 'snow', name: 'Malam Natal', draw(ctx, w, h) {
      linear(ctx, 0, 0, 0, h, [[0, '#0a1f44'], [.7, '#1d4e89'], [1, '#e8f1ff']], w, h);
      bokeh(ctx, w, h, 21, 30, ['rgba(255,214,120,A)', 'rgba(255,90,90,A)', 'rgba(120,255,170,A)'], .015, .05, .5);
      const r = rng(9); ctx.fillStyle = '#fff';
      for (let i = 0; i < 160; i++) { ctx.globalAlpha = .4 + r() * .6; ctx.beginPath(); ctx.arc(r() * w, r() * h, (1 + r() * 3) * w / 1000, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    } }
  ];

  const cache = new Map();
  /* Mengembalikan canvas latar ukuran w×h (di-cache) */
  function getBackgroundCanvas(bg, w, h) {
    const key = bg.id + '@' + w + 'x' + h;
    if (cache.has(key)) return cache.get(key);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    if (bg.img) { // latar kustom: cover
      const s = Math.max(w / bg.img.width, h / bg.img.height);
      const iw = bg.img.width * s, ih = bg.img.height * s;
      ctx.drawImage(bg.img, (w - iw) / 2, (h - ih) / 2, iw, ih);
    } else if (bg.draw) bg.draw(ctx, w, h);
    if (cache.size > 24) cache.delete(cache.keys().next().value);
    cache.set(key, c);
    return c;
  }
  function clearBgCache(id) { [...cache.keys()].forEach(k => { if (!id || k.startsWith(id + '@')) cache.delete(k); }); }

  const FILTERS = [
    { id: 'normal', name: 'Normal', css: 'none' },
    { id: 'bright', name: 'Cerah', css: 'brightness(1.08) contrast(1.06) saturate(1.12)' },
    { id: 'bw', name: 'Hitam Putih', css: 'grayscale(1) contrast(1.15) brightness(1.03)' },
    { id: 'warm', name: 'Hangat', css: 'sepia(.22) saturate(1.25) brightness(1.04)' },
    { id: 'cool', name: 'Sejuk', css: 'saturate(1.05) hue-rotate(-12deg) brightness(1.05) contrast(1.02)' },
    { id: 'vintage', name: 'Vintage', css: 'sepia(.45) contrast(.92) brightness(1.06) saturate(.85)' },
    { id: 'drama', name: 'Dramatis', css: 'contrast(1.3) saturate(1.2) brightness(.97)' },
    { id: 'soft', name: 'Lembut', css: 'brightness(1.1) contrast(.9) saturate(.95)' }
  ];

  Object.assign(window.PB, { rng, BACKGROUNDS, getBackgroundCanvas, clearBgCache, FILTERS });
})();
