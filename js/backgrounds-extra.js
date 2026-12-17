/* Latar belakang tambahan (prosedural, Canvas 2D) - dimuat setelah backgrounds.js */
(function () {
  const PB = window.PB;
  if (!PB || !PB.BACKGROUNDS) return;
  const rng = PB.rng;
  const TAU = Math.PI * 2;

  function fillLin(ctx, w, h, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(s => g.addColorStop(s[0], s[1]));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
  function fillRad(ctx, w, h, cx, cy, r, stops) {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, r));
    stops.forEach(s => g.addColorStop(s[0], s[1]));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
  function glow(ctx, x, y, r, rgb, a) { // titik cahaya lembut
    const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, r));
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
    g.addColorStop(.4, 'rgba(' + rgb + ',' + (a * .3).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  function vignette(ctx, w, h, a) {
    fillRad(ctx, w, h, w / 2, h * .5, Math.hypot(w, h) * .6, [[0, 'rgba(0,0,0,0)'], [.6, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,' + a + ')']]);
  }
  function grain(ctx, w, h, seed, a) {
    const r = rng(seed), n = Math.min(5000, Math.round(w * h / 400)), s = Math.max(1, w / 900);
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = r() > .5 ? 'rgba(255,255,255,' + a + ')' : 'rgba(0,0,0,' + a + ')';
      ctx.fillRect(r() * w, r() * h, s, s);
    }
  }
  function bokehSet(ctx, w, h, seed, n, rgbs, minR, maxR, alpha) {
    const r = rng(seed), m = Math.min(w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const rad = (minR + r() * (maxR - minR)) * m;
      glow(ctx, r() * w, r() * h, rad, rgbs[Math.floor(r() * rgbs.length)], (alpha * (.4 + r() * .6)).toFixed(3));
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  function star4(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
  }

  /* Latar kertas seamless dengan lantai melengkung */
  function studio(id, name, c0, c1, c2, f0, f1) {
    return { id, name, cat: 'studio', draw(ctx, w, h) {
      fillLin(ctx, w, h, 0, 0, 0, h, [[0, c2], [.45, c1], [.66, c1], [.8, f0], [1, f1]]);
      fillRad(ctx, w, h, w * .5, h * .38, Math.max(w, h) * .7, [[0, c0 + 'cc'], [.5, c0 + '44'], [1, c0 + '00']]);
      fillLin(ctx, w, h, 0, h * .6, 0, h * .85, [[0, 'rgba(255,255,255,0)'], [.5, 'rgba(255,255,255,.10)'], [1, 'rgba(0,0,0,.05)']]);
      vignette(ctx, w, h, .28); grain(ctx, w, h, 101, .035);
    } };
  }

  const list = [
    studio('studio-cream', 'Studio Krem', '#fff4e2', '#e8d5b9', '#cdb591', '#d9c3a2', '#bda482'),
    studio('studio-sage', 'Studio Sage', '#eef3e6', '#b9c8a8', '#8fa383', '#a4b594', '#869878'),
    studio('studio-sky', 'Studio Biru', '#f1f8ff', '#bcd6ee', '#8fb4d6', '#a9c7e3', '#86a9ca'),

    { id: 'cloud-dream', name: 'Awan Pastel', cat: 'estetik', draw(ctx, w, h) {
      fillLin(ctx, w, h, 0, 0, 0, h, [[0, '#a9c9ff'], [.45, '#e2d3ff'], [.75, '#ffd6e8'], [1, '#fff0d9']]);
      const r = rng(21), m = Math.min(w, h);
      for (let i = 0; i < 9; i++) {
        const cx = r() * w, cy = h * (.08 + r() * .85), s = m * (.12 + r() * .14);
        const a = (.45 + r() * .35).toFixed(2);
        for (let k = 0; k < 7; k++) {
          const px = cx + (k - 3) * s * .55, py = cy + (Math.abs(k - 3) * .12 - r() * .35) * s, pr = s * (.55 + r() * .4);
          const g = ctx.createRadialGradient(px, py, 0, px, py, pr);
          g.addColorStop(0, 'rgba(255,255,255,' + a + ')'); g.addColorStop(.6, 'rgba(255,255,255,' + (a * .5).toFixed(2) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
        }
      }
      fillRad(ctx, w, h, w * .5, h * .2, Math.max(w, h) * .6, [[0, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]);
      grain(ctx, w, h, 22, .025);
    } },

    { id: 'retro-wave', name: 'Retro 70an', cat: 'estetik', draw(ctx, w, h) {
      const cols = ['#f4e3c1', '#f2b441', '#e8832a', '#c2491d', '#7a2e17', '#4a2a1c'];
      ctx.fillStyle = cols[0]; ctx.fillRect(0, 0, w, h);
      const n = 9;
      for (let i = 0; i < n; i++) { // dari atas ke bawah, tiap pita menimpa bagian bawah
        const base = h * (.08 + i * .105), amp = h * (.03 + .008 * i), ph = i * .9, k = (3 + (i % 3) * .6) / w * TAU;
        ctx.beginPath(); ctx.moveTo(0, h);
        for (let x = 0; x <= w + w / 60; x += w / 60) ctx.lineTo(x, base + Math.sin(x * k + ph) * amp);
        ctx.lineTo(w, h); ctx.closePath();
        ctx.fillStyle = cols[(i + 1) % cols.length]; ctx.fill();
      }
      fillRad(ctx, w, h, w / 2, h * .45, Math.max(w, h) * .6, [[0, 'rgba(255,240,210,.18)'], [1, 'rgba(255,240,210,0)']]);
      vignette(ctx, w, h, .25); grain(ctx, w, h, 31, .05);
    } },

    { id: 'checker', name: 'Kotak Retro', cat: 'estetik', draw(ctx, w, h) {
      const c = Math.max(w, h) / 9;
      ctx.fillStyle = '#ffe3ec'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#c9e6ff';
      for (let y = 0; y * c < h; y++) for (let x = 0; x * c < w; x++) if ((x + y) % 2 === 0) ctx.fillRect(x * c, y * c, c + 1, c + 1);
      fillRad(ctx, w, h, w / 2, h * .45, Math.max(w, h) * .65, [[0, 'rgba(255,255,255,.55)'], [.6, 'rgba(255,255,255,.15)'], [1, 'rgba(255,170,200,.25)']]);
      vignette(ctx, w, h, .18); grain(ctx, w, h, 41, .04);
    } },

    { id: 'fairy-lights', name: 'Lampu Tumblr', cat: 'estetik', draw(ctx, w, h) {
      fillLin(ctx, w, h, 0, 0, w, h, [[0, '#1c1209'], [.5, '#2a1a10'], [1, '#120c08']]);
      bokehSet(ctx, w, h, 51, 40, ['255,190,100', '255,150,70', '255,225,160'], .02, .07, .35);
      const r = rng(52), ctxL = 'lighter';
      for (let s = 0; s < 4; s++) {
        const y0 = h * (.04 + s * .08 + r() * .03), sag = h * (.07 + r() * .05), x1 = w * (.9 + r() * .1);
        ctx.strokeStyle = 'rgba(60,45,30,.9)'; ctx.lineWidth = Math.max(1, w / 700);
        ctx.beginPath();
        const pts = [], N = 12 + s * 2;
        for (let i = 0; i <= N; i++) {
          const t = i / N, x = -w * .05 + t * (x1 + w * .05), y = y0 + sag * 4 * t * (1 - t) + t * h * .02 * (s % 2 ? 1 : -1);
          pts.push([x, y]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
        ctx.globalCompositeOperation = ctxL;
        pts.forEach((p, i) => {
          if (i % 1 || i === 0) return;
          const rad = Math.min(w, h) * (.035 + r() * .02);
          glow(ctx, p[0], p[1] + rad * .35, rad * 1.6, '255,190,90', .55);
          glow(ctx, p[0], p[1] + rad * .35, rad * .35, '255,245,210', .95);
        });
        ctx.globalCompositeOperation = 'source-over';
      }
      fillRad(ctx, w, h, w / 2, h * .62, Math.max(w, h) * .55, [[0, 'rgba(255,170,80,.14)'], [1, 'rgba(255,170,80,0)']]);
      vignette(ctx, w, h, .4); grain(ctx, w, h, 53, .03);
    } },

    { id: 'sakura', name: 'Sakura', cat: 'estetik', draw(ctx, w, h) {
      fillLin(ctx, w, h, 0, 0, w * .4, h, [[0, '#ffe3ee'], [.5, '#ffc6d9'], [1, '#f7a8c4']]);
      fillRad(ctx, w, h, w * .5, h * .35, Math.max(w, h) * .6, [[0, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]);
      const r = rng(61), m = Math.min(w, h);
      // Ranting sakura di sudut atas
      const branch = (x0, y0, dir) => {
        const rb = rng(dir > 0 ? 64 : 65);
        const seg = (x, y, ang, len, lw, depth) => {
          const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
          ctx.strokeStyle = '#5b3a3f'; ctx.lineWidth = lw; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo((x + x2) / 2 + dir * len * .1, (y + y2) / 2 - len * .08, x2, y2); ctx.stroke();
          if (depth < 3) {
            seg(x2, y2, ang + (.25 + rb() * .35) * dir, len * (.62 + rb() * .12), lw * .62, depth + 1);
            seg(x2, y2, ang - (.15 + rb() * .45) * dir, len * (.55 + rb() * .12), lw * .58, depth + 1);
          }
          const n = depth < 1 ? 2 : 5;
          for (let k = 0; k < n; k++) {
            const t = rb(), bx = x + (x2 - x) * t + (rb() - .5) * m * .03, by = y + (y2 - y) * t + (rb() - .5) * m * .03, bs = m * (.011 + rb() * .012);
            for (let p = 0; p < 5; p++) {
              const a = p / 5 * TAU + rb() * .3;
              ctx.fillStyle = p % 2 ? '#ffd1e1' : '#ffb3cc';
              ctx.beginPath(); ctx.ellipse(bx + Math.cos(a) * bs * .7, by + Math.sin(a) * bs * .7, bs * .62, bs * .42, a, 0, TAU); ctx.fill();
            }
            ctx.fillStyle = '#e0587f'; ctx.beginPath(); ctx.arc(bx, by, bs * .25, 0, TAU); ctx.fill();
          }
        };
        seg(x0, y0, dir > 0 ? .35 : Math.PI - .35, m * .26, m * .022, 0);
      };
      ctx.save(); ctx.shadowColor = 'rgba(120,40,70,.25)'; ctx.shadowBlur = m * .015; ctx.shadowOffsetY = m * .006;
      branch(-m * .02, h * .06, 1); branch(w + m * .02, h * .02, -1);
      ctx.restore();
      for (let i = 0; i < 70; i++) {
        const x = r() * w, y = r() * h, s = m * (.012 + r() * .022), a = r() * TAU;
        const edge = Math.abs(x / w - .5) > .25 || y < h * .3 ? 1 : .55;
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        ctx.globalAlpha = (.5 + r() * .45) * edge;
        const g = ctx.createLinearGradient(0, -s, 0, s);
        g.addColorStop(0, '#fff2f7'); g.addColorStop(1, r() > .5 ? '#ff9fc0' : '#ffb8d0');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(0, s);
        ctx.bezierCurveTo(s * 1.1, s * .2, s * .7, -s, s * .15, -s * .85);
        ctx.lineTo(0, -s * .6); ctx.lineTo(-s * .15, -s * .85);
        ctx.bezierCurveTo(-s * .7, -s, -s * 1.1, s * .2, 0, s);
        ctx.fill(); ctx.restore();
      }
      ctx.globalAlpha = 1;
      bokehSet(ctx, w, h, 62, 14, ['255,255,255', '255,220,235'], .03, .08, .25);
      vignette(ctx, w, h, .12); grain(ctx, w, h, 63, .025);
    } },

    { id: 'matrix', name: 'Kode Matrix', cat: 'tech', draw(ctx, w, h) {
      ctx.fillStyle = '#010a05'; ctx.fillRect(0, 0, w, h);
      const r = rng(71), fs = Math.max(10, Math.round(w / 48)), cols = Math.ceil(w / fs), chars = '01<>/{}[]=+*#$%&ABCDEFXYZ789';
      ctx.font = fs + 'px monospace'; ctx.textBaseline = 'top';
      for (let c = 0; c < cols; c++) {
        const len = 6 + Math.floor(r() * 18), top = Math.floor(r() * (h / fs + len)) - len;
        for (let i = 0; i < len; i++) {
          const y = (top + i) * fs; if (y < -fs || y > h) { r(); continue; }
          const t = i / len, ch = chars[Math.floor(r() * chars.length)];
          ctx.fillStyle = i === len - 1 ? 'rgba(210,255,225,.95)' : 'rgba(40,255,120,' + (.08 + t * .6).toFixed(2) + ')';
          ctx.fillText(ch, c * fs, y);
        }
      }
      fillRad(ctx, w, h, w / 2, h * .55, Math.max(w, h) * .5, [[0, 'rgba(0,15,6,.55)'], [1, 'rgba(0,15,6,0)']]);
      fillRad(ctx, w, h, w / 2, h * .1, Math.max(w, h) * .6, [[0, 'rgba(30,255,120,.14)'], [1, 'rgba(30,255,120,0)']]);
      vignette(ctx, w, h, .5);
    } },

    { id: 'server-room', name: 'Ruang Server', cat: 'tech', draw(ctx, w, h) {
      const vx = w / 2, vy = h * .46, W = w * .62, Ht = h * .62, Hb = h * .55;
      fillRad(ctx, w, h, vx, vy, Math.max(w, h) * .6, [[0, '#1f4f7a'], [.35, '#0b1d33'], [1, '#040a14']]);
      const r = rng(81), N = 12, sc = i => 1 / (1 + i * .38);
      for (let i = N - 1; i >= 0; i--) {
        const a = sc(i), b = sc(i + 1);
        [-1, 1].forEach(sd => {
          const X0 = vx + sd * W * a, X1 = vx + sd * W * b;
          ctx.beginPath();
          ctx.moveTo(X0, vy - Ht * a); ctx.lineTo(X1, vy - Ht * b); ctx.lineTo(X1, vy + Hb * b); ctx.lineTo(X0, vy + Hb * a); ctx.closePath();
          ctx.fillStyle = i % 2 ? 'rgba(14,34,58,1)' : 'rgba(9,24,44,1)'; ctx.fill();
          ctx.strokeStyle = 'rgba(70,170,255,.35)'; ctx.lineWidth = Math.max(1, w / 800 * a); ctx.stroke();
          const rows = 9;
          for (let k = 0; k < rows; k++) {
            const u = (k + .5) / rows, ya = vy - Ht * a + (Ht + Hb) * a * u, yb = vy - Ht * b + (Ht + Hb) * b * u;
            ctx.strokeStyle = 'rgba(40,110,170,.4)'; ctx.lineWidth = Math.max(1, w / 1200);
            ctx.beginPath(); ctx.moveTo(X0, ya); ctx.lineTo(X1, yb); ctx.stroke();
            for (let d = 0; d < 3; d++) {
              const t = .2 + d * .25, x = X0 + (X1 - X0) * t, y = ya + (yb - ya) * t, rad = Math.max(1, w * .004 * (a + b) / 2);
              const on = r(), col = on > .75 ? '255,170,60' : on > .15 ? '60,220,255' : '70,140,255';
              if (on > .1) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, rad * 3.5, col, .6); ctx.globalCompositeOperation = 'source-over'; }
              ctx.fillStyle = 'rgb(' + col + ')'; ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
            }
          }
        });
      }
      fillLin(ctx, w, h, 0, vy + Hb * sc(N), 0, h, [[0, 'rgba(40,160,255,.0)'], [.4, 'rgba(40,160,255,.22)'], [1, 'rgba(20,80,160,.5)']]);
      fillRad(ctx, w, h, vx, vy, Math.min(w, h) * .3, [[0, 'rgba(120,220,255,.55)'], [1, 'rgba(120,220,255,0)']]);
      vignette(ctx, w, h, .45);
    } },

    { id: 'circuit', name: 'Papan Sirkuit', cat: 'tech', draw(ctx, w, h) {
      fillRad(ctx, w, h, w / 2, h * .45, Math.max(w, h) * .75, [[0, '#0f6b4a'], [.6, '#0a4a36'], [1, '#04271d']]);
      const r = rng(91), g = Math.max(12, w / 36), cx = Math.round(w / g), cy = Math.round(h / g), m = Math.min(w, h);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (let i = 0; i < 46; i++) {
        let x = Math.floor(r() * cx), y = Math.floor(r() * cy);
        const sx = x, sy = y; ctx.beginPath(); ctx.moveTo(x * g, y * g);
        let dir = Math.floor(r() * 4);
        for (let k = 0; k < 4; k++) {
          const L = 1 + Math.floor(r() * 5);
          x += [1, 0, -1, 0][dir] * L; y += [0, 1, 0, -1][dir] * L; ctx.lineTo(x * g, y * g);
          dir = (dir + (r() > .5 ? 1 : 3)) % 4;
        }
        ctx.strokeStyle = 'rgba(230,175,70,' + (.35 + r() * .4).toFixed(2) + ')'; ctx.lineWidth = Math.max(2, g * .16); ctx.stroke();
        [[sx, sy], [x, y]].forEach(p => {
          ctx.fillStyle = '#e8b04a'; ctx.beginPath(); ctx.arc(p[0] * g, p[1] * g, g * .22, 0, TAU); ctx.fill();
          ctx.fillStyle = '#0a4a36'; ctx.beginPath(); ctx.arc(p[0] * g, p[1] * g, g * .09, 0, TAU); ctx.fill();
        });
      }
      for (let i = 0; i < 5; i++) { // cip
        const x = r() * w * .9, y = r() * h * .9, cw = g * (2 + r() * 2), chh = g * (2 + r() * 2);
        ctx.fillStyle = '#10151a'; ctx.fillRect(x, y, cw, chh);
        ctx.fillStyle = '#d9a441';
        for (let p = 0; p < 6; p++) { ctx.fillRect(x - g * .25, y + (p + .3) * chh / 6, g * .25, chh / 14); ctx.fillRect(x + cw, y + (p + .3) * chh / 6, g * .25, chh / 14); }
        ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x + cw * .12, y + chh * .12, cw * .2, chh * .08);
      }
      fillRad(ctx, w, h, w / 2, h * .58, m * .6, [[0, 'rgba(6,60,44,.7)'], [.7, 'rgba(6,60,44,.3)'], [1, 'rgba(6,60,44,0)']]);
      vignette(ctx, w, h, .4);
    } },

    { id: 'hologram', name: 'Hologram', cat: 'tech', draw(ctx, w, h) {
      fillLin(ctx, w, h, 0, 0, 0, h, [[0, '#030a1c'], [.6, '#071a3a'], [1, '#0a2a52']]);
      const cx = w / 2, hy = h * .62, m = Math.min(w, h);
      ctx.strokeStyle = 'rgba(60,220,255,.35)'; ctx.lineWidth = Math.max(1, w / 900);
      for (let i = 0; i < 14; i++) { const y = hy + Math.pow(i / 13, 2) * (h - hy); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      for (let i = -14; i <= 14; i++) { ctx.beginPath(); ctx.moveTo(cx + i * w * .02, hy); ctx.lineTo(cx + i * w * .2, h); ctx.stroke(); }
      fillLin(ctx, w, h, 0, hy - h * .08, 0, hy + h * .02, [[0, 'rgba(60,200,255,0)'], [1, 'rgba(60,200,255,.25)']]);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) { // cincin
        const rr = m * (.28 + i * .12);
        ctx.strokeStyle = 'rgba(80,230,255,' + (.5 - i * .1).toFixed(2) + ')'; ctx.lineWidth = Math.max(1.5, m / 220);
        ctx.beginPath(); ctx.ellipse(cx, h * .5, rr * 1.15, rr * 1.15, 0, 0, TAU); ctx.stroke();
      }
      const arcs = [[.5, .3, 3.8, 5.2], [.62, .5, .3, 1.6], [.74, .5, 2.2, 3.3], [.86, .4, 5.4, 6.1]];
      arcs.forEach((a, i) => {
        ctx.strokeStyle = i % 2 ? 'rgba(120,255,230,.7)' : 'rgba(80,180,255,.8)'; ctx.lineWidth = Math.max(2, m / 110);
        ctx.beginPath(); ctx.arc(cx, h * .5, m * (.28 + i * .12) * 1.15 + m * .035, a[2], a[3]); ctx.stroke();
      });
      const r = rng(101);
      for (let i = 0; i < 60; i++) glow(ctx, r() * w, r() * h, m * (.004 + r() * .008), '120,240,255', .8);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < h; y += Math.max(3, h / 200)) ctx.fillRect(0, y, w, 1);
      fillRad(ctx, w, h, cx, h * .5, m * .6, [[0, 'rgba(0,120,200,.25)'], [1, 'rgba(0,120,200,0)']]);
      vignette(ctx, w, h, .4);
    } },

    { id: 'gaming-rgb', name: 'Gaming RGB', cat: 'tech', draw(ctx, w, h) {
      fillLin(ctx, w, h, 0, 0, w, h, [[0, '#07060f'], [1, '#0d0a1c']]);
      const m = Math.max(w, h);
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      const r = rng(111);
      for (let i = 0; i < 6; i++) {
        const x0 = r() * w * 1.2 - w * .1, y0 = -h * .1, ang = .55 + r() * .25, L = m * 1.5, x1 = x0 - Math.sin(ang) * L, y1 = y0 + Math.cos(ang) * L;
        for (let pass = 0; pass < 4; pass++) {
          const g = ctx.createLinearGradient(x0, y0, x1, y1);
          g.addColorStop(0, 'hsla(' + (300 + i * 20) + ',100%,60%,0)'); g.addColorStop(.35, 'hsla(' + (330 + i * 30) % 360 + ',100%,60%,.9)');
          g.addColorStop(.65, 'hsla(' + (190 + i * 20) % 360 + ',100%,60%,.9)'); g.addColorStop(1, 'hsla(' + (120 + i * 30) % 360 + ',100%,55%,0)');
          ctx.strokeStyle = g; ctx.globalAlpha = pass === 3 ? .9 : .1 + pass * .03;
          ctx.lineWidth = m * [.07, .04, .02, .004][pass]; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      fillRad(ctx, w, h, w / 2, h * .6, Math.min(w, h) * .55, [[0, 'rgba(7,6,15,.6)'], [1, 'rgba(7,6,15,0)']]);
      vignette(ctx, w, h, .5); grain(ctx, w, h, 112, .03);
    } },

    { id: 'fireworks', name: 'Kembang Api', cat: 'tahunbaru', draw(ctx, w, h) {
      fillLin(ctx, w, h, 0, 0, 0, h, [[0, '#04061a'], [.6, '#10163a'], [1, '#2a1d4a']]);
      const r = rng(121), m = Math.min(w, h);
      for (let i = 0; i < 70; i++) { ctx.fillStyle = 'rgba(255,255,255,' + (.2 + r() * .6).toFixed(2) + ')'; ctx.fillRect(r() * w, r() * h * .6, 1 + r() * w / 900, 1 + r() * w / 900); }
      const hues = [350, 45, 190, 280, 30, 140];
      const bursts = [[.2, .25, .2], [.8, .22, .22], [.5, .14, .17], [.12, .55, .13], [.9, .52, .14], [.66, .4, .1]];
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      bursts.forEach((b, bi) => {
        const cx = b[0] * w, cy = b[1] * h, R = b[2] * m * 1.6, hue = hues[bi % hues.length], n = 54;
        glow(ctx, cx, cy, R * .7, '255,220,170', .35);
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU + r() * .1, rr = R * (.75 + r() * .25), c = 'hsla(' + (hue + r() * 40 - 20) + ',100%,' + (60 + r() * 20) + '%,';
          const x0 = cx + Math.cos(a) * rr * .45, y0 = cy + Math.sin(a) * rr * .45, x1 = cx + Math.cos(a) * rr, y1 = cy + Math.sin(a) * rr + rr * .06;
          const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, c + '0)'); g.addColorStop(1, c + '.9)');
          ctx.strokeStyle = g; ctx.lineWidth = Math.max(1.5, m / 380); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
          glow(ctx, x1, y1, m * .012, '255,240,210', .8);
        }
      });
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#070a18'; ctx.beginPath(); ctx.moveTo(0, h);
      let x = 0, y = h * .9;
      ctx.lineTo(0, y);
      while (x < w) { const bw = w * (.03 + r() * .05); y = h * (.84 + r() * .09); ctx.lineTo(x, y); ctx.lineTo(x + bw, y); x += bw; }
      ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
      vignette(ctx, w, h, .3);
    } },

    { id: 'gold-confetti', name: 'Konfeti Emas', cat: 'tahunbaru', draw(ctx, w, h) {
      fillLin(ctx, w, h, 0, 0, 0, h, [[0, '#04050a'], [.55, '#0a1230'], [1, '#101c46']]);
      fillRad(ctx, w, h, w / 2, h * .45, Math.max(w, h) * .6, [[0, 'rgba(60,80,150,.3)'], [1, 'rgba(60,80,150,0)']]);
      const r = rng(131), m = Math.min(w, h), golds = ['#ffd978', '#f2b84a', '#fff1b8', '#d9972b', '#c9a24f'];
      ctx.lineCap = 'round';
      for (let i = 0; i < 7; i++) { // pita
        const x0 = r() * w, amp = w * (.03 + r() * .04), f = 2 + r() * 3;
        ctx.strokeStyle = golds[i % golds.length]; ctx.globalAlpha = .55; ctx.lineWidth = Math.max(2, m / 150);
        ctx.beginPath();
        for (let t = 0; t <= 1.001; t += .02) { const x = x0 + Math.sin(t * f * TAU + i) * amp, y = (i % 2 ? t : 1 - t) * h * (.4 + r() * 0 ) + (i % 2 ? 0 : h * .6) * 0; t ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < 170; i++) {
        const x = r() * w, y = r() * h, s = m * (.008 + r() * .014), center = Math.abs(x / w - .5) < .22 && y > h * .3;
        if (center && r() > .25) continue;
        ctx.save(); ctx.translate(x, y); ctx.rotate(r() * TAU); ctx.scale(1, .35 + r() * .65);
        ctx.fillStyle = golds[Math.floor(r() * golds.length)]; ctx.globalAlpha = .5 + r() * .5;
        ctx.fillRect(-s, -s * .6, s * 2, s * 1.2); ctx.restore();
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 22; i++) {
        const x = r() * w, y = r() * h, s = m * (.012 + r() * .03);
        glow(ctx, x, y, s * 2.2, '255,215,120', .4); ctx.fillStyle = 'rgba(255,240,200,.95)'; star4(ctx, x, y, s);
      }
      bokehSet(ctx, w, h, 132, 12, ['255,200,100'], .03, .07, .18);
      ctx.globalCompositeOperation = 'source-over';
      vignette(ctx, w, h, .4); grain(ctx, w, h, 133, .03);
    } },

    { id: 'city-night', name: 'Kota Malam', cat: 'kota', draw(ctx, w, h) {
      fillLin(ctx, w, h, 0, 0, 0, h, [[0, '#120d33'], [.4, '#4a2a74'], [.68, '#d9667f'], [.85, '#ffb27a'], [1, '#ffcf99']]);
      const r = rng(141), m = Math.min(w, h);
      for (let i = 0; i < 50; i++) { ctx.fillStyle = 'rgba(255,255,255,' + (.15 + r() * .5).toFixed(2) + ')'; ctx.fillRect(r() * w, r() * h * .4, 1 + r() * w / 900, 1 + r() * w / 900); }
      const layers = [['#3a2656', .5, .06, .17, .55], ['#1e1538', .62, .05, .14, .7], ['#0b0a1a', .74, .04, .12, 1]];
      layers.forEach(L => {
        let x = -w * .02;
        while (x < w) {
          const bw = w * (L[2] * (.7 + r() * .8)), top = h * (L[1] + r() * .1 - .05) ;
          ctx.fillStyle = L[0]; ctx.fillRect(x, top, bw + 1, h - top);
          if (L[4] > .6) {
            const cell = Math.max(5, w / 90);
            for (let wy = top + cell; wy < h * .95; wy += cell * 1.7) for (let wx = x + cell * .5; wx < x + bw - cell; wx += cell * 1.5) {
              if (r() > (L[4] > .9 ? .72 : .85)) { ctx.fillStyle = r() > .3 ? 'rgba(255,215,130,' + (.6 + r() * .4).toFixed(2) + ')' : 'rgba(150,220,255,.8)'; ctx.fillRect(wx, wy, cell * .7, cell * .9); }
            }
          }
          x += bw + w * .004;
        }
      });
      fillLin(ctx, w, h, 0, h * .75, 0, h, [[0, 'rgba(11,10,26,0)'], [1, 'rgba(11,10,26,.55)']]);
      bokehSet(ctx, w, h, 142, 26, ['255,190,110', '255,120,150', '140,200,255', '255,240,190'], .015, .06, .4);
      vignette(ctx, w, h, .35); grain(ctx, w, h, 143, .025);
    } }
  ];

  list.forEach(b => PB.BACKGROUNDS.push(b));
})();
