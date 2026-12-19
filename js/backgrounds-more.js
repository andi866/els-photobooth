/* Paket latar tambahan ke-2 (prosedural, Canvas 2D, tanpa aset) - dimuat setelah backgrounds.js */
(function () {
  const PB = window.PB;
  if (!PB || !PB.BACKGROUNDS) return;
  const rng = PB.rng;
  const TAU = Math.PI * 2;

  /* ---------- Pembantu ---------- */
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
    r = Math.max(1, r);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
    g.addColorStop(.4, 'rgba(' + rgb + ',' + (a * .3).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  function vignette(ctx, w, h, a, rgb) {
    const c = rgb || '0,0,0';
    fillRad(ctx, w, h, w / 2, h * .5, Math.hypot(w, h) * .6, [[0, 'rgba(' + c + ',0)'], [.6, 'rgba(' + c + ',0)'], [1, 'rgba(' + c + ',' + a + ')']]);
  }
  function grain(ctx, w, h, seed, a) {
    const r = rng(seed), n = Math.min(5000, Math.round(w * h / 400)), s = Math.max(1, w / 900);
    const lo = 'rgba(255,255,255,' + a + ')', dk = 'rgba(0,0,0,' + a + ')';
    for (let i = 0; i < n; i++) { ctx.fillStyle = r() > .5 ? lo : dk; ctx.fillRect(r() * w, r() * h, s, s); }
  }
  /* 0 di tengah-bawah (area orang), 1 di tepi -> detail menjauhi subjek */
  function calm(x, y, w, h) {
    const dx = (x / w - .5) / .34, dy = (y / h - .64) / .52, d = dx * dx + dy * dy;
    return d >= 1 ? 1 : d * d;
  }
  function bokehEdge(ctx, w, h, seed, n, rgbs, minR, maxR, alpha, op) {
    const r = rng(seed), m = Math.min(w, h);
    ctx.globalCompositeOperation = op || 'lighter';
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = r() * h, rad = (minR + r() * (maxR - minR)) * m, c = rgbs[Math.floor(r() * rgbs.length)];
      const a = alpha * (.4 + r() * .6) * (.15 + .85 * calm(x, y, w, h));
      glow(ctx, x, y, rad, c, a.toFixed(3));
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  function discs(ctx, w, h, seed, n, rgb, minR, maxR, alpha) { // bokeh lensa bertepi
    const r = rng(seed), m = Math.min(w, h);
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = r() * h, rad = (minR + r() * (maxR - minR)) * m, a = alpha * (.4 + r() * .6) * calm(x, y, w, h);
      if (a < .02) continue;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, 'rgba(' + rgb + ',' + (a * .35).toFixed(3) + ')');
      g.addColorStop(.85, 'rgba(' + rgb + ',' + (a * .6).toFixed(3) + ')');
      g.addColorStop(.97, 'rgba(' + rgb + ',' + (a * .9).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
    }
  }
  function star4(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
  }
  function rrect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  /* Gambar di kanvas resolusi rendah lalu diperbesar -> blur alami (efek kedalaman) & cepat */
  function layer(w, h, k, blur, fn, transparent) {
    const sw = Math.max(16, Math.round(w / k)), sh = Math.max(16, Math.round(h / k));
    const a = document.createElement('canvas'); a.width = sw; a.height = sh;
    fn(a.getContext('2d'), sw, sh);
    if (!blur) return a;
    const b = document.createElement('canvas'); b.width = sw; b.height = sh;
    const cb = b.getContext('2d');
    if ('filter' in cb) {
      if (!transparent) cb.drawImage(a, 0, 0); // isi tepi agar blur tidak memudar di pinggir
      cb.filter = 'blur(' + blur + 'px)'; cb.drawImage(a, 0, 0); cb.filter = 'none';
    } else cb.drawImage(a, 0, 0);
    return b;
  }
  function put(ctx, src, w, h, op, alpha) {
    ctx.save();
    if (op) ctx.globalCompositeOperation = op;
    if (alpha != null) ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, w, h);
    ctx.restore();
  }
  function sweep(ctx, w, h, top, mid, f0, f1, light) { // kertas seamless + lantai melengkung
    fillLin(ctx, w, h, 0, 0, 0, h, [[0, top], [.48, mid], [.66, mid], [.82, f0], [1, f1]]);
    fillRad(ctx, w, h, w * .5, h * .4, Math.max(w, h) * .7, [[0, light + 'cc'], [.5, light + '44'], [1, light + '00']]);
    fillLin(ctx, w, h, 0, h * .6, 0, h * .86, [[0, 'rgba(255,255,255,0)'], [.5, 'rgba(255,255,255,.10)'], [1, 'rgba(0,0,0,.05)']]);
  }
  function mpd(seed, pow, rough) { // garis acak fraktal (midpoint displacement), nilai ±~1
    const N = 1 << pow, a = new Float32Array(N + 1), r = rng(seed);
    a[0] = r() - .5; a[N] = r() - .5;
    let step = N, amp = .6;
    while (step > 1) {
      const half = step >> 1;
      for (let i = half; i < N; i += step) a[i] = (a[i - half] + a[i + half]) / 2 + (r() - .5) * amp;
      amp *= rough; step = half;
    }
    return a;
  }
  function confetti(ctx, w, h, seed, n, cols, size) {
    const r = rng(seed), m = Math.min(w, h);
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = r() * h, s = m * size * (.6 + r() * .8), c = calm(x, y, w, h);
      if (r() > c + .08) { r(); r(); r(); r(); continue; }
      ctx.save(); ctx.translate(x, y); ctx.rotate(r() * TAU); ctx.scale(1, .3 + r() * .7);
      ctx.fillStyle = cols[Math.floor(r() * cols.length)]; ctx.globalAlpha = .6 + r() * .4;
      ctx.fillRect(-s, -s * .55, s * 2, s * 1.1); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- Bunga (Hari Ibu, Taman Bunga) ---------- */
  function leaf(ctx, x, y, len, ang, c0, c1) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    const g = ctx.createLinearGradient(0, -len * .2, 0, len * .2);
    g.addColorStop(0, c0); g.addColorStop(1, c1);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * .45, -len * .3, len, 0); ctx.quadraticCurveTo(len * .45, len * .3, 0, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = Math.max(1, len * .015);
    ctx.beginPath(); ctx.moveTo(len * .05, 0); ctx.quadraticCurveTo(len * .5, -len * .03, len * .92, 0); ctx.stroke();
    ctx.restore();
  }
  function rose(ctx, x, y, R, c, rot) { // c = [terang, tengah, gelap]
    glow(ctx, x, y + R * .18, R * 1.35, '110,30,50', .16);
    const g = ctx.createRadialGradient(x, y, R * .05, x, y, R);
    g.addColorStop(0, c[2]); g.addColorStop(.55, c[1]); g.addColorStop(1, c[0]);
    ctx.lineWidth = Math.max(1, R * .03);
    for (let ring = 0; ring < 3; ring++) {
      const n = ring === 0 ? 6 : 5, rr = R * (1 - ring * .24), off = rot + ring * .55;
      for (let k = 0; k < n; k++) {
        const a = off + k / n * TAU, px = x + Math.cos(a) * rr * .42, py = y + Math.sin(a) * rr * .42;
        ctx.fillStyle = g; ctx.strokeStyle = 'rgba(90,20,40,.22)';
        ctx.beginPath(); ctx.ellipse(px, py, rr * .56, rr * .46, a, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,245,245,.35)';
        ctx.beginPath(); ctx.ellipse(px, py, rr * .52, rr * .42, a, -.9, .9); ctx.stroke();
      }
    }
    ctx.fillStyle = c[1]; ctx.beginPath(); ctx.arc(x, y, R * .3, 0, TAU); ctx.fill();
    ctx.lineCap = 'round';
    [[c[2], .05, 0], ['rgba(255,240,240,.45)', .022, .25]].forEach(s => {
      ctx.strokeStyle = s[0]; ctx.lineWidth = R * s[1]; ctx.beginPath();
      for (let t = 0; t <= 1.0001; t += .025) {
        const a = rot + s[2] + t * TAU * 2.2, rr = R * .3 * (1 - t) + R * .02;
        const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * .88;
        t ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.stroke();
    });
  }
  function carnation(ctx, x, y, R, c, seed) {
    const r = rng(seed);
    glow(ctx, x, y + R * .15, R * 1.3, '110,30,50', .14);
    for (let L = 0; L < 4; L++) {
      const rr = R * (1 - L * .22), N = 24 - L * 3;
      const g = ctx.createRadialGradient(x, y - rr * .1, 0, x, y, rr);
      g.addColorStop(0, c[2]); g.addColorStop(.55, c[1]); g.addColorStop(1, c[0]);
      ctx.fillStyle = g; ctx.beginPath();
      for (let i = 0; i <= N * 2; i++) {
        const a = i / (N * 2) * TAU + L * .7, rad = rr * (i % 2 ? .84 + r() * .06 : .96 + r() * .07);
        const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad * .92;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = Math.max(1, R * .018); ctx.stroke();
    }
    ctx.fillStyle = c[2]; ctx.beginPath(); ctx.arc(x, y, R * .12, 0, TAU); ctx.fill();
  }
  function daisy(ctx, x, y, R, petal, center, n, rot) {
    for (let k = 0; k < n; k++) {
      const a = rot + k / n * TAU, px = x + Math.cos(a) * R * .52, py = y + Math.sin(a) * R * .52;
      ctx.fillStyle = petal; ctx.beginPath(); ctx.ellipse(px, py, R * .5, R * .17, a, 0, TAU); ctx.fill();
    }
    const g = ctx.createRadialGradient(x - R * .05, y - R * .05, 0, x, y, R * .25);
    g.addColorStop(0, '#fff1a8'); g.addColorStop(1, center);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * .22, 0, TAU); ctx.fill();
  }
  function petal(ctx, x, y, s, a, c0, c1) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    const g = ctx.createLinearGradient(0, -s, 0, s); g.addColorStop(0, c0); g.addColorStop(1, c1);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, s);
    ctx.bezierCurveTo(s * 1.1, s * .3, s * .8, -s, 0, -s * .7);
    ctx.bezierCurveTo(-s * .8, -s, -s * 1.1, s * .3, 0, s); ctx.fill();
    ctx.restore();
  }

  /* ---------- Lainnya ---------- */
  function palm(ctx, bx, by, tx, ty, lw, L, seed, col) {
    const r = rng(seed), cx = bx + (tx - bx) * .2, cy = by + (ty - by) * .6;
    const P = t => [(1 - t) * (1 - t) * bx + 2 * (1 - t) * t * cx + t * t * tx, (1 - t) * (1 - t) * by + 2 * (1 - t) * t * cy + t * t * ty];
    const left = [], right = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, p = P(t), q = P(Math.min(1, t + .01)), p0 = P(Math.max(0, t - .01));
      let nx = -(q[1] - p0[1]), ny = q[0] - p0[0]; const d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d;
      const wd = lw * (1 - t * .45) / 2;
      left.push([p[0] + nx * wd, p[1] + ny * wd]); right.push([p[0] - nx * wd, p[1] - ny * wd]);
    }
    ctx.fillStyle = col; ctx.beginPath();
    left.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
    for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = col; ctx.lineCap = 'round';
    const angs = [-3.0, -2.55, -2.1, -1.65, -1.2, -.75, -.3, .15, .6, 2.6, 3.5];
    angs.forEach(a0 => {
      const a = a0 + (r() - .5) * .25, len = L * (.75 + r() * .35);
      const ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * .7 + len * .38;
      const qx = tx + Math.cos(a) * len * .55, qy = ty + Math.sin(a) * len * .55 - len * .18;
      const Q = t => [(1 - t) * (1 - t) * tx + 2 * (1 - t) * t * qx + t * t * ex, (1 - t) * (1 - t) * ty + 2 * (1 - t) * t * qy + t * t * ey];
      ctx.lineWidth = Math.max(1, len * .025); ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(qx, qy, ex, ey); ctx.stroke();
      ctx.lineWidth = Math.max(1, len * .014); ctx.beginPath();
      for (let t = .08; t < .98; t += .04) {
        const p = Q(t), q = Q(t + .02); let dx = q[0] - p[0], dy = q[1] - p[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
        const ll = len * .26 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (1 - t * .35);
        [-1, 1].forEach(sd => {
          let lx = -dy * sd * .75 + dx * .35, ly = dx * sd * .75 + dy * .35 + .55; const dd = Math.hypot(lx, ly); lx /= dd; ly /= dd;
          ctx.moveTo(p[0], p[1]); ctx.quadraticCurveTo(p[0] + lx * ll * .5, p[1] + ly * ll * .3, p[0] + lx * ll, p[1] + ly * ll);
        });
      }
      ctx.stroke();
    });
    ctx.fillStyle = col;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(tx + (i - 1.5) * lw * .35, ty + lw * .55, lw * .32, 0, TAU); ctx.fill(); }
  }
  function lantern(ctx, x, yTop, y, s, seed) { // lentera fanous: s = tinggi badan
    const r = rng(seed);
    ctx.strokeStyle = 'rgba(214,170,90,.75)'; ctx.lineWidth = Math.max(1, s * .02);
    ctx.beginPath(); ctx.moveTo(x, yTop); ctx.lineTo(x, y); ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, x, y + s * .58, s * 1.9, '255,150,50', .22);
    glow(ctx, x, y + s * .58, s * .8, '255,200,110', .35);
    ctx.globalCompositeOperation = 'source-over';
    const gold = ctx.createLinearGradient(x - s * .3, 0, x + s * .3, 0);
    gold.addColorStop(0, '#6b4a12'); gold.addColorStop(.35, '#f7d98a'); gold.addColorStop(.6, '#c99a3c'); gold.addColorStop(1, '#5a3c0c');
    ctx.strokeStyle = gold; ctx.lineWidth = Math.max(1, s * .025);
    ctx.beginPath(); ctx.arc(x, y + s * .03, s * .045, 0, TAU); ctx.stroke();
    ctx.fillStyle = gold; ctx.beginPath();
    ctx.moveTo(x - s * .27, y + s * .25); ctx.quadraticCurveTo(x - s * .22, y + s * .08, x, y + s * .07);
    ctx.quadraticCurveTo(x + s * .22, y + s * .08, x + s * .27, y + s * .25); ctx.closePath(); ctx.fill();
    ctx.fillRect(x - s * .3, y + s * .24, s * .6, s * .045);
    const T = y + s * .285, M = y + s * .6, B = y + s * .88, wt = s * .25, wm = s * .34, wb = s * .19;
    const body = () => { ctx.beginPath(); ctx.moveTo(x - wt, T); ctx.lineTo(x + wt, T); ctx.lineTo(x + wm, M); ctx.lineTo(x + wb, B); ctx.lineTo(x - wb, B); ctx.lineTo(x - wm, M); ctx.closePath(); };
    const g = ctx.createRadialGradient(x, y + s * .55, 0, x, y + s * .55, s * .42);
    const hot = r() > .5;
    g.addColorStop(0, '#fffbe0'); g.addColorStop(.4, hot ? '#ffc65c' : '#ffd36e'); g.addColorStop(.85, hot ? '#e0761a' : '#d98a24'); g.addColorStop(1, '#7a3806');
    body(); ctx.fillStyle = g; ctx.fill();
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1, s * .03); body(); ctx.stroke();
    ctx.lineWidth = Math.max(1, s * .016);
    [-.5, 0, .5].forEach(f => { ctx.beginPath(); ctx.moveTo(x + wt * f, T); ctx.lineTo(x + wm * f, M); ctx.lineTo(x + wb * f, B); ctx.stroke(); });
    ctx.beginPath(); ctx.moveTo(x - wm, M); ctx.lineTo(x + wm, M); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,60,10,.55)';
    [-.25, .25].forEach(f => { // jendela lengkung
      const cx = x + wm * f * .95;
      ctx.beginPath(); ctx.moveTo(cx - s * .055, M - s * .02); ctx.lineTo(cx - s * .055, M - s * .14); ctx.quadraticCurveTo(cx, M - s * .24, cx + s * .055, M - s * .14); ctx.lineTo(cx + s * .055, M - s * .02); ctx.stroke();
    });
    ctx.fillStyle = gold; ctx.fillRect(x - wb * 1.15, B - s * .01, wb * 2.3, s * .04);
    ctx.beginPath(); ctx.moveTo(x - wb * .9, B + s * .03); ctx.lineTo(x + wb * .9, B + s * .03); ctx.lineTo(x, B + s * .15); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(x, B + s * .17, s * .025, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(240,200,110,.8)'; ctx.lineWidth = Math.max(1, s * .01);
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { ctx.moveTo(x, B + s * .19); ctx.lineTo(x + i * s * .02, B + s * .3); } ctx.stroke();
  }
  function crescent(ctx, x, y, R, w, h) {
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, x, y, R * 4, '255,220,150', .22); glow(ctx, x, y, R * 1.8, '255,235,190', .25);
    ctx.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.arc(x + R * .42, y - R * .2, R * .86, 0, TAU); ctx.clip('evenodd');
    const g = ctx.createRadialGradient(x - R * .3, y + R * .2, 0, x, y, R);
    g.addColorStop(0, '#fffbe8'); g.addColorStop(1, '#f2cf7a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill(); ctx.restore();
  }
  function mosque(ctx, x, base, s, col) {
    ctx.fillStyle = col;
    ctx.fillRect(x - s * .5, base - s * .3, s, s * .3);
    ctx.beginPath(); ctx.moveTo(x - s * .32, base - s * .3); ctx.bezierCurveTo(x - s * .34, base - s * .62, x - s * .05, base - s * .66, x, base - s * .78);
    ctx.bezierCurveTo(x + s * .05, base - s * .66, x + s * .34, base - s * .62, x + s * .32, base - s * .3); ctx.closePath(); ctx.fill();
    ctx.fillRect(x - s * .008, base - s * .9, s * .016, s * .14);
    [-1, 1].forEach(sd => {
      const mx = x + sd * s * .62;
      ctx.fillRect(mx - s * .04, base - s * .85, s * .08, s * .85);
      ctx.beginPath(); ctx.moveTo(mx - s * .05, base - s * .85); ctx.lineTo(mx, base - s * 1.02); ctx.lineTo(mx + s * .05, base - s * .85); ctx.closePath(); ctx.fill();
      ctx.fillRect(mx - s * .06, base - s * .62, s * .12, s * .025);
    });
  }
  function neon(ctx, path, rgb, lw, m) {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalCompositeOperation = 'lighter';
    ctx.shadowColor = 'rgba(' + rgb + ',1)';
    [[lw * 5, .07, m * .05], [lw * 2.4, .25, m * .025], [lw, .9, m * .012]].forEach(p => {
      ctx.shadowBlur = p[2]; ctx.lineWidth = p[0]; ctx.strokeStyle = 'rgba(' + rgb + ',' + p[1] + ')'; path(); ctx.stroke();
    });
    ctx.shadowBlur = 0; ctx.lineWidth = lw * .35; ctx.strokeStyle = 'rgba(255,255,255,.85)'; path(); ctx.stroke();
    ctx.restore();
  }
  function starPath(ctx, x, y, R, r, rot) {
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath();
  }

  const list = [
    /* ===================== STUDIO ===================== */
    { id: 'studio-rosegold', name: 'Rose Gold', cat: 'studio', draw(ctx, w, h) {
      sweep(ctx, w, h, '#b9837c', '#e6b5aa', '#d9a397', '#bf887d', '#fff0e8');
      ctx.globalCompositeOperation = 'screen'; // kilau metalik diagonal
      fillLin(ctx, w, h, 0, 0, w, h, [[0, 'rgba(255,225,200,.35)'], [.25, 'rgba(255,225,200,0)'], [.42, 'rgba(255,240,225,.18)'], [.55, 'rgba(255,240,225,0)'], [.85, 'rgba(255,210,190,0)'], [1, 'rgba(255,210,190,.25)']]);
      ctx.globalCompositeOperation = 'source-over';
      bokehEdge(ctx, w, h, 201, 26, ['255,214,170', '255,236,214', '247,190,170'], .02, .07, .32);
      const r = rng(202), m = Math.min(w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 40; i++) {
        const x = r() * w, y = r() * h * .55, s = m * (.003 + r() * .006), c = calm(x, y, w, h);
        if (c < .3) continue;
        ctx.fillStyle = 'rgba(255,236,210,' + (.4 + r() * .5) * c + ')'; star4(ctx, x, y, s * 2.4);
      }
      ctx.globalCompositeOperation = 'source-over';
      vignette(ctx, w, h, .3, '90,40,40'); grain(ctx, w, h, 203, .03);
    } },

    { id: 'studio-lilac', name: 'Studio Lilac', cat: 'studio', draw(ctx, w, h) {
      sweep(ctx, w, h, '#9e8fc4', '#cfc3ea', '#c0b3e0', '#a597cc', '#f6f1ff');
      // berkas cahaya jendela dari kiri atas
      const L = layer(w, h, 6, 4, (c, sw, sh) => {
        c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 4; i++) {
          const x0 = sw * (-.1 + i * .13), wd = sw * .07;
          const g = c.createLinearGradient(x0, 0, x0 + sw * .55, sh);
          g.addColorStop(0, 'rgba(255,250,240,.32)'); g.addColorStop(.6, 'rgba(255,250,240,.08)'); g.addColorStop(1, 'rgba(255,250,240,0)');
          c.fillStyle = g; c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + wd, 0); c.lineTo(x0 + wd + sw * .6, sh); c.lineTo(x0 + sw * .6, sh); c.closePath(); c.fill();
        }
      }, true);
      put(ctx, L, w, h, 'screen');
      // bayangan daun samar di kanan atas
      const S = layer(w, h, 5, 3, (c, sw, sh) => {
        const r = rng(211), m = Math.min(sw, sh);
        for (let i = 0; i < 9; i++) leaf(c, sw * (1.02 - r() * .12), sh * (r() * .3 - .02), m * (.18 + r() * .14), Math.PI * (.6 + r() * .5), 'rgba(70,50,110,.22)', 'rgba(70,50,110,.16)');
      }, true);
      put(ctx, S, w, h, 'multiply');
      bokehEdge(ctx, w, h, 212, 14, ['255,255,255', '235,220,255'], .02, .06, .22);
      vignette(ctx, w, h, .28, '50,30,80'); grain(ctx, w, h, 213, .03);
    } },

    { id: 'studio-gradient-sunset', name: 'Gradasi Senja', cat: 'studio', draw(ctx, w, h) {
      fillLin(ctx, w, h, 0, 0, w * .35, h, [[0, '#ffb86b'], [.35, '#ff8a7a'], [.68, '#d0609e'], [1, '#5d3f9e']]);
      fillRad(ctx, w, h, w * .5, h * .36, Math.max(w, h) * .55, [[0, 'rgba(255,236,200,.75)'], [.3, 'rgba(255,200,160,.35)'], [1, 'rgba(255,200,160,0)']]);
      fillLin(ctx, w, h, 0, h * .66, 0, h, [[0, 'rgba(60,30,90,0)'], [.5, 'rgba(60,30,90,.14)'], [1, 'rgba(40,20,70,.35)']]);
      fillLin(ctx, w, h, 0, h * .6, 0, h * .78, [[0, 'rgba(255,255,255,0)'], [.6, 'rgba(255,230,220,.12)'], [1, 'rgba(255,255,255,0)']]);
      bokehEdge(ctx, w, h, 221, 18, ['255,220,170', '255,180,200', '255,240,220'], .025, .08, .28);
      vignette(ctx, w, h, .3, '40,20,60'); grain(ctx, w, h, 222, .035);
    } },

    { id: 'spotlight', name: 'Panggung Spotlight', cat: 'studio', draw(ctx, w, h) {
      ctx.fillStyle = '#060408'; ctx.fillRect(0, 0, w, h);
      fillRad(ctx, w, h, w * .5, h * .5, Math.max(w, h) * .6, [[0, '#2c1a15'], [.55, '#120a0c'], [1, '#050306']]);
      // tirai beludru kiri-kanan
      const cw = w * .2;
      [[0, 1], [w, -1]].forEach(([x0, sd]) => {
        const g = ctx.createLinearGradient(x0, 0, x0 + sd * cw, 0);
        for (let i = 0; i <= 12; i++) { const t = i / 12, v = .5 + .5 * Math.cos(t * 6 * TAU), l = 10 + v * 22 * (1 - t * .3); g.addColorStop(t, 'hsl(352,70%,' + l.toFixed(1) + '%)'); }
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + sd * cw, 0);
        ctx.quadraticCurveTo(x0 + sd * cw * .8, h * .55, x0 + sd * cw * .55, h); ctx.lineTo(x0, h); ctx.closePath(); ctx.fill();
        const s = ctx.createLinearGradient(x0, 0, x0 + sd * cw, 0); s.addColorStop(0, 'rgba(0,0,0,.55)'); s.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = s; ctx.fill();
      });
      // valance atas
      const vh = h * .085, n = Math.max(5, Math.round(w / (h * .22)));
      const vg = ctx.createLinearGradient(0, 0, 0, vh * 1.3); vg.addColorStop(0, '#3a0a12'); vg.addColorStop(.7, '#7a1424'); vg.addColorStop(1, '#4a0b16');
      ctx.fillStyle = vg; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w, vh);
      for (let i = n; i > 0; i--) { const x1 = w * (i - 1) / n, xm = (w * i / n + x1) / 2; ctx.quadraticCurveTo(xm, vh * 1.55, x1, vh); }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(230,180,90,.6)'; ctx.lineWidth = Math.max(1, h / 400);
      ctx.beginPath(); ctx.moveTo(0, vh * .85); ctx.lineTo(w, vh * .85); ctx.stroke();
      // lantai panggung
      fillLin(ctx, w, h, 0, h * .78, 0, h, [[0, 'rgba(20,10,8,0)'], [.01, 'rgba(40,24,16,.9)'], [1, 'rgba(14,8,6,1)']]);
      // kerucut cahaya + kabut
      const C = layer(w, h, 6, 5, (c, sw, sh) => {
        c.globalCompositeOperation = 'lighter';
        const tx = sw * .5, ty = -sh * .08;
        const g = c.createLinearGradient(0, 0, 0, sh * .9);
        g.addColorStop(0, 'rgba(255,226,170,.55)'); g.addColorStop(.6, 'rgba(255,205,140,.2)'); g.addColorStop(1, 'rgba(255,200,130,.12)');
        c.fillStyle = g; c.beginPath(); c.moveTo(tx - sw * .03, ty); c.lineTo(tx + sw * .03, ty); c.lineTo(tx + sw * .3, sh * .9); c.lineTo(tx - sw * .3, sh * .9); c.closePath(); c.fill();
        c.save(); c.translate(sw * .5, sh * .88); c.scale(1, .22);
        glow(c, 0, 0, sw * .34, '255,215,150', .55); c.restore();
        const r = rng(231);
        for (let i = 0; i < 14; i++) glow(c, sw * (.25 + r() * .5), sh * (.1 + r() * .7), sw * (.06 + r() * .1), '255,220,180', .06);
      }, true);
      put(ctx, C, w, h, 'lighter');
      const r = rng(232), m = Math.min(w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 120; i++) { // debu dalam sorot
        const y = h * (.12 + r() * .73), spread = .03 + (y / h) * .3, x = w * (.5 + (r() - .5) * 2 * spread);
        const c = calm(x, y, w, h);
        ctx.fillStyle = 'rgba(255,235,200,' + ((.15 + r() * .5) * (.3 + .7 * c)).toFixed(2) + ')';
        const s = m * (.0015 + r() * .003); ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      vignette(ctx, w, h, .55); grain(ctx, w, h, 233, .04);
    } },

    /* ===================== ESTETIK ===================== */
    { id: 'holo-gradient', name: 'Holografik', cat: 'estetik', draw(ctx, w, h) {
      const L = layer(w, h, 8, 6, (c, sw, sh) => {
        fillLin(c, sw, sh, 0, 0, sw, sh, [[0, '#f3eefc'], [1, '#eef6fb']]);
        const blobs = [[.05, .1, '#9be8ff'], [.95, .08, '#ffc0ea'], [.1, .9, '#c8b6ff'], [.92, .92, '#a8ffe0'], [.55, -.05, '#fff1b8'], [.02, .5, '#ffd0f2'], [1, .5, '#b6d4ff']];
        blobs.forEach(b => fillRad(c, sw, sh, b[0] * sw, b[1] * sh, Math.max(sw, sh) * .55, [[0, b[2]], [1, b[2] + '00']]));
        c.globalCompositeOperation = 'soft-light';
        for (let i = 0; i < 6; i++) {
          const g = c.createLinearGradient(0, 0, sw, sh);
          for (let k = 0; k <= 6; k++) g.addColorStop(k / 6, 'hsla(' + ((k * 60 + i * 47) % 360) + ',100%,70%,.55)');
          c.strokeStyle = g; c.lineWidth = sh * (.06 + (i % 3) * .03); c.beginPath();
          for (let x = -sw * .1; x <= sw * 1.1; x += sw / 30) { const y = sh * (i / 5) + Math.sin(x / sw * 4 + i * 1.3) * sh * .12 + (x / sw - .5) * sh * .3; x < -sw * .09 ? c.moveTo(x, y) : c.lineTo(x, y); }
          c.stroke();
        }
        c.globalCompositeOperation = 'source-over';
      });
      put(ctx, L, w, h);
      fillRad(ctx, w, h, w * .5, h * .55, Math.max(w, h) * .45, [[0, 'rgba(255,255,255,.55)'], [.6, 'rgba(255,255,255,.18)'], [1, 'rgba(255,255,255,0)']]);
      ctx.globalCompositeOperation = 'screen';
      fillLin(ctx, w, h, 0, 0, w, h * .6, [[0, 'rgba(255,255,255,0)'], [.3, 'rgba(255,255,255,.25)'], [.36, 'rgba(255,255,255,0)'], [.7, 'rgba(255,255,255,0)'], [.76, 'rgba(255,255,255,.2)'], [.8, 'rgba(255,255,255,0)']]);
      ctx.globalCompositeOperation = 'source-over';
      bokehEdge(ctx, w, h, 301, 16, ['255,255,255', '220,240,255', '255,225,245'], .015, .05, .35);
      grain(ctx, w, h, 302, .02);
    } },

    { id: 'glitter-rose', name: 'Glitter Rose', cat: 'estetik', draw(ctx, w, h) {
      fillLin(ctx, w, h, 0, 0, w * .3, h, [[0, '#f8d7d4'], [.5, '#eeb3b7'], [1, '#d58b99']]);
      fillRad(ctx, w, h, w * .5, h * .42, Math.max(w, h) * .55, [[0, 'rgba(255,240,236,.7)'], [1, 'rgba(255,240,236,0)']]);
      ctx.globalCompositeOperation = 'screen';
      discs(ctx, w, h, 311, 34, '255,236,228', .025, .08, .55);
      discs(ctx, w, h, 312, 20, '255,210,190', .05, .12, .35);
      ctx.globalCompositeOperation = 'source-over';
      const r = rng(313), m = Math.min(w, h), n = Math.round(Math.min(6000, w * h / 300));
      const cols = ['255,255,255', '255,226,180', '255,200,210', '240,170,180'];
      for (let i = 0; i < n; i++) { // glitter halus, makin padat di tepi & sudut
        const x = r() * w, y = r() * h, c = calm(x, y, w, h), col = cols[Math.floor(r() * cols.length)], a = r();
        if (r() > c * .9 + .05) continue;
        ctx.fillStyle = 'rgba(' + col + ',' + (.25 + a * .7).toFixed(2) + ')';
        const s = Math.max(1, m * (.0012 + r() * .0022)); ctx.fillRect(x, y, s, s);
      }
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26; i++) {
        const x = r() * w, y = r() * h, c = calm(x, y, w, h); if (c < .4) continue;
        const s = m * (.006 + r() * .014);
        glow(ctx, x, y, s * 2.5, '255,230,200', .35); ctx.fillStyle = 'rgba(255,250,240,.9)'; star4(ctx, x, y, s);
      }
      ctx.globalCompositeOperation = 'source-over';
      vignette(ctx, w, h, .22, '120,40,60'); grain(ctx, w, h, 314, .025);
    } },

    { id: 'marble', name: 'Marmer Putih', cat: 'estetik', draw(ctx, w, h) {
      const m = Math.min(w, h);
      const veinPath = (c, seed, x0, y0, ang, len, steps) => {
        const r = rng(seed); let x = x0, y = y0, a = ang; const pts = [[x, y]];
        for (let i = 0; i < steps; i++) { a += (r() - .5) * .55; x += Math.cos(a) * len / steps; y += Math.sin(a) * len / steps; pts.push([x, y]); }
        return pts;
      };
      const stroke = (c, pts, lw, col) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); };
      const veins = [];
      const rv = rng(321);
      for (let i = 0; i < 7; i++) {
        const fromLeft = i % 2 === 0, x0 = fromLeft ? -w * .05 : w * (.3 + rv() * .7), y0 = fromLeft ? h * rv() : -h * .05;
        const ang = fromLeft ? .3 + rv() * .5 : 1.7 + rv() * .6;
        veins.push(veinPath(null, 330 + i, x0, y0, ang, Math.max(w, h) * (1 + rv() * .4), 70));
      }
      const L = layer(w, h, 4, 4, (c, sw, sh) => {
        fillLin(c, sw, sh, 0, 0, sw, sh, [[0, '#f7f5f2'], [.5, '#efedea'], [1, '#e9e6e2']]);
        const r = rng(322);
        for (let i = 0; i < 18; i++) glow(c, r() * sw, r() * sh, Math.max(sw, sh) * (.08 + r() * .2), r() > .5 ? '150,150,160' : '200,190,180', .08);
        c.lineCap = 'round'; c.lineJoin = 'round';
        c.save(); c.scale(sw / w, sh / h);
        veins.forEach((v, i) => stroke(c, v, m * (.03 + (i % 3) * .015), 'rgba(140,140,150,.12)'));
        c.restore();
      });
      put(ctx, L, w, h);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      veins.forEach((v, i) => {
        stroke(ctx, v, Math.max(1, m * .004), i === 2 ? 'rgba(196,160,92,.55)' : 'rgba(110,112,122,.35)');
        const r = rng(340 + i); // cabang
        for (let k = 0; k < 4; k++) {
          const p = v[Math.floor(10 + r() * (v.length - 20))], br = veinPath(null, 350 + i * 7 + k, p[0], p[1], r() * TAU, m * (.15 + r() * .3), 30);
          stroke(ctx, br, Math.max(1, m * .0022), i === 2 ? 'rgba(196,160,92,.4)' : 'rgba(110,112,122,.25)');
        }
      });
      fillRad(ctx, w, h, w * .5, h * .58, Math.max(w, h) * .42, [[0, 'rgba(248,246,243,.72)'], [.55, 'rgba(248,246,243,.4)'], [1, 'rgba(248,246,243,0)']]);
      ctx.globalCompositeOperation = 'screen';
      fillLin(ctx, w, h, 0, 0, w, h, [[0, 'rgba(255,255,255,.25)'], [.3, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,0)']]);
      ctx.globalCompositeOperation = 'source-over';
      vignette(ctx, w, h, .14, '60,55,50'); grain(ctx, w, h, 323, .02);
    } },

    { id: 'neon-brick', name: 'Bata Neon', cat: 'estetik', draw(ctx, w, h) {
      const m = Math.min(w, h), r = rng(401);
      ctx.fillStyle = '#140e10'; ctx.fillRect(0, 0, w, h);
      const bh = m / 13, bw = bh * 2.7, gap = Math.max(1, bh * .09);
      for (let row = 0, y = 0; y < h; row++, y += bh) {
        for (let x = (row % 2 ? -bw / 2 : 0); x < w; x += bw) {
          const l = 16 + r() * 9, s = 30 + r() * 20;
          ctx.fillStyle = 'hsl(' + (8 + r() * 14).toFixed(0) + ',' + s.toFixed(0) + '%,' + l.toFixed(0) + '%)';
          ctx.fillRect(x + gap / 2, y + gap / 2, bw - gap, bh - gap);
          ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(x + gap / 2, y + gap / 2, bw - gap, (bh - gap) * .18);
          ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(x + gap / 2, y + bh - gap / 2 - (bh - gap) * .15, bw - gap, (bh - gap) * .15);
        }
      }
      ctx.fillStyle = 'rgba(6,4,12,.6)'; ctx.fillRect(0, 0, w, h);
      // pantulan cahaya neon di dinding
      ctx.globalCompositeOperation = 'lighter';
      const hx = w * .8, hy = h * .25, hs = m * .13;
      glow(ctx, hx, hy, hs * 3.2, '255,50,140', .28);
      glow(ctx, w * .17, h * .2, m * .3, '40,200,255', .22);
      glow(ctx, w * .1, h * .8, m * .3, '170,80,255', .18);
      ctx.globalCompositeOperation = 'source-over';
      const lw = Math.max(2, m * .009);
      neon(ctx, () => {
        ctx.beginPath(); ctx.moveTo(hx, hy + hs * .9);
        ctx.bezierCurveTo(hx - hs * 1.3, hy + hs * .1, hx - hs * .9, hy - hs * .85, hx, hy - hs * .3);
        ctx.bezierCurveTo(hx + hs * .9, hy - hs * .85, hx + hs * 1.3, hy + hs * .1, hx, hy + hs * .9);
      }, '255,60,150', lw, m);
      neon(ctx, () => starPath(ctx, w * .16, h * .2, m * .08, m * .034, .15), '60,210,255', lw, m);
      neon(ctx, () => starPath(ctx, w * .29, h * .1, m * .04, m * .017, -.2), '255,220,90', lw * .8, m);
      neon(ctx, () => { ctx.beginPath(); ctx.arc(w * .1, h * .8, m * .07, -1.2, 4.2); }, '180,90,255', lw, m);
      neon(ctx, () => { // kilatan kecil
        ctx.beginPath(); ctx.moveTo(w * .92, h * .62); ctx.lineTo(w * .9, h * .66); ctx.moveTo(w * .95, h * .66); ctx.lineTo(w * .97, h * .7); ctx.moveTo(w * .9, h * .72); ctx.lineTo(w * .87, h * .74);
      }, '255,60,150', lw * .7, m);
      fillRad(ctx, w, h, w * .5, h * .6, m * .55, [[0, 'rgba(8,5,14,.5)'], [1, 'rgba(8,5,14,0)']]);
      vignette(ctx, w, h, .5); grain(ctx, w, h, 402, .04);
    } },

    { id: 'cafe', name: 'Kafe Hangat', cat: 'estetik', draw(ctx, w, h) {
      const L = layer(w, h, 6, 3, (c, sw, sh) => {
        const r = rng(411), m = Math.min(sw, sh);
        fillLin(c, sw, sh, 0, 0, 0, sh, [[0, '#2a190f'], [.5, '#4a2c18'], [1, '#2e1b10']]);
        for (let x = 0; x < sw; x += sw / 26) { c.fillStyle = 'rgba(0,0,0,' + (.05 + r() * .08).toFixed(2) + ')'; c.fillRect(x, 0, Math.max(1, sw / 200), sh); }
        // jendela terang kanan
        const wx = sw * .66, wy = sh * .08, ww = sw * .3, wh = sh * .5;
        const wg = c.createLinearGradient(wx, wy, wx + ww, wy + wh); wg.addColorStop(0, '#fff1d0'); wg.addColorStop(1, '#ffc982');
        c.fillStyle = wg; c.fillRect(wx, wy, ww, wh);
        c.fillStyle = '#2a170c'; c.fillRect(wx + ww / 2 - sw * .005, wy, sw * .01, wh); c.fillRect(wx, wy + wh * .45, ww, sh * .012);
        for (let i = 0; i < 6; i++) glow(c, wx + r() * ww, wy + r() * wh * .8, m * (.05 + r() * .06), '120,150,80', .35); // tanaman luar
        // rak kiri
        const cols = ['#efe2cc', '#8fa77a', '#c8743a', '#f5ece0', '#6a4a3a', '#d9b48a', '#b65a3a', '#e8c070'];
        [.22, .4, .58].forEach((py, k) => {
          const y = sh * py;
          for (let x = sw * .01; x < sw * .3;) {
            const bw = sw * (.018 + r() * .025), bh = sh * (.05 + r() * .06);
            c.fillStyle = cols[Math.floor(r() * cols.length)]; rrect(c, x, y - bh, bw, bh, bw * .25); c.fill();
            c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x + bw * .15, y - bh * .9, bw * .15, bh * .7);
            x += bw + sw * (.004 + r() * .01);
          }
          c.fillStyle = '#7a4a28'; c.fillRect(0, y, sw * .32, sh * .016);
          if (k === 0) for (let i = 0; i < 5; i++) glow(c, sw * (.03 + i * .06), y - sh * .06, m * .06, '90,140,70', .7);
        });
        // tanaman gantung kanan & kiri
        [sw * .05, sw * .58].forEach(px => { for (let i = 0; i < 6; i++) glow(c, px + (r() - .5) * sw * .06, sh * (.02 + i * .035), m * .045, '80,130,60', .6); });
        // konter
        const cy = sh * .74;
        fillLin(c, sw, sh, 0, cy, 0, sh, [[0, 'rgba(0,0,0,0)'], [.001, '#6a4226'], [.05, '#3e2414'], [1, '#24150b']]);
        c.fillStyle = '#9a6a40'; c.fillRect(0, cy, sw, sh * .012);
        for (let x = 0; x < sw; x += sw / 18) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x, cy + sh * .015, Math.max(1, sw / 300), sh); }
        [[.06, '#e8dccb'], [.12, '#f2ece2'], [.86, '#d8cbb8'], [.93, '#efe7dc']].forEach(p => { c.fillStyle = p[1]; rrect(c, sw * p[0], cy - sh * .06, sw * .03, sh * .06, sw * .006); c.fill(); });
        [sw * .78, sw * .2].forEach(px => { // pot tanaman di konter
          c.fillStyle = '#b8653a'; rrect(c, px - sw * .018, cy - sh * .06, sw * .036, sh * .06, sw * .005); c.fill();
          for (let i = 0; i < 5; i++) glow(c, px + (r() - .5) * sw * .05, cy - sh * (.08 + r() * .08), m * .05, '90,140,70', .8);
        });
        c.globalCompositeOperation = 'lighter';
        glow(c, sw * .5, sh * .3, m * .5, '255,170,90', .18);
        glow(c, sw * .82, sh * .3, m * .45, '255,220,160', .3);
        c.globalCompositeOperation = 'source-over';
      });
      put(ctx, L, w, h);
      const m = Math.min(w, h), r = rng(412);
      // lampu bohlam gantung (tajam di depan)
      const bulbs = [[.07, .3, 1.15], [.2, .17, .9], [.33, .1, .7], [.67, .12, .75], [.8, .2, .95], [.93, .32, 1.2]];
      bulbs.forEach(b => {
        const x = w * b[0], y = h * b[1], s = m * .036 * b[2];
        ctx.strokeStyle = 'rgba(20,12,8,.9)'; ctx.lineWidth = Math.max(1, s * .08);
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, y - s * .9); ctx.stroke();
        ctx.fillStyle = '#1a120c'; ctx.fillRect(x - s * .28, y - s * 1.05, s * .56, s * .45);
        ctx.globalCompositeOperation = 'lighter';
        glow(ctx, x, y, s * 6, '255,150,60', .22); glow(ctx, x, y, s * 2.2, '255,190,100', .45);
        ctx.globalCompositeOperation = 'source-over';
        const g = ctx.createRadialGradient(x, y, 0, x, y, s);
        g.addColorStop(0, 'rgba(255,240,200,.95)'); g.addColorStop(.6, 'rgba(255,180,90,.6)'); g.addColorStop(1, 'rgba(255,150,60,.25)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, s * .62, s * .85, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,250,220,.95)'; ctx.lineWidth = Math.max(1, s * .06);
        ctx.beginPath(); ctx.moveTo(x - s * .2, y - s * .3); ctx.lineTo(x - s * .1, y + s * .1); ctx.lineTo(x, y - s * .1); ctx.lineTo(x + s * .1, y + s * .1); ctx.lineTo(x + s * .2, y - s * .3); ctx.stroke();
      });
      bokehEdge(ctx, w, h, 413, 22, ['255,190,110', '255,150,70', '255,225,170'], .02, .06, .3);
      fillRad(ctx, w, h, w * .5, h * .62, m * .6, [[0, 'rgba(40,22,12,.3)'], [1, 'rgba(40,22,12,0)']]);
      vignette(ctx, w, h, .5); grain(ctx, w, h, 414, .035);
      void r;
    } },

    { id: 'library', name: 'Perpustakaan', cat: 'estetik', draw(ctx, w, h) {
      const L = layer(w, h, 6, 4, (c, sw, sh) => {
        const r = rng(421);
        c.fillStyle = '#1e130b'; c.fillRect(0, 0, sw, sh);
        const rh = sh / 4.6, cols = ['#7a2a22', '#2f4a3a', '#8a6a3a', '#2a3550', '#5a1f2a', '#a0783f', '#3e2a1e', '#6b5a3a', '#1f3a3f', '#9a4a2a', '#d8c8a8', '#4a3a5a'];
        for (let y = sh - rh * .2; y > -rh; y -= rh) {
          for (let x = 0; x < sw;) {
            const bw = sw * (.007 + r() * .012), bh = rh * (.6 + r() * .3);
            if (r() < .04) { x += bw * 2; continue; } // celah
            c.fillStyle = cols[Math.floor(r() * cols.length)]; c.fillRect(x, y - bh, bw, bh);
            c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x, y - bh, Math.max(1, bw * .2), bh);
            c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x + bw * .8, y - bh, bw * .2, bh);
            if (r() > .6) { c.fillStyle = 'rgba(230,190,110,.6)'; c.fillRect(x, y - bh * .85, bw, Math.max(1, bh * .03)); c.fillRect(x, y - bh * .2, bw, Math.max(1, bh * .03)); }
            x += bw;
          }
          c.fillStyle = '#5a3820'; c.fillRect(0, y, sw, rh * .09);
          c.fillStyle = 'rgba(255,210,150,.18)'; c.fillRect(0, y, sw, Math.max(1, rh * .015));
          c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, y - rh, sw, rh * .12);
        }
        for (let x = -sw * .01; x < sw; x += sw / 3.1) { c.fillStyle = '#3d2614'; c.fillRect(x, 0, sw * .022, sh); c.fillStyle = 'rgba(255,200,140,.1)'; c.fillRect(x, 0, sw * .004, sh); }
        c.globalCompositeOperation = 'lighter';
        const m = Math.min(sw, sh);
        glow(c, sw * .12, sh * .12, m * .55, '255,170,80', .35);
        glow(c, sw * .88, sh * .12, m * .55, '255,170,80', .35);
        glow(c, sw * .5, sh * .45, m * .8, '255,190,120', .2);
        c.globalCompositeOperation = 'source-over';
        // area tengah lebih lembut (bayang hangat) agar subjek menonjol
        c.save(); c.translate(sw * .5, sh * .6); c.scale(1, 1.25); glow(c, 0, 0, Math.min(sw, sh) * .55, '40,24,12', .55); c.restore();
      });
      put(ctx, L, w, h);
      const m = Math.min(w, h);
      const Bm = layer(w, h, 6, 5, (c, sw, sh) => { // berkas sinar jendela
        const g = c.createLinearGradient(0, 0, sw * .6, sh);
        g.addColorStop(0, 'rgba(255,220,160,.22)'); g.addColorStop(1, 'rgba(255,220,160,0)');
        c.fillStyle = g; c.beginPath(); c.moveTo(sw * .05, 0); c.lineTo(sw * .3, 0); c.lineTo(sw * .75, sh); c.lineTo(sw * .35, sh); c.closePath(); c.fill();
      }, true);
      put(ctx, Bm, w, h, 'lighter');
      ctx.globalCompositeOperation = 'lighter';
      const r = rng(422);
      for (let i = 0; i < 90; i++) {
        const t = r(), y = t * h, x = w * (.05 + t * .3 + r() * .28), c = calm(x, y, w, h);
        ctx.fillStyle = 'rgba(255,230,180,' + ((.2 + r() * .5) * (.25 + .75 * c)).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(x, y, m * (.0015 + r() * .003), 0, TAU); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      bokehEdge(ctx, w, h, 423, 14, ['255,180,100', '255,220,160'], .02, .05, .22);
      fillLin(ctx, w, h, 0, 0, 0, h, [[0, 'rgba(10,5,2,.35)'], [.25, 'rgba(10,5,2,0)'], [.8, 'rgba(10,5,2,0)'], [1, 'rgba(10,5,2,.4)']]);
      vignette(ctx, w, h, .5); grain(ctx, w, h, 424, .035);
    } },

    { id: 'galaxy', name: 'Galaksi', cat: 'estetik', draw(ctx, w, h) {
      fillLin(ctx, w, h, 0, 0, w, h, [[0, '#070414'], [.5, '#0b0820'], [1, '#05030c']]);
      // pita galaksi diagonal di bagian atas-kiri; sudut kanan-bawah awan tipis
      const band = t => [(-.05 + t * 1.15), (.62 - t * .72)]; // dalam satuan w,h
      const N = layer(w, h, 8, 5, (c, sw, sh) => {
        const r = rng(431), m = Math.max(sw, sh);
        c.globalCompositeOperation = 'lighter';
        const hues = ['150,70,255', '255,70,180', '60,120,255', '40,220,230', '255,140,90'];
        for (let i = 0; i < 70; i++) {
          const t = r(), p = band(t), off = (r() - .5) * .22;
          glow(c, (p[0] + off * .5) * sw, (p[1] + off) * sh, m * (.04 + r() * .12), hues[Math.floor(r() * hues.length)], .34);
        }
        for (let i = 0; i < 14; i++) glow(c, sw * (.78 + r() * .3), sh * (.75 + r() * .3), m * (.05 + r() * .1), hues[i % 3], .2);
        for (let i = 0; i < 16; i++) { const p = band(r()); glow(c, p[0] * sw, p[1] * sh, m * .05, '255,240,230', .26); }
        c.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 18; i++) { const p = band(r()); glow(c, (p[0] + (r() - .5) * .1) * sw, (p[1] + (r() - .5) * .08) * sh, m * (.02 + r() * .05), '5,3,12', .45); }
      }, true);
      put(ctx, N, w, h);
      const r = rng(432), m = Math.min(w, h);
      for (let i = 0; i < 1400; i++) {
        let x, y;
        if (i % 2) { const p = band(r()); x = (p[0] + (r() - .5) * .25) * w; y = (p[1] + (r() - .5) * .3) * h; } else { x = r() * w; y = r() * h; }
        const a = (.2 + r() * .7) * (.35 + .65 * calm(x, y, w, h)), s = Math.max(1, m * (.0008 + r() * r() * .0025));
        ctx.fillStyle = 'rgba(' + (r() > .8 ? '200,220,255' : r() > .8 ? '255,220,200' : '255,255,255') + ',' + a.toFixed(2) + ')';
        ctx.fillRect(x, y, s, s);
      }
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 22; i++) {
        const x = r() * w, y = r() * h, c = calm(x, y, w, h); if (c < .5) continue;
        const s = m * (.008 + r() * .016);
        glow(ctx, x, y, s * 2, '190,210,255', .4);
        ctx.fillStyle = 'rgba(255,255,255,.9)'; star4(ctx, x, y, s);
        ctx.fillRect(x - s * 2.2, y - .5, s * 4.4, Math.max(1, m * .0008)); ctx.fillRect(x - .5, y - s * 2.2, Math.max(1, m * .0008), s * 4.4);
      }
      ctx.globalCompositeOperation = 'source-over';
      fillRad(ctx, w, h, w * .5, h * .68, m * .55, [[0, 'rgba(5,3,12,.45)'], [1, 'rgba(5,3,12,0)']]);
      vignette(ctx, w, h, .45); grain(ctx, w, h, 433, .03);
    } },

    /* ===================== KOTA & ALAM ===================== */
    { id: 'beach', name: 'Pantai Tropis', cat: 'kota', draw(ctx, w, h) {
      const m = Math.min(w, h), hz = h * .6, sx = w * .7, sy = hz - m * .04;
      fillLin(ctx, w, h, 0, 0, 0, hz, [[0, '#283a78'], [.35, '#7a5296'], [.7, '#f08a6a'], [1, '#ffd08a']]);
      fillRad(ctx, w, h, sx, sy, Math.max(w, h) * .6, [[0, 'rgba(255,220,150,.75)'], [.2, 'rgba(255,170,110,.35)'], [1, 'rgba(255,150,100,0)']]);
      const Cl = layer(w, h, 6, 3, (c, sw, sh) => {
        const r = rng(441);
        for (let i = 0; i < 14; i++) {
          const x = r() * sw, y = sh * (.08 + r() * .38), s = sw * (.06 + r() * .1);
          const g = c.createLinearGradient(0, y - s * .2, 0, y + s * .2); g.addColorStop(0, 'rgba(255,190,170,.55)'); g.addColorStop(1, 'rgba(150,80,130,.45)');
          c.fillStyle = g; c.beginPath(); c.ellipse(x, y, s * 1.6, s * .18, 0, 0, TAU); c.fill();
        }
      }, true);
      put(ctx, Cl, w, h);
      glow(ctx, sx, sy, m * .06, '255,250,225', 1);
      ctx.save(); ctx.beginPath(); ctx.rect(0, hz, w, h - hz); ctx.clip();
      fillLin(ctx, w, h, 0, hz, 0, h, [[0, '#e48a72'], [.25, '#7a5a8a'], [1, '#1f2550']]);
      const r = rng(442);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 90; i++) { // pantulan matahari
        const t = r(), y = hz + t * t * (h - hz), sp = (.02 + t * .12) * w, x = sx + (r() - .5) * sp * 2, lw = w * (.01 + r() * .04) * (1 - Math.abs(x - sx) / (sp + 1) * .7);
        ctx.fillStyle = 'rgba(255,215,150,' + ((.15 + r() * .45) * (1 - t * .6)).toFixed(2) + ')'; ctx.fillRect(x - lw / 2, y, lw, Math.max(1, h * .003));
      }
      for (let i = 0; i < 70; i++) { const y = hz + Math.pow(r(), 1.5) * (h - hz); ctx.fillStyle = 'rgba(255,200,200,' + (.05 + r() * .1).toFixed(2) + ')'; ctx.fillRect(r() * w, y, w * (.03 + r() * .1), Math.max(1, h * .002)); }
      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
      fillLin(ctx, w, h, 0, hz - h * .01, 0, hz + h * .02, [[0, 'rgba(255,220,180,0)'], [.5, 'rgba(255,220,180,.35)'], [1, 'rgba(255,220,180,0)']]);
      // pasir & buih
      ctx.beginPath(); ctx.moveTo(0, h * .87);
      for (let x = 0; x <= w; x += w / 40) ctx.lineTo(x, h * (.87 + Math.sin(x / w * 5) * .012 + (x / w) * .03));
      ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
      const sg = ctx.createLinearGradient(0, h * .86, 0, h); sg.addColorStop(0, '#d79a7a'); sg.addColorStop(1, '#6e4646'); ctx.fillStyle = sg; ctx.fill();
      ctx.strokeStyle = 'rgba(255,240,230,.55)'; ctx.lineWidth = Math.max(1, h * .004); ctx.stroke();
      const col = '#1b1222';
      palm(ctx, -w * .02, h * 1.02, w * .1, h * .2, m * .035, m * .34, 443, col);
      palm(ctx, w * .02, h * 1.02, w * .03, h * .48, m * .025, m * .22, 444, col);
      palm(ctx, w * 1.03, h * 1.02, w * .9, h * .26, m * .033, m * .3, 445, col);
      ctx.strokeStyle = 'rgba(40,25,50,.7)'; ctx.lineWidth = Math.max(1, m * .003); ctx.lineCap = 'round';
      [[.42, .16, 1], [.47, .19, .7], [.58, .12, .8]].forEach(b => { // burung
        const x = w * b[0], y = h * b[1], s = m * .018 * b[2];
        ctx.beginPath(); ctx.moveTo(x - s, y - s * .3); ctx.quadraticCurveTo(x - s * .4, y - s * .5, x, y); ctx.quadraticCurveTo(x + s * .4, y - s * .5, x + s, y - s * .3); ctx.stroke();
      });
      vignette(ctx, w, h, .35); grain(ctx, w, h, 446, .03);
    } },

    { id: 'mountain', name: 'Gunung Senja', cat: 'kota', draw(ctx, w, h) {
      fillLin(ctx, w, h, 0, 0, 0, h, [[0, '#2a2858'], [.3, '#6e5690'], [.55, '#e99a92'], [.72, '#ffd2a2'], [1, '#ffe2bd']]);
      const m = Math.min(w, h);
      fillRad(ctx, w, h, w * .5, h * .55, Math.max(w, h) * .45, [[0, 'rgba(255,236,200,.8)'], [.25, 'rgba(255,200,160,.35)'], [1, 'rgba(255,200,160,0)']]);
      const r = rng(451);
      for (let i = 0; i < 40; i++) { ctx.fillStyle = 'rgba(255,255,255,' + (.2 + r() * .5).toFixed(2) + ')'; ctx.fillRect(r() * w, r() * h * .25, Math.max(1, w / 1000), Math.max(1, w / 1000)); }
      const cols = [['#c79db4', '#f2c2b4'], ['#a27b9e', '#e2aeb0'], ['#7a5d88', '#c49aa8'], ['#54436e', '#8e7494'], ['#352b52', '#5a4a6e'], ['#1d1832', '#2a2240']];
      cols.forEach((c, i) => {
        const base = h * (.44 + i * .085), amp = h * (.17 - i * .013), a = mpd(452 + i, 8, .62), N = a.length - 1;
        const vc = .5 + (i % 2 ? .08 : -.06), rp = rng(460 + i), pk = [rp(), rp(), rp()];
        ctx.beginPath(); ctx.moveTo(0, h);
        for (let k = 0; k <= N; k++) {
          const t = k / N, x = t * w, side = Math.min(1, Math.abs(t - vc) * 2.2);
          let peak = 0; // puncak runcing
          pk.forEach((p, j) => { const d = Math.abs(t - p) * (5 + j * 2); peak = Math.max(peak, 1 - d); });
          ctx.lineTo(x, base - amp * (.1 + side * .6 + Math.max(0, peak) * .45 * (.4 + side)) - a[k] * amp * .9);
        }
        ctx.lineTo(w, h); ctx.closePath();
        const g = ctx.createLinearGradient(0, base - amp, 0, base + h * .18); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]);
        ctx.fillStyle = g; ctx.fill();
        if (i < cols.length - 1) fillLin(ctx, w, h, 0, base - h * .02, 0, base + h * .1, [[0, 'rgba(255,225,215,0)'], [.6, 'rgba(255,225,215,.28)'], [1, 'rgba(255,225,215,0)']]);
      });
      ctx.strokeStyle = 'rgba(40,30,60,.7)'; ctx.lineWidth = Math.max(1, m * .0028); ctx.lineCap = 'round';
      [[.2, .2, 1], [.24, .23, .7], [.78, .17, .85], [.82, .2, .6]].forEach(b => {
        const x = w * b[0], y = h * b[1], s = m * .017 * b[2];
        ctx.beginPath(); ctx.moveTo(x - s, y - s * .3); ctx.quadraticCurveTo(x - s * .4, y - s * .5, x, y); ctx.quadraticCurveTo(x + s * .4, y - s * .5, x + s, y - s * .3); ctx.stroke();
      });
      bokehEdge(ctx, w, h, 458, 10, ['255,220,180'], .02, .05, .18);
      vignette(ctx, w, h, .35); grain(ctx, w, h, 459, .03);
    } },

    { id: 'flower-garden', name: 'Taman Bunga', cat: 'kota', draw(ctx, w, h) {
      fillLin(ctx, w, h, 0, 0, 0, h, [[0, '#94c4ee'], [.45, '#d8d6f6'], [.72, '#ffe2ea'], [1, '#fff0e0']]);
      fillRad(ctx, w, h, w * .85, h * .05, Math.max(w, h) * .6, [[0, 'rgba(255,248,220,.85)'], [.3, 'rgba(255,240,210,.3)'], [1, 'rgba(255,240,210,0)']]);
      const Bg = layer(w, h, 6, 3, (c, sw, sh) => {
        const r = rng(461);
        for (let i = 0; i < 6; i++) { // awan lembut berlapis
          const x = sw * (i / 5) + (r() - .5) * sw * .15, y = sh * (.08 + r() * .26), s = Math.min(sw, sh) * (.1 + r() * .06);
          for (let k = 0; k < 7; k++) {
            const px = x + (k - 3) * s * .45, py = y + (Math.abs(k - 3) * .12 - r() * .3) * s, pr = s * (.6 + r() * .4);
            const g = c.createRadialGradient(px, py, 0, px, py, pr);
            g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.6, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)');
            c.fillStyle = g; c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fill();
          }
        }
        c.fillStyle = '#b4d39a'; c.beginPath(); c.moveTo(0, sh);
        for (let x = 0; x <= sw; x += sw / 30) c.lineTo(x, sh * (.66 + Math.sin(x / sw * 4 + 1) * .03));
        c.lineTo(sw, sh); c.closePath(); c.fill();
        const fc = ['255,170,200', '255,230,120', '255,255,255', '200,160,255', '255,140,150'];
        for (let i = 0; i < 260; i++) { const x = r() * sw, y = sh * (.66 + Math.pow(r(), .8) * .34); glow(c, x, y, sw * (.004 + (y / sh - .6) * .03), fc[Math.floor(r() * fc.length)], .9); }
      });
      put(ctx, Bg, w, h);
      // bunga depan buram (kedalaman) di bawah & sudut atas
      const Fg = layer(w, h, 4, 4, (c, sw, sh) => {
        const r = rng(462), m = Math.min(sw, sh);
        const pal = [['#ffb3c8', '#ff7fa6'], ['#fff3f6', '#ffd0dc'], ['#ffe08a', '#ffbf47'], ['#d9c2ff', '#a98bff']];
        for (let i = 0; i < 34; i++) {
          const left = i % 2 === 0, x = left ? sw * Math.pow(r(), 1.4) * .4 : sw * (1 - Math.pow(r(), 1.4) * .4), y = sh * (.78 + r() * .26), R = m * (.05 + r() * .06);
          c.strokeStyle = '#6f9a5a'; c.lineWidth = Math.max(1, m * .008); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * m * .05, sh); c.stroke();
          leaf(c, x, y + R * 1.5, R * 1.6, -Math.PI / 2 + (left ? -.8 : .8) + (r() - .5) * .5, '#8fbf72', '#5f8f50');
          const p = pal[Math.floor(r() * pal.length)];
          daisy(c, x, y, R, p[0], p[1], 7 + Math.floor(r() * 4), r() * TAU);
        }
        [[0, 0], [sw, 0]].forEach((p, k) => { for (let i = 0; i < 6; i++) { const x = p[0] + (k ? -1 : 1) * r() * sw * .14, y = r() * sh * .18; daisy(c, x, y, m * (.07 + r() * .05), 'rgba(255,190,210,.8)', '#ff9db8', 8, r() * TAU); } });
      }, true);
      put(ctx, Fg, w, h);
      // bunga tajam di sudut bawah
      const r = rng(463), m = Math.min(w, h);
      [[w * .06, h * .93, 1.1, 0], [w * .17, h * .99, .8, 1], [w * .94, h * .92, 1.05, 2], [w * .84, h * 1.0, .75, 0], [w * .02, h * .78, .7, 3], [w * .985, h * .76, .7, 1]].forEach(f => {
        const R = m * .06 * f[2], pal = [['#fff8fa', '#ffcf3e'], ['#ff9fbd', '#ffd36b'], ['#ffd2df', '#f5b33d'], ['#c7b2ff', '#ffe08a']][f[3]];
        leaf(ctx, f[0], f[1] + R * .9, R * 2.2, -Math.PI / 2 - .9 + r() * .4, '#87b86b', '#4f7f45');
        leaf(ctx, f[0], f[1] + R * .9, R * 2, -Math.PI / 2 + .7 + r() * .4, '#87b86b', '#4f7f45');
        ctx.save(); ctx.shadowColor = 'rgba(120,60,80,.25)'; ctx.shadowBlur = R * .4; ctx.shadowOffsetY = R * .1;
        daisy(ctx, f[0], f[1], R, pal[0], pal[1], 12, r() * TAU); ctx.restore();
      });
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h, c = calm(x, y, w, h); if (c < .35) continue; glow(ctx, x, y, m * (.004 + r() * .01), '255,250,220', .7 * c); }
      bokehEdge(ctx, w, h, 464, 14, ['255,240,220', '255,220,235'], .03, .08, .25);
      ctx.globalCompositeOperation = 'source-over';
      vignette(ctx, w, h, .15, '120,80,100'); grain(ctx, w, h, 465, .02);
    } },

    /* ===================== TECH ===================== */
    { id: 'gadget-store', name: 'Toko Gadget', cat: 'tech', draw(ctx, w, h) {
      const L = layer(w, h, 5, 2.2, (c, sw, sh) => {
        const vx = sw * .5, vy = sh * .44, F = sw * .5, Z = 3.4;
        const P = (X, Y, z) => [vx + X * F / z, vy + Y * F / z];
        const quad = (a, b, cc, d, fill) => { c.fillStyle = fill; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(cc[0], cc[1]); c.lineTo(d[0], d[1]); c.closePath(); c.fill(); };
        const YC = -.75, YF = .82;
        c.fillStyle = '#d7dce3'; c.fillRect(0, 0, sw, sh);
        // plafon & lantai
        quad(P(-1, YC, .3), P(1, YC, .3), P(1, YC, Z), P(-1, YC, Z), '#eef1f5');
        const fg = c.createLinearGradient(0, vy, 0, sh); fg.addColorStop(0, '#c9ced6'); fg.addColorStop(1, '#eef0f3');
        quad(P(-1, YF, .3), P(1, YF, .3), P(1, YF, Z), P(-1, YF, Z), fg);
        // dinding samping
        [-1, 1].forEach(s => quad(P(s, YC, .3), P(s, YC, Z), P(s, YF, Z), P(s, YF, .3), s < 0 ? '#e3e7ec' : '#dfe3e9'));
        // dinding belakang + layar besar generik
        const b0 = P(-1, YC, Z), b1 = P(1, YF, Z);
        c.fillStyle = '#f3f5f8'; c.fillRect(b0[0], b0[1], b1[0] - b0[0], b1[1] - b0[1]);
        const s0 = P(-.55, -.45, Z), s1 = P(.55, .05, Z);
        const sg = c.createLinearGradient(s0[0], s0[1], s1[0], s1[1]); sg.addColorStop(0, '#6aa8ff'); sg.addColorStop(.5, '#a77bff'); sg.addColorStop(1, '#ff7ab8');
        c.fillStyle = sg; c.fillRect(s0[0], s0[1], s1[0] - s0[0], s1[1] - s0[1]);
        const r = rng(471);
        const screenCol = () => { const hh = [210, 260, 190, 320, 30, 160][Math.floor(r() * 6)]; return 'hsl(' + hh + ',90%,' + (55 + r() * 20).toFixed(0) + '%)'; };
        // rak produk di dinding samping (+ pantulan di lantai mengkilap)
        const items = [];
        [-1, 1].forEach(s => {
          for (let z = .55; z < Z - .2; z += .32) {
            [-.38, -.05, .28].forEach(Y => {
              for (let k = 0; k < 3; k++) {
                const z0 = z + k * .095, z1 = z0 + .07, laptop = r() > .45, col = screenCol();
                items.push([s * .985, Y, z0, z1, laptop, col]);
              }
              items.push(['shelf', s, Y + .02, z, z + .3]);
            });
          }
        });
        const drawItems = (mirror, alpha) => {
          c.globalAlpha = alpha;
          items.forEach(it => {
            const my = Y => mirror ? 2 * YF - Y : Y;
            if (it[0] === 'shelf') { quad(P(it[1], my(it[2]), it[3]), P(it[1], my(it[2]), it[4]), P(it[1], my(it[2] + .015), it[4]), P(it[1], my(it[2] + .015), it[3]), '#b9c0ca'); return; }
            const [X, Y, z0, z1, laptop, col] = it;
            if (laptop) {
              quad(P(X, my(Y - .13), z0), P(X, my(Y - .13), z1), P(X, my(Y), z1), P(X, my(Y), z0), col);
              quad(P(X, my(Y), z0), P(X, my(Y), z1), P(X, my(Y + .015), z1), P(X, my(Y + .015), z0), '#9aa3ad');
            } else {
              const zc = (z0 + z1) / 2;
              quad(P(X, my(Y - .1), zc - .018), P(X, my(Y - .1), zc + .018), P(X, my(Y + .01), zc + .018), P(X, my(Y + .01), zc - .018), col);
            }
          });
          c.globalAlpha = 1;
        };
        drawItems(false, 1);
        c.save(); c.beginPath(); const f0 = P(-1, YF, .3), f1 = P(1, YF, .3), f2 = P(1, YF, Z), f3 = P(-1, YF, Z);
        c.moveTo(f0[0], f0[1]); c.lineTo(f1[0], f1[1]); c.lineTo(f2[0], f2[1]); c.lineTo(f3[0], f3[1]); c.closePath(); c.clip();
        drawItems(true, .22);
        const rs0 = P(-.55, 2 * YF - .05, Z), rs1 = P(.55, 2 * YF + .45, Z);
        c.globalAlpha = .25; c.fillStyle = sg; c.fillRect(rs0[0], rs0[1], rs1[0] - rs0[0], rs1[1] - rs0[1]); c.globalAlpha = 1;
        c.restore();
        // meja display di kiri-kanan
        [-1, 1].forEach(s => {
          const X0 = s * .5, X1 = s * .8, Yt = .42, z0 = 1.3, z1 = 2.2;
          quad(P(X0, Yt, z0), P(X1, Yt, z0), P(X1, Yt, z1), P(X0, Yt, z1), '#ffffff');
          quad(P(X0, Yt, z0), P(X1, Yt, z0), P(X1, YF, z0), P(X0, YF, z0), '#e6e9ee');
          quad(P(X0, Yt, z0), P(X0, Yt, z1), P(X0, YF, z1), P(X0, YF, z0), '#d9dde3');
          for (let k = 0; k < 3; k++) {
            const z = z0 + .15 + k * .26, X = (X0 + X1) / 2 + (r() - .5) * .1;
            quad(P(X - .1, Yt - .14, z), P(X + .1, Yt - .14, z), P(X + .1, Yt - .005, z), P(X - .1, Yt - .005, z), screenCol());
          }
        });
        // lampu strip plafon
        c.globalCompositeOperation = 'lighter';
        [-.6, 0, .6].forEach(X => { for (let z = .4; z < Z; z += .45) quad(P(X - .05, YC, z), P(X + .05, YC, z), P(X + .05, YC, z + .3), P(X - .05, YC, z + .3), 'rgba(255,255,255,.9)'); });
        const m = Math.min(sw, sh);
        glow(c, vx, vy - sh * .05, m * .5, '200,220,255', .35);
        c.globalCompositeOperation = 'source-over';
      });
      put(ctx, L, w, h);
      const m = Math.min(w, h);
      bokehEdge(ctx, w, h, 472, 26, ['255,255,255', '170,210,255', '210,190,255'], .015, .05, .4);
      ctx.globalCompositeOperation = 'screen';
      fillLin(ctx, w, h, 0, 0, 0, h * .35, [[0, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]);
      ctx.globalCompositeOperation = 'source-over';
      fillRad(ctx, w, h, w * .5, h * .58, m * .6, [[0, 'rgba(240,243,247,.35)'], [1, 'rgba(240,243,247,0)']]);
      vignette(ctx, w, h, .3, '20,30,50'); grain(ctx, w, h, 473, .025);
    } },

    /* ===================== SPESIAL ===================== */
    { id: 'hari-ibu', name: 'Hari Ibu', cat: 'spesial', draw(ctx, w, h) {
      const m = Math.min(w, h);
      fillLin(ctx, w, h, 0, 0, w * .4, h, [[0, '#ffe3e6'], [.5, '#ffd2d6'], [1, '#ffc7bb']]);
      fillRad(ctx, w, h, w * .5, h * .42, Math.max(w, h) * .55, [[0, 'rgba(255,248,240,.9)'], [.45, 'rgba(255,240,232,.45)'], [1, 'rgba(255,240,232,0)']]);
      // bokeh lembut & berkas cahaya hangat
      const B = layer(w, h, 6, 3, (c, sw, sh) => {
        c.globalCompositeOperation = 'lighter';
        const g = c.createLinearGradient(sw * .2, 0, sw * .5, sh);
        g.addColorStop(0, 'rgba(255,235,210,.35)'); g.addColorStop(1, 'rgba(255,235,210,0)');
        c.fillStyle = g; c.beginPath(); c.moveTo(sw * .3, 0); c.lineTo(sw * .55, 0); c.lineTo(sw * .75, sh); c.lineTo(sw * .45, sh); c.closePath(); c.fill();
      }, true);
      put(ctx, B, w, h, 'screen');
      ctx.globalCompositeOperation = 'screen';
      discs(ctx, w, h, 481, 26, '255,240,236', .025, .07, .6);
      ctx.globalCompositeOperation = 'source-over';
      bokehEdge(ctx, w, h, 482, 16, ['255,220,200', '255,200,215', '255,236,200'], .03, .08, .3);
      // kelopak jatuh
      const rp = rng(483);
      for (let i = 0; i < 46; i++) {
        const x = rp() * w, y = rp() * h, c = calm(x, y, w, h), s = m * (.01 + rp() * .016), a = rp() * TAU;
        if (c < .25) { rp(); continue; }
        ctx.globalAlpha = (.55 + rp() * .4) * c;
        petal(ctx, x, y, s, a, '#ffe9ee', i % 3 ? '#f58fa8' : '#e2607e');
      }
      ctx.globalAlpha = 1;
      // rangkaian bunga di sudut
      const roses = [['#ffc2cf', '#ec6f8f', '#b8304f'], ['#ffe6e6', '#f7a8b8', '#d0607a'], ['#fff6f0', '#f6dccf', '#d9a08c'], ['#ff9fb1', '#d8405e', '#8f1f37']];
      const carns = [['#ffd6df', '#ff8fa8', '#d44a6a'], ['#ffb0b8', '#e0344f', '#9a1b30'], ['#fff2f4', '#ffc7d2', '#ec8ea4']];
      const corner = (cx, cy, S, a0, a1, seed) => {
        const r = rng(seed);
        for (let i = 0; i < 16; i++) { // daun
          const a = a0 + r() * (a1 - a0), d = S * r() * .45;
          leaf(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, S * (.32 + r() * .26), a + (r() - .5) * .5, r() > .4 ? '#8fb98a' : '#a7c7a0', '#4f7d58');
        }
        ctx.fillStyle = 'rgba(255,255,255,.9)'; // gipsofila
        for (let i = 0; i < 46; i++) { const a = a0 + r() * (a1 - a0), d = S * (.3 + r() * .65); ctx.globalAlpha = .6 + r() * .4; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, m * (.003 + r() * .004), 0, TAU); ctx.fill(); }
        ctx.globalAlpha = 1;
        const fl = [];
        for (let i = 0; i < 6; i++) fl.push([a0 + (i + .5) / 6 * (a1 - a0) + (r() - .5) * .2, S * (.42 + r() * .3), S * (.1 + r() * .07)]);
        fl.push([(a0 + a1) / 2 - .35, S * .22, S * .2]); fl.push([(a0 + a1) / 2 + .35, S * .2, S * .19]);
        fl.forEach((f, i) => {
          const x = cx + Math.cos(f[0]) * f[1], y = cy + Math.sin(f[0]) * f[1];
          if (i % 3 === 1) carnation(ctx, x, y, f[2], carns[Math.floor(r() * carns.length)], seed + i);
          else rose(ctx, x, y, f[2], roses[Math.floor(r() * roses.length)], r() * TAU);
        });
      };
      corner(0, 0, m * .46, 0, Math.PI / 2, 484);
      corner(w, h, m * .44, Math.PI, Math.PI * 1.5, 485);
      corner(w, 0, m * .27, Math.PI / 2, Math.PI, 486);
      corner(0, h, m * .25, -Math.PI / 2, 0, 487);
      ctx.globalCompositeOperation = 'lighter';
      const rs = rng(488);
      for (let i = 0; i < 22; i++) { const x = rs() * w, y = rs() * h, c = calm(x, y, w, h); if (c < .45) continue; const s = m * (.005 + rs() * .01); glow(ctx, x, y, s * 2.6, '255,225,200', .35); ctx.fillStyle = 'rgba(255,250,240,.9)'; star4(ctx, x, y, s); }
      ctx.globalCompositeOperation = 'source-over';
      vignette(ctx, w, h, .2, '170,70,95'); grain(ctx, w, h, 489, .02);
    } },

    { id: 'ramadan-lantern', name: 'Lentera Ramadan', cat: 'spesial', draw(ctx, w, h) {
      const m = Math.min(w, h);
      fillLin(ctx, w, h, 0, 0, 0, h, [[0, '#02191e'], [.55, '#063f46'], [1, '#0a5357']]);
      fillRad(ctx, w, h, w * .5, h * .55, Math.max(w, h) * .55, [[0, 'rgba(30,130,125,.4)'], [1, 'rgba(30,130,125,0)']]);
      // pola bintang geometris samar di tepi
      const g8 = m * .09, r0 = rng(491);
      ctx.lineWidth = Math.max(1, m / 900);
      for (let y = g8 / 2; y < h; y += g8) for (let x = g8 / 2; x < w; x += g8) {
        const c = calm(x, y, w, h); if (c < .2) continue;
        ctx.strokeStyle = 'rgba(214,180,110,' + (.07 * c).toFixed(3) + ')';
        const s = g8 * .32;
        ctx.strokeRect(x - s, y - s, s * 2, s * 2);
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.strokeRect(-s, -s, s * 2, s * 2); ctx.restore();
      }
      for (let i = 0; i < 160; i++) { const x = r0() * w, y = r0() * h * .7; ctx.fillStyle = 'rgba(255,245,220,' + ((.2 + r0() * .6) * (.3 + .7 * calm(x, y, w, h))).toFixed(2) + ')'; const s = Math.max(1, m * (.001 + r0() * .0018)); ctx.fillRect(x, y, s, s); }
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) { const x = r0() * w, y = r0() * h * .6; if (calm(x, y, w, h) < .5) continue; const s = m * (.006 + r0() * .01); glow(ctx, x, y, s * 2.5, '255,230,170', .35); ctx.fillStyle = 'rgba(255,250,230,.9)'; star4(ctx, x, y, s); }
      ctx.globalCompositeOperation = 'source-over';
      crescent(ctx, w * .8, h * .17, m * .065, w, h);
      // siluet masjid di sudut bawah
      const sil = '#021418';
      fillLin(ctx, w, h, 0, h * .8, 0, h, [[0, 'rgba(2,20,24,0)'], [1, 'rgba(2,20,24,.6)']]);
      mosque(ctx, w * .1, h, m * .3, sil); mosque(ctx, w * .92, h, m * .24, sil);
      ctx.fillStyle = sil; ctx.fillRect(0, h * .985, w, h * .02);
      // lentera gantung
      const lt = [[.07, .3, 1.05], [.19, .15, .78], [.3, .06, .55], [.66, .05, .55], [.9, .3, 1.0]];
      lt.forEach((l, i) => lantern(ctx, w * l[0], 0, h * l[1], m * .2 * l[2], 492 + i));
      bokehEdge(ctx, w, h, 497, 18, ['255,200,110', '255,170,80'], .015, .05, .3);
      vignette(ctx, w, h, .45); grain(ctx, w, h, 498, .03);
    } },

    { id: 'merah-putih', name: 'Merah Putih', cat: 'spesial', draw(ctx, w, h) {
      const m = Math.min(w, h);
      fillLin(ctx, w, h, 0, 0, 0, h, [[0, '#fff7f2'], [.6, '#fde9e4'], [1, '#f6d6d0']]);
      fillRad(ctx, w, h, w * .5, h * .45, Math.max(w, h) * .55, [[0, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']]);
      [[0, 0], [w, 0], [0, h], [w, h]].forEach(p => fillRad(ctx, w, h, p[0], p[1], m * .6, [[0, 'rgba(225,60,70,.22)'], [1, 'rgba(225,60,70,0)']]));
      // bendera berkibar di kiri & kanan atas
      const flag = (px, top, len, fh, dir, seed) => {
        const r = rng(seed), A = fh * .16, N = 50;
        ctx.fillStyle = 'rgba(120,40,40,.12)';
        ctx.fillRect(px - m * .004 + m * .006, top + m * .01, m * .009, h * 1.1);
        const pole = ctx.createLinearGradient(px - m * .006, 0, px + m * .006, 0); pole.addColorStop(0, '#8a8f96'); pole.addColorStop(.5, '#f4f6f8'); pole.addColorStop(1, '#7a7f86');
        ctx.fillStyle = pole; ctx.fillRect(px - m * .005, top - m * .02, m * .01, h * 1.1);
        ctx.fillStyle = '#e8c35a'; ctx.beginPath(); ctx.arc(px, top - m * .025, m * .011, 0, TAU); ctx.fill();
        const ph = r() * TAU, f = 2.4 * Math.PI;
        const off = u => Math.sin(u * f + ph) * A * u + u * fh * .1;
        const X = u => px + dir * u * len * (1 - .06 * u * u), Y = (u, v) => top + off(u) + v * fh * (1 - .05 * u);
        const edge = (v0, v1) => {
          ctx.beginPath();
          for (let i = 0; i <= N; i++) { const u = i / N; i ? ctx.lineTo(X(u), Y(u, v0)) : ctx.moveTo(X(u), Y(u, v0)); }
          for (let i = N; i >= 0; i--) { const u = i / N; ctx.lineTo(X(u), Y(u, v1)); }
          ctx.closePath();
        };
        edge(0, 1); ctx.fillStyle = '#f7f5f4'; ctx.fill();
        ctx.save(); ctx.shadowColor = 'transparent'; edge(0, 1); ctx.clip();
        edge(-.02, .5); ctx.fillStyle = '#d71a2a'; ctx.fill();
        const g = ctx.createLinearGradient(px, 0, px + dir * len, 0); // lipatan kain: terang-gelap
        for (let i = 0; i <= 24; i++) {
          const u = i / 24, s = Math.cos(u * f + ph) * Math.min(1, u * 2.5);
          g.addColorStop(u, s > 0 ? 'rgba(255,255,255,' + (s * .28).toFixed(3) + ')' : 'rgba(60,0,10,' + (-s * .3).toFixed(3) + ')');
        }
        ctx.fillStyle = g; ctx.fillRect(Math.min(px, px + dir * len) - 2, top - fh, len + 4, fh * 3);
        ctx.restore();
      };
      const fl = Math.min(w * .3, m * .5), fhh = fl * .62;
      ctx.save(); ctx.shadowColor = 'rgba(120,30,40,.25)'; ctx.shadowBlur = m * .02; ctx.shadowOffsetY = m * .008;
      flag(w * .045, h * .08, fl, fhh, 1, 501);
      flag(w * .955, h * .08, fl, fhh, -1, 502);
      ctx.restore();
      // umbul-umbul segitiga
      const bunting = (x0, y0, x1, y1, sag, n, seed) => {
        const r = rng(seed), Pt = t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)];
        ctx.strokeStyle = 'rgba(120,80,70,.7)'; ctx.lineWidth = Math.max(1, m * .002);
        ctx.beginPath(); for (let i = 0; i <= 30; i++) { const p = Pt(i / 30); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke();
        for (let i = 0; i < n; i++) {
          const a = Pt((i + .15) / n), b = Pt((i + .85) / n), tw = (r() - .5) * .15, L = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.15;
          const mx = (a[0] + b[0]) / 2 + tw * L, my = (a[1] + b[1]) / 2 + L;
          ctx.fillStyle = 'rgba(100,30,30,.15)'; ctx.beginPath(); ctx.moveTo(a[0], a[1] + L * .05); ctx.lineTo(b[0], b[1] + L * .05); ctx.lineTo(mx + L * .04, my + L * .06); ctx.closePath(); ctx.fill();
          const g = ctx.createLinearGradient(a[0], a[1], mx, my);
          if (i % 2) { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e9e4e2'); } else { g.addColorStop(0, '#e2283a'); g.addColorStop(1, '#a8121f'); }
          ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(mx, my); ctx.closePath(); ctx.fill();
        }
      };
      const bx0 = w * .045 + fl * .98, bx1 = w * .955 - fl * .98;
      if (bx1 - bx0 > w * .1) bunting(bx0, h * .1, bx1, h * .1, h * .07, Math.max(4, Math.round((bx1 - bx0) / (m * .07))), 503);
      bunting(-w * .02, h * .5, w * .2, h * .98, -h * .03, 6, 504);
      bunting(w * 1.02, h * .5, w * .8, h * .98, -h * .03, 6, 505);
      confetti(ctx, w, h, 506, 160, ['#e2283a', '#ffffff', '#f2c14e', '#c81d2c'], .009);
      ctx.globalCompositeOperation = 'lighter';
      const r = rng(507);
      for (let i = 0; i < 16; i++) { const x = r() * w, y = r() * h, c = calm(x, y, w, h); if (c < .5) continue; const s = m * (.006 + r() * .01); glow(ctx, x, y, s * 2.4, '255,210,140', .3); ctx.fillStyle = 'rgba(255,240,200,.9)'; star4(ctx, x, y, s); }
      ctx.globalCompositeOperation = 'source-over';
      vignette(ctx, w, h, .14, '150,30,40'); grain(ctx, w, h, 508, .02);
    } }
  ];

  list.forEach(b => PB.BACKGROUNDS.push(b));
})();
