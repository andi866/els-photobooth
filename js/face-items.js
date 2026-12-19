/* Aksesori filter wajah live (ala TikTok) — semua gambar digambar sendiri dengan canvas (vektor), tanpa aset luar.
 * Setiap item digambar di "bingkai wajah" lokal: titik (0,0) = tengah kedua mata, sumbu x = garis mata (kiri→kanan layar),
 * sumbu y ke bawah (dagu). Ukuran memakai F.W (lebar wajah) sehingga aksesori ikut membesar/mengecil & miring sesuai wajah.
 * F: { W, H, E, eyeL, eyeR, browY, top, headTop, chin, nose, noseBase, lipTop, lipUp, lipLow, mouthL, mouthR,
 *      cheekL, cheekR, earL, earR, oval[], mouthOpen, yaw } — semua titik {x,y} di bingkai lokal. */
(function () {
  const TAU = Math.PI * 2;
  const lerp = (a, b, k) => a + (b - a) * k;

  /* ---------- bentuk dasar ---------- */
  function heartPath(c, x, y, s) {
    c.beginPath();
    c.moveTo(x, y + s * .38);
    c.bezierCurveTo(x - s * .62, y - s * .05, x - s * .42, y - s * .62, x, y - s * .24);
    c.bezierCurveTo(x + s * .42, y - s * .62, x + s * .62, y - s * .05, x, y + s * .38);
    c.closePath();
  }
  function heart(c, x, y, s, a, col1, col2) {
    c.save(); c.globalAlpha *= a == null ? 1 : a;
    const g = c.createRadialGradient(x - s * .18, y - s * .22, s * .04, x, y, s * .7);
    g.addColorStop(0, col1 || '#ffc2d6'); g.addColorStop(.45, col2 || '#ff3d77'); g.addColorStop(1, '#c2124f');
    heartPath(c, x, y, s); c.fillStyle = g; c.fill();
    c.fillStyle = 'rgba(255,255,255,.75)';
    c.beginPath(); c.ellipse(x - s * .2, y - s * .2, s * .1, s * .06, -.6, 0, TAU); c.fill();
    c.restore();
  }
  function starPath(c, x, y, r, rot, pts, inner) {
    const n = pts || 5, ri = r * (inner || .46);
    c.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const rr = i % 2 ? ri : r, a = rot + i * Math.PI / n - Math.PI / 2;
      c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath();
  }
  function star(c, x, y, r, rot, a) {
    c.save(); c.globalAlpha *= a == null ? 1 : a;
    const g = c.createRadialGradient(x - r * .2, y - r * .25, r * .05, x, y, r);
    g.addColorStop(0, '#fffbe0'); g.addColorStop(.5, '#ffd23f'); g.addColorStop(1, '#f59e0b');
    starPath(c, x, y, r, rot); c.fillStyle = g; c.fill();
    c.lineWidth = r * .1; c.strokeStyle = 'rgba(180,100,0,.55)'; c.lineJoin = 'round'; c.stroke();
    c.restore();
  }
  function sparkle(c, x, y, r, a, col) {
    c.save(); c.globalAlpha *= a; c.fillStyle = col || '#fff';
    c.beginPath();
    c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r);
    c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
    c.restore();
  }
  function roundRectPath(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  // titik tengah kepala & elips kepala di bingkai lokal
  const headEllipse = F => ({ cx: (F.earL.x + F.earR.x) / 2, cy: (F.top.y + F.chin.y) / 2, rx: F.W / 2, ry: (F.chin.y - F.top.y) / 2 });

  /* ---------- KEPALA ---------- */
  function drawHearts(c, F, t) {
    const W = F.W, cx = F.headTop.x, cy = F.headTop.y - W * .08, n = 6, list = [];
    for (let i = 0; i < n; i++) {
      const ph = t * 1.7 + i * TAU / n, depth = Math.sin(ph);
      list.push({ x: cx + Math.cos(ph) * W * .62, y: cy + depth * W * .13 - Math.sin(t * 3 + i) * W * .03, s: W * (.22 + .07 * depth), d: depth, a: .8 + .2 * depth });
    }
    list.sort((a, b) => a.d - b.d).forEach(h => heart(c, h.x, h.y, h.s, h.a));
    // hati kecil melayang naik
    for (let k = 0; k < 5; k++) {
      const life = (t * .45 + k / 5) % 1, x = cx + Math.sin(k * 2.3 + t * 1.3) * W * .45, y = cy - W * .1 - life * W * .55;
      heart(c, x, y, W * (.1 + .06 * (1 - life)), (1 - life) * .9, '#ffe0ec', '#ff6b9d');
    }
  }
  function drawStars(c, F, t) {
    const W = F.W, cx = F.headTop.x, cy = F.headTop.y + W * .02, n = 5, list = [];
    for (let i = 0; i < n; i++) {
      const ph = t * 2.6 + i * TAU / n, depth = Math.sin(ph);
      list.push({ x: cx + Math.cos(ph) * W * .56, y: cy + depth * W * .11, r: W * (.11 + .035 * depth), d: depth, rot: t * 3 + i });
    }
    // jejak lingkaran
    c.save(); c.strokeStyle = 'rgba(255,230,120,.35)'; c.lineWidth = W * .012;
    c.beginPath(); c.ellipse(cx, cy, W * .56, W * .11, 0, 0, TAU); c.stroke(); c.restore();
    list.sort((a, b) => a.d - b.d).forEach(s => star(c, s.x, s.y, s.r, s.rot, .7 + .3 * s.d));
    for (let k = 0; k < 4; k++) sparkle(c, cx + Math.cos(k * 1.7 + t) * W * .62, cy + Math.sin(k * 2.1 + t * 1.4) * W * .18, W * .035, .5 + .5 * Math.sin(t * 5 + k * 2));
  }
  function drawCrown(c, F, t) {
    const W = F.W, w = W * .74, h = W * .38, bx = F.headTop.x, by = F.headTop.y + W * .14; // dasar mahkota
    const x0 = bx - w / 2;
    const g = c.createLinearGradient(0, by - h, 0, by);
    g.addColorStop(0, '#fff6c2'); g.addColorStop(.45, '#f7c843'); g.addColorStop(1, '#b7791f');
    c.save(); c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x0, by);
    const spikes = 5;
    for (let i = 0; i <= spikes; i++) {
      const x = x0 + w * i / spikes, tip = i % 2 === 0 ? h : h * .78;
      if (i > 0) c.lineTo(x - w / spikes / 2, by - h * .42);
      c.lineTo(x, by - tip);
    }
    c.lineTo(x0 + w, by); c.closePath();
    c.fillStyle = g; c.fill(); c.lineWidth = W * .014; c.strokeStyle = '#8a5a12'; c.stroke();
    // pita bawah
    roundRectPath(c, x0 - W * .01, by - h * .2, w + W * .02, h * .26, h * .08);
    const g2 = c.createLinearGradient(0, by - h * .2, 0, by + h * .06); g2.addColorStop(0, '#ffe38a'); g2.addColorStop(1, '#c58b1c');
    c.fillStyle = g2; c.fill(); c.stroke();
    // permata
    const gems = ['#ff3d77', '#3b82f6', '#22c55e', '#3b82f6', '#ff3d77'];
    gems.forEach((col, i) => {
      const x = x0 + w * (i + .5) / 5, y = by - h * .07;
      c.fillStyle = col; c.beginPath(); c.ellipse(x, y, W * .028, W * .022, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(x - W * .008, y - W * .007, W * .007, 0, TAU); c.fill();
    });
    for (let i = 0; i <= spikes; i += 2) {
      const x = x0 + w * i / spikes, y = by - h;
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, W * .028, 0, TAU); c.fill();
      c.fillStyle = '#ff9fc0'; c.beginPath(); c.arc(x, y, W * .019, 0, TAU); c.fill();
    }
    c.restore();
    for (let k = 0; k < 3; k++) sparkle(c, x0 + w * (.2 + k * .3), by - h * (.55 + .3 * (k % 2)), W * .045, Math.max(0, Math.sin(t * 4 + k * 2.1)));
  }
  function drawHalo(c, F, t) {
    const W = F.W, cx = F.headTop.x, cy = F.headTop.y - W * .12 + Math.sin(t * 2.2) * W * .02, rx = W * .34, ry = W * .085;
    c.save();
    for (let i = 4; i >= 1; i--) { // cahaya lembut (tanpa ctx.filter agar jalan di iOS)
      c.strokeStyle = `rgba(255,236,150,${.07 * (5 - i)})`; c.lineWidth = W * (.03 + i * .03);
      c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.stroke();
    }
    const g = c.createLinearGradient(cx - rx, 0, cx + rx, 0);
    g.addColorStop(0, '#f6c445'); g.addColorStop(.5, '#fffbe0'); g.addColorStop(1, '#f6c445');
    c.strokeStyle = g; c.lineWidth = W * .045; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.stroke();
    c.restore();
    for (let k = 0; k < 4; k++) { const a = t * 1.5 + k * TAU / 4; sparkle(c, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, W * .04, .4 + .6 * Math.abs(Math.sin(t * 3 + k)), '#fffbe0'); }
  }
  function flower(c, x, y, r, col, rot) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.fillStyle = col;
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5; c.beginPath(); c.ellipse(Math.cos(a) * r * .55, Math.sin(a) * r * .55, r * .5, r * .38, a, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.35)';
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5; c.beginPath(); c.ellipse(Math.cos(a) * r * .6, Math.sin(a) * r * .6, r * .22, r * .14, a, 0, TAU); c.fill(); }
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r * .3); g.addColorStop(0, '#fff3a6'); g.addColorStop(1, '#f59e0b');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * .28, 0, TAU); c.fill();
    c.restore();
  }
  function leaf(c, x, y, r, a) {
    c.save(); c.translate(x, y); c.rotate(a);
    c.fillStyle = '#4caf50'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * .5, -r * .45, r, 0); c.quadraticCurveTo(r * .5, r * .45, 0, 0); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = r * .06; c.beginPath(); c.moveTo(r * .1, 0); c.lineTo(r * .85, 0); c.stroke();
    c.restore();
  }
  function drawFlowers(c, F, t) {
    const W = F.W, he = headEllipse(F), cy = F.browY - W * .02, rx = he.rx * 1.02, ry = cy - F.top.y + W * .12;
    const cols = ['#ff8fb8', '#ffffff', '#ffd23f', '#c084fc', '#ff8fb8', '#ffffff', '#ffd23f', '#c084fc', '#ff8fb8'];
    const n = 9, pts = [];
    for (let i = 0; i < n; i++) { const a = Math.PI + (i + .5) * Math.PI / n; pts.push({ x: he.cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, a }); }
    pts.forEach((p, i) => leaf(c, p.x, p.y, W * .13, p.a + (i % 2 ? .9 : -.9) + Math.PI / 2));
    pts.forEach((p, i) => flower(c, p.x, p.y, W * (i % 2 ? .075 : .095), cols[i], t * .3 + i));
    for (let k = 0; k < 3; k++) sparkle(c, he.cx + Math.cos(Math.PI * (1.2 + k * .3)) * rx * 1.15, cy + Math.sin(Math.PI * (1.2 + k * .3)) * ry * 1.2, W * .035, Math.max(0, Math.sin(t * 3.5 + k * 2)));
  }
  function drawSanta(c, F, t) {
    const W = F.W, he = headEllipse(F), by = F.top.y + W * .02, sw = Math.sin(t * 2) * .05;
    c.save(); c.lineJoin = 'round';
    // kerucut merah yang menjuntai ke kanan
    const tipX = he.cx + W * (.62 + sw), tipY = by - W * .55;
    const g = c.createLinearGradient(he.cx - W * .5, by - W * .6, he.cx + W * .5, by);
    g.addColorStop(0, '#ff4d4d'); g.addColorStop(.6, '#d61f2c'); g.addColorStop(1, '#9b1020');
    c.beginPath();
    c.moveTo(he.cx - W * .5, by);
    c.bezierCurveTo(he.cx - W * .45, by - W * .55, he.cx + W * .05, by - W * .9, tipX, tipY);
    c.bezierCurveTo(he.cx + W * .38, by - W * .55, he.cx + W * .52, by - W * .3, he.cx + W * .5, by);
    c.closePath(); c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = W * .02;
    c.beginPath(); c.moveTo(he.cx - W * .25, by - W * .3); c.quadraticCurveTo(he.cx, by - W * .7, tipX - W * .05, tipY + W * .03); c.stroke();
    // pita bulu putih
    const furY = by - W * .02;
    c.fillStyle = '#ffffff';
    roundRectPath(c, he.cx - W * .58, furY - W * .1, W * 1.16, W * .2, W * .1); c.fill();
    c.fillStyle = '#eef2f7';
    for (let i = 0; i < 11; i++) { c.beginPath(); c.arc(he.cx - W * .52 + i * W * .104, furY + (i % 2 ? W * .035 : -W * .03), W * .055, 0, TAU); c.fill(); }
    // pom-pom
    const pg = c.createRadialGradient(tipX - W * .03, tipY - W * .03, W * .01, tipX, tipY, W * .12);
    pg.addColorStop(0, '#ffffff'); pg.addColorStop(1, '#dfe6ee');
    c.fillStyle = pg; c.beginPath(); c.arc(tipX, tipY, W * .11, 0, TAU); c.fill();
    c.restore();
    for (let k = 0; k < 3; k++) sparkle(c, he.cx - W * .4 + k * W * .45, by - W * (.6 + .15 * (k % 2)), W * .035, Math.max(0, Math.sin(t * 3 + k * 2.4)));
  }

  /* ---------- WAJAH ---------- */
  function temples(c, F, lx, rx, y, col, lw) {
    c.save(); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round';
    c.beginPath(); c.moveTo(lx, y); c.lineTo(F.earL.x + F.W * .02, F.earL.y - F.W * .02); c.stroke();
    c.beginPath(); c.moveTo(rx, y); c.lineTo(F.earR.x - F.W * .02, F.earR.y - F.W * .02); c.stroke();
    c.restore();
  }
  function drawSunglasses(c, F) {
    const E = F.E, lw = E * .86, lh = E * .58, y = (F.eyeL.y + F.eyeR.y) / 2 + E * .04;
    const lens = (cx, flip) => {
      c.beginPath();
      const x0 = cx - lw / 2, x1 = cx + lw / 2, top = y - lh * .45, bot = y + lh * .55;
      const outer = flip ? x0 : x1; // sisi luar sedikit lebih tinggi (gaya wayfarer)
      c.moveTo(x0 + lw * .08, top + (flip ? -lh * .05 : 0));
      c.lineTo(x1 - lw * .08, top + (flip ? 0 : -lh * .05));
      c.quadraticCurveTo(x1, top, x1, top + lh * .18);
      c.quadraticCurveTo(x1 - lw * .02, bot, cx + lw * .1, bot);
      c.lineTo(cx - lw * .1, bot);
      c.quadraticCurveTo(x0 + lw * .02, bot, x0, top + lh * .18);
      c.quadraticCurveTo(x0, top, x0 + lw * .08, top + (flip ? -lh * .05 : 0));
      c.closePath(); return outer;
    };
    temples(c, F, F.eyeL.x - lw / 2, F.eyeR.x + lw / 2, y - lh * .3, '#151520', E * .07);
    [[F.eyeL.x, true], [F.eyeR.x, false]].forEach(([cx, flip]) => {
      lens(cx, flip);
      const g = c.createLinearGradient(0, y - lh / 2, 0, y + lh / 2);
      g.addColorStop(0, 'rgba(20,20,35,.97)'); g.addColorStop(1, 'rgba(70,60,110,.93)');
      c.fillStyle = g; c.fill();
      c.save(); c.clip();
      c.fillStyle = 'rgba(255,255,255,.22)';
      c.beginPath(); c.moveTo(cx - lw * .5, y + lh * .1); c.lineTo(cx - lw * .1, y - lh * .6); c.lineTo(cx + lw * .05, y - lh * .6); c.lineTo(cx - lw * .35, y + lh * .2); c.fill();
      c.restore();
      c.lineWidth = E * .075; c.strokeStyle = '#0d0d14'; c.lineJoin = 'round'; c.stroke();
    });
    c.save(); c.strokeStyle = '#0d0d14'; c.lineWidth = E * .08; c.lineCap = 'round';
    c.beginPath(); c.moveTo(F.eyeL.x + lw * .42, y - lh * .28); c.quadraticCurveTo((F.eyeL.x + F.eyeR.x) / 2, y - lh * .5, F.eyeR.x - lw * .42, y - lh * .28); c.stroke();
    c.restore();
  }
  function drawHeartGlasses(c, F, t) {
    const E = F.E, s = E * 1.02, y = (F.eyeL.y + F.eyeR.y) / 2 + E * .05, pulse = 1 + Math.sin(t * 6) * .035;
    temples(c, F, F.eyeL.x - s * .5, F.eyeR.x + s * .5, y - s * .1, '#ff3d77', E * .07);
    [F.eyeL.x, F.eyeR.x].forEach(cx => {
      const ss = s * pulse;
      heartPath(c, cx, y, ss);
      const g = c.createLinearGradient(0, y - ss * .5, 0, y + ss * .4);
      g.addColorStop(0, 'rgba(255,120,170,.82)'); g.addColorStop(1, 'rgba(255,40,110,.86)');
      c.fillStyle = g; c.fill();
      c.lineWidth = E * .08; c.strokeStyle = '#ff2d6f'; c.lineJoin = 'round'; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(cx - ss * .2, y - ss * .2, ss * .12, ss * .06, -.6, 0, TAU); c.fill();
    });
    c.save(); c.strokeStyle = '#ff2d6f'; c.lineWidth = E * .08; c.lineCap = 'round';
    c.beginPath(); c.moveTo(F.eyeL.x + s * .3, y - s * .12); c.quadraticCurveTo((F.eyeL.x + F.eyeR.x) / 2, y - s * .3, F.eyeR.x - s * .3, y - s * .12); c.stroke();
    c.restore();
  }
  function drawRoundGlasses(c, F) {
    const E = F.E, r = E * .37, y = (F.eyeL.y + F.eyeR.y) / 2 + E * .02;
    temples(c, F, F.eyeL.x - r, F.eyeR.x + r, y - r * .2, '#b8862b', E * .05);
    [F.eyeL.x, F.eyeR.x].forEach(cx => {
      c.beginPath(); c.arc(cx, y, r, 0, TAU);
      c.fillStyle = 'rgba(200,225,255,.13)'; c.fill();
      const g = c.createLinearGradient(cx - r, y - r, cx + r, y + r);
      g.addColorStop(0, '#ffe9a8'); g.addColorStop(.5, '#c9962e'); g.addColorStop(1, '#8a5a12');
      c.lineWidth = E * .06; c.strokeStyle = g; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = E * .025;
      c.beginPath(); c.arc(cx, y, r * .78, Math.PI * 1.1, Math.PI * 1.45); c.stroke();
    });
    c.save(); c.strokeStyle = '#b8862b'; c.lineWidth = E * .05; c.lineCap = 'round';
    c.beginPath(); c.moveTo(F.eyeL.x + r, y - r * .15); c.quadraticCurveTo((F.eyeL.x + F.eyeR.x) / 2, y - r * .55, F.eyeR.x - r, y - r * .15); c.stroke();
    c.restore();
  }
  function drawMustache(c, F, t) {
    const W = F.W, x = (F.noseBase.x + F.lipTop.x) / 2, y = lerp(F.noseBase.y, F.lipTop.y, .55), w = W * .27, wig = Math.sin(t * 4) * .06;
    const g = c.createLinearGradient(0, y - w * .2, 0, y + w * .3); g.addColorStop(0, '#5a3a22'); g.addColorStop(1, '#2a160b');
    c.save(); c.translate(x, y);
    [1, -1].forEach(sd => {
      c.save(); c.scale(sd, 1); c.rotate(wig * sd);
      c.beginPath();
      c.moveTo(0, -w * .06);
      c.bezierCurveTo(w * .35, -w * .32, w * .75, -w * .12, w * .95, -w * .2);
      c.bezierCurveTo(w * 1.12, -w * .27, w * 1.12, -w * .5, w * .98, -w * .52);
      c.bezierCurveTo(w * 1.2, -w * .5, w * 1.24, -w * .08, w * .95, w * .02);
      c.bezierCurveTo(w * .7, w * .14, w * .3, w * .2, 0, w * .1);
      c.closePath(); c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = w * .03;
      c.beginPath(); c.moveTo(w * .15, -w * .08); c.quadraticCurveTo(w * .5, -w * .2, w * .85, -w * .12); c.stroke();
      c.restore();
    });
    c.restore();
  }
  function drawBlush(c, F, t) {
    const W = F.W;
    [[F.cheekL, -1], [F.cheekR, 1]].forEach(([p, sd]) => {
      const x = p.x + sd * W * .02, y = p.y + W * .03, r = W * .17;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,92,138,.5)'); g.addColorStop(.6, 'rgba(255,120,160,.22)'); g.addColorStop(1, 'rgba(255,140,170,0)');
      c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r, r * .72, 0, 0, TAU); c.fill();
      c.save(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = W * .01; c.lineCap = 'round';
      for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(x + i * W * .045 - W * .015, y + W * .02); c.lineTo(x + i * W * .045 + W * .012, y - W * .025); c.stroke(); }
      c.restore();
      sparkle(c, x + sd * W * .16, y - W * .12, W * .035, .4 + .6 * Math.abs(Math.sin(t * 3 + sd)), '#fff');
      heart(c, x + sd * W * .2, y + W * .02, W * .06, .5 + .5 * Math.abs(Math.sin(t * 2.5 + sd * 1.3)));
    });
  }

  /* ---------- HEWAN ---------- */
  function drawCat(c, F, t) {
    const W = F.W, he = headEllipse(F), by = F.top.y - W * .02, twitch = Math.max(0, Math.sin(t * 2.2)) ** 8 * .25;
    [[-1, -twitch], [1, 0]].forEach(([sd, tw]) => {
      c.save(); c.translate(he.cx + sd * W * .3, by); c.rotate(sd * .32 + tw * sd);
      const w = W * .3, h = W * .34;
      c.beginPath(); c.moveTo(-w / 2, 0); c.quadraticCurveTo(-w * .32, -h * .7, 0, -h); c.quadraticCurveTo(w * .32, -h * .7, w / 2, 0); c.closePath();
      const g = c.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, '#fdfdfd'); g.addColorStop(1, '#e6e1ea');
      c.fillStyle = g; c.fill(); c.lineWidth = W * .015; c.strokeStyle = '#cfc6d6'; c.stroke();
      c.beginPath(); c.moveTo(-w * .3, -h * .06); c.quadraticCurveTo(-w * .18, -h * .62, 0, -h * .8); c.quadraticCurveTo(w * .18, -h * .62, w * .3, -h * .06); c.closePath();
      const gi = c.createLinearGradient(0, -h * .8, 0, 0); gi.addColorStop(0, '#ff9ec3'); gi.addColorStop(1, '#ffc9dc');
      c.fillStyle = gi; c.fill();
      c.restore();
    });
    // hidung & kumis
    const nx = F.nose.x, ny = F.nose.y + W * .005, ns = W * .085;
    c.save();
    c.fillStyle = '#ff7fae'; c.beginPath(); c.moveTo(nx - ns / 2, ny - ns * .3); c.quadraticCurveTo(nx, ny - ns * .55, nx + ns / 2, ny - ns * .3);
    c.quadraticCurveTo(nx + ns * .15, ny + ns * .45, nx, ny + ns * .45); c.quadraticCurveTo(nx - ns * .15, ny + ns * .45, nx - ns / 2, ny - ns * .3); c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(nx - ns * .15, ny - ns * .2, ns * .12, ns * .07, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(60,50,70,.85)'; c.lineWidth = W * .011; c.lineCap = 'round';
    [-1, 1].forEach(sd => {
      for (let i = -1; i <= 1; i++) {
        const x0 = nx + sd * W * .11, y0 = ny + W * .06 + i * W * .03;
        c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + sd * W * .16, y0 + i * W * .02 - W * .015, x0 + sd * W * .3, y0 + i * W * .06); c.stroke();
      }
    });
    c.restore();
  }
  function drawBunny(c, F, t) {
    const W = F.W, he = headEllipse(F), by = F.top.y - W * .02;
    [-1, 1].forEach(sd => {
      const sway = Math.sin(t * 2.4 + (sd > 0 ? 1 : 0)) * .08;
      c.save(); c.translate(he.cx + sd * W * .17, by); c.rotate(sd * .16 + sway);
      const w = W * .22, h = W * .78;
      c.beginPath(); c.moveTo(-w * .4, 0); c.bezierCurveTo(-w * .75, -h * .55, -w * .4, -h, 0, -h); c.bezierCurveTo(w * .4, -h, w * .75, -h * .55, w * .4, 0); c.closePath();
      const g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, '#ece7f2'); g.addColorStop(.5, '#ffffff'); g.addColorStop(1, '#e4def0');
      c.fillStyle = g; c.fill(); c.lineWidth = W * .014; c.strokeStyle = '#d7cfe2'; c.stroke();
      c.beginPath(); c.moveTo(-w * .18, -h * .08); c.bezierCurveTo(-w * .42, -h * .55, -w * .2, -h * .88, 0, -h * .88); c.bezierCurveTo(w * .2, -h * .88, w * .42, -h * .55, w * .18, -h * .08); c.closePath();
      const gi = c.createLinearGradient(0, -h, 0, 0); gi.addColorStop(0, '#ffb3cf'); gi.addColorStop(1, '#ffd6e5');
      c.fillStyle = gi; c.fill();
      c.restore();
    });
    // hidung kecil & gigi kelinci saat mulut terbuka
    c.fillStyle = '#ff8fb8'; c.beginPath(); c.ellipse(F.nose.x, F.nose.y + W * .005, W * .04, W * .028, 0, 0, TAU); c.fill();
    if (F.mouthOpen > .06) {
      const x = (F.mouthL.x + F.mouthR.x) / 2, y = F.lipUp.y - W * .005, tw = W * .045, th = Math.min(W * .075, (F.lipLow.y - F.lipUp.y) * .75);
      c.save(); c.fillStyle = '#fff'; c.strokeStyle = '#d9d2dc'; c.lineWidth = W * .006;
      roundRectPath(c, x - tw, y, tw * .96, th, tw * .2); c.fill(); c.stroke();
      roundRectPath(c, x + tw * .04, y, tw * .96, th, tw * .2); c.fill(); c.stroke();
      c.restore();
    }
  }
  function drawDog(c, F, t) {
    const W = F.W, he = headEllipse(F), y0 = F.top.y + W * .02;
    [-1, 1].forEach(sd => {
      const swing = Math.sin(t * 2 + sd) * .1;
      c.save(); c.translate(he.cx + sd * W * .46, y0); c.rotate(-sd * (.22 + swing));
      const w = W * .26, h = W * .62;
      c.beginPath(); c.moveTo(-w * .3, 0); c.bezierCurveTo(-w * .9, h * .2, -w * .7, h, 0, h); c.bezierCurveTo(w * .7, h, w * .7, h * .2, w * .3, 0); c.closePath();
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9a6236'); g.addColorStop(1, '#5c3416');
      c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = W * .015; c.beginPath(); c.moveTo(-w * .1, h * .15); c.quadraticCurveTo(-w * .4, h * .55, -w * .1, h * .85); c.stroke();
      c.restore();
    });
    // hidung hitam mengilap
    const nx = F.nose.x, ny = F.nose.y + W * .01;
    const gn = c.createRadialGradient(nx - W * .03, ny - W * .03, W * .005, nx, ny, W * .11);
    gn.addColorStop(0, '#5b5b66'); gn.addColorStop(.5, '#1d1d24'); gn.addColorStop(1, '#0a0a0e');
    c.fillStyle = gn; c.beginPath(); c.ellipse(nx, ny, W * .1, W * .07, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(nx - W * .03, ny - W * .028, W * .03, W * .014, -.3, 0, TAU); c.fill();
    // lidah keluar saat mulut dibuka
    if (F.mouthOpen > .06) {
      const x = (F.mouthL.x + F.mouthR.x) / 2, y = F.lipLow.y - W * .03, k = Math.min(1, (F.mouthOpen - .06) / .08);
      const len = W * (.14 + .14 * k) * (1 + Math.sin(t * 8) * .06), tw = W * .1;
      c.save();
      const gt = c.createLinearGradient(0, y, 0, y + len); gt.addColorStop(0, '#ff6f91'); gt.addColorStop(1, '#ff8fab');
      c.beginPath(); c.moveTo(x - tw, y); c.lineTo(x - tw, y + len - tw); c.quadraticCurveTo(x - tw, y + len, x, y + len); c.quadraticCurveTo(x + tw, y + len, x + tw, y + len - tw); c.lineTo(x + tw, y); c.closePath();
      c.fillStyle = gt; c.fill();
      c.strokeStyle = 'rgba(200,40,80,.6)'; c.lineWidth = W * .01; c.beginPath(); c.moveTo(x, y + W * .02); c.lineTo(x, y + len * .65); c.stroke();
      c.restore();
    }
  }

  /* ---------- RAMBUT ---------- */
  function bobPath(c, F) {
    const W = F.W, he = headEllipse(F), rx = he.rx, cx = he.cx;
    const hairTop = F.headTop.y - W * .05, cy = F.browY, Rx = rx * 1.2, Ry = cy - hairTop;
    const yb = lerp(F.nose.y, F.chin.y, .62), bangY = F.browY - W * .035;
    c.beginPath();
    c.moveTo(cx - rx * 1.16, yb);
    c.quadraticCurveTo(cx - Rx * 1.03, lerp(cy, yb, .45), cx - Rx, cy);
    c.ellipse(cx, cy, Rx, Ry, 0, Math.PI, TAU);
    c.quadraticCurveTo(cx + Rx * 1.03, lerp(cy, yb, .45), cx + rx * 1.16, yb);
    c.quadraticCurveTo(cx + rx * 1.03, yb + W * .05, cx + rx * .9, yb - W * .01);
    c.quadraticCurveTo(cx + rx * 1.0, lerp(bangY, yb, .5), cx + rx * .9, bangY + W * .02);
    // poni bergelombang
    const n = 7;
    for (let i = 0; i < n; i++) {
      const xa = cx + rx * .9 - (i + 1) * rx * 1.8 / n, xm = xa + rx * .9 / n;
      const arch = Math.cos(((xm - cx) / rx) * Math.PI / 2) * W * .03;
      c.quadraticCurveTo(xm, bangY + W * .045 + arch * .4, xa, bangY + (i === n - 1 ? W * .02 : -arch * .2));
    }
    c.quadraticCurveTo(cx - rx * 1.0, lerp(bangY, yb, .5), cx - rx * .9, yb - W * .01);
    c.quadraticCurveTo(cx - rx * 1.03, yb + W * .05, cx - rx * 1.16, yb);
    c.closePath();
    return { hairTop, yb, cx, Rx, Ry, cy };
  }
  function drawWig(cols) {
    return (c, F) => {
      const W = F.W, g0 = bobPath(c, F);
      const g = c.createLinearGradient(0, g0.hairTop, 0, g0.yb);
      g.addColorStop(0, cols[0]); g.addColorStop(.35, cols[1]); g.addColorStop(1, cols[2]);
      c.fillStyle = g; c.fill();
      c.lineWidth = W * .012; c.strokeStyle = cols[3]; c.stroke();
      c.save(); c.clip();
      // helai rambut
      c.strokeStyle = cols[3]; c.globalAlpha = .45; c.lineWidth = W * .01;
      for (let i = -5; i <= 5; i++) {
        const x = g0.cx + i * g0.Rx * .17;
        c.beginPath(); c.moveTo(g0.cx + i * W * .03, g0.hairTop + W * .05); c.quadraticCurveTo(x * 1.0 + i * W * .02, g0.cy - W * .1, x + i * W * .03, g0.yb); c.stroke();
      }
      // kilau
      c.globalAlpha = 1; c.strokeStyle = 'rgba(255,255,255,.32)'; c.lineWidth = W * .05; c.lineCap = 'round';
      c.beginPath(); c.ellipse(g0.cx, g0.cy + W * .02, g0.Rx * .8, g0.Ry * .78, 0, Math.PI * 1.18, Math.PI * 1.55); c.stroke();
      c.restore();
    };
  }
  function drawAfro(c, F, t) {
    const W = F.W, he = headEllipse(F), cx = he.cx, cy = F.browY - W * .05;
    const cols = ['#ff4d6d', '#ff9f1c', '#ffd23f', '#3ddc97', '#3a86ff', '#8338ec', '#ff4d6d'];
    const rings = [[1.32, .17], [1.12, .16], [.9, .15]];
    rings.forEach(([k, rr], ri) => {
      const n = 13 - ri * 2;
      for (let i = 0; i <= n; i++) {
        const a = Math.PI * (.92 + 1.16 * i / n), r = W * (rr + .02 * Math.sin(i * 1.7 + t * 2));
        const x = cx + Math.cos(a) * he.rx * k * 1.05, y = cy + Math.sin(a) * (cy - F.headTop.y + W * .1) * k;
        if (y > F.browY - W * .04 && Math.abs(x - cx) < he.rx * .92) continue; // jangan tutup mata
        const col = cols[Math.floor(i / n * 6.99)];
        const g = c.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r);
        g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.25, col); g.addColorStop(1, col);
        c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      }
    });
  }

  /* ---------- daftar item ----------
     slot: item di slot sama saling menggantikan; z: urutan gambar (kecil = paling bawah) */
  const ITEMS = [
    { id: 'hearts', name: 'Love Melayang', cat: 'kepala', slot: 'float', z: 6, draw: drawHearts },
    { id: 'stars', name: 'Bintang Pusing', cat: 'kepala', slot: 'float', z: 6, draw: drawStars },
    { id: 'crown', name: 'Mahkota', cat: 'kepala', slot: 'head', z: 5, draw: drawCrown },
    { id: 'halo', name: 'Halo Malaikat', cat: 'kepala', slot: 'head', z: 5, draw: drawHalo },
    { id: 'flowers', name: 'Mahkota Bunga', cat: 'kepala', slot: 'head', z: 5, draw: drawFlowers },
    { id: 'santa', name: 'Topi Santa', cat: 'kepala', slot: 'head', z: 5, draw: drawSanta },
    { id: 'sunglasses', name: 'Kacamata Hitam', cat: 'wajah', slot: 'eyes', z: 4, draw: drawSunglasses },
    { id: 'heartglasses', name: 'Kacamata Love', cat: 'wajah', slot: 'eyes', z: 4, draw: drawHeartGlasses },
    { id: 'roundglasses', name: 'Kacamata Bulat', cat: 'wajah', slot: 'eyes', z: 4, draw: drawRoundGlasses },
    { id: 'mustache', name: 'Kumis', cat: 'wajah', slot: 'mouth', z: 3, draw: drawMustache },
    { id: 'blush', name: 'Pipi Merona', cat: 'wajah', slot: 'cheek', z: 2, draw: drawBlush },
    { id: 'cat', name: 'Kucing', cat: 'hewan', slot: 'head', z: 5, draw: drawCat },
    { id: 'bunny', name: 'Kelinci', cat: 'hewan', slot: 'head', z: 5, draw: drawBunny },
    { id: 'dog', name: 'Anjing', cat: 'hewan', slot: 'head', z: 5, draw: drawDog },
    { id: 'wig-bob', name: 'Wig Poni Bob', cat: 'rambut', slot: 'hair', z: 1, draw: drawWig(['#3a2416', '#4a2c18', '#24140b', '#170c05']) },
    { id: 'wig-pink', name: 'Wig Pink', cat: 'rambut', slot: 'hair', z: 1, draw: drawWig(['#ffd0e6', '#ff9ccb', '#e0569a', '#c2407f']) },
    { id: 'wig-blonde', name: 'Wig Pirang', cat: 'rambut', slot: 'hair', z: 1, draw: drawWig(['#fff1b8', '#f3cf6b', '#c99a35', '#a47a22']) },
    { id: 'afro', name: 'Wig Pelangi', cat: 'rambut', slot: 'hair', z: 1, draw: drawAfro }
  ];
  const CATS = [['all', '✨ Semua'], ['cantik', '💄 Cantik'], ['kepala', '👑 Kepala'], ['wajah', '😎 Wajah'], ['hewan', '🐱 Hewan'], ['rambut', '💇 Rambut']];

  /* Wajah tiruan (kartun) untuk thumbnail item */
  function demoFace(W) {
    const k = W / 56, P = (x, y) => ({ x: x * k, y: y * k });
    const oval = []; for (let i = 0; i < 36; i++) { const a = -Math.PI / 2 + i * TAU / 36; oval.push(P(Math.cos(a) * 28, 9 + Math.sin(a) * 35)); }
    return { W, H: 70 * k, E: 24 * k, eyeL: P(-12, 0), eyeR: P(12, 0), browY: -9 * k, top: P(0, -26), headTop: P(0, -44), chin: P(0, 44),
      nose: P(0, 13), noseBase: P(0, 17), lipTop: P(0, 22), lipUp: P(0, 25), lipLow: P(0, 31), mouthL: P(-10, 27), mouthR: P(10, 27),
      cheekL: P(-17, 13), cheekR: P(17, 13), earL: P(-28, 4), earR: P(28, 4), oval, mouthOpen: .1, yaw: 0 };
  }
  function drawDemoHead(c, F) {
    const he = headEllipse(F), W = F.W;
    const g = c.createRadialGradient(he.cx - W * .1, he.cy - W * .15, W * .05, he.cx, he.cy, W * .7);
    g.addColorStop(0, '#ffe2cc'); g.addColorStop(1, '#f1b892');
    c.fillStyle = '#3b2a22'; c.beginPath(); c.ellipse(he.cx, he.cy - W * .12, he.rx * 1.08, he.ry * 1.02, 0, Math.PI, TAU); c.fill();
    c.fillStyle = g; c.beginPath(); c.ellipse(he.cx, he.cy, he.rx, he.ry, 0, 0, TAU); c.fill();
    c.fillStyle = '#2b2230';
    [F.eyeL, F.eyeR].forEach(e => { c.beginPath(); c.ellipse(e.x, e.y, W * .06, W * .075, 0, 0, TAU); c.fill(); });
    c.fillStyle = '#fff'; [F.eyeL, F.eyeR].forEach(e => { c.beginPath(); c.arc(e.x + W * .02, e.y - W * .025, W * .02, 0, TAU); c.fill(); });
    c.strokeStyle = '#7a3b2e'; c.lineWidth = W * .035; c.lineCap = 'round';
    c.beginPath(); c.moveTo(F.mouthL.x, F.mouthL.y - W * .03); c.quadraticCurveTo(0, F.lipLow.y + W * .06, F.mouthR.x, F.mouthR.y - W * .03); c.stroke();
  }
  const thumbCache = {};
  function thumb(id, size) {
    const key = id + '@' + size; if (thumbCache[key]) return thumbCache[key];
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d'), F = demoFace(size * .36);
    const bg = x.createLinearGradient(0, 0, size, size); bg.addColorStop(0, '#2a2233'); bg.addColorStop(1, '#3b2f47');
    x.fillStyle = bg; x.fillRect(0, 0, size, size);
    x.translate(size / 2, size * .6);
    drawDemoHead(x, F);
    const it = ITEMS.find(i => i.id === id);
    if (it) it.draw(x, F, .9);
    return (thumbCache[key] = c);
  }

  window.PB = window.PB || {};
  PB.FACE_ITEMS = ITEMS;
  PB.FACE_CATS = CATS;
  PB.faceArt = { thumb, demoFace, drawDemoHead, heart, sparkle };
})();
