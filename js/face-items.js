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

  /* ======================= RAMBUT LUCU (gaya baru) =======================
   * Lapisan belakang rambut digambar dengan klip "di luar oval wajah" (wajah asli tetap terlihat, rambut seolah di belakang),
   * lalu poni/ubun-ubun digambar di atas dahi tanpa menutup mata. Semua ukuran relatif F.W/F.H & ikut yaw. */
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  function skull(F) {
    const W = F.W, he = headEllipse(F), yaw = clamp(F.yaw || 0, -1, 1);
    const cy = F.browY + W * .04, hairTop = F.headTop.y - W * .08;
    return { W, H: F.H, yaw, cx: he.cx - yaw * W * .06, fx: lerp(he.cx, F.nose.x, .35), cy, hairTop,
      Rx: W * .6, Ry: Math.max(W * .3, cy - hairTop), bangY: F.browY - W * .03, yT: F.browY * .45, chinY: F.chin.y };
  }
  // titik pada kontur kepala (sudut a: π = kiri, 1.5π = puncak, 2π = kanan)
  const onHead = (S, a, k) => ({ x: S.cx + Math.cos(a) * S.Rx * (k || 1), y: S.cy + Math.sin(a) * S.Ry * (k || 1) });
  function outsideFace(c, F, kx, ky) {
    const o = F.oval; if (!o || o.length < 3) return;
    let mx = 0, my = 0; o.forEach(p => { mx += p.x; my += p.y; }); mx /= o.length; my /= o.length;
    const B = F.W * 20;
    c.beginPath(); c.rect(-B, -B, B * 2, B * 2);
    o.forEach((p, i) => { const x = mx + (p.x - mx) * kx, y = my + (p.y - my) * ky; if (i) c.lineTo(x, y); else c.moveTo(x, y); });
    c.closePath(); c.clip('evenodd');
  }
  function curveThrough(c, pts) { // kurva halus melewati titik tengah (titik awal = posisi pena)
    for (let i = 1; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; c.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2); }
    const l = pts[pts.length - 1]; c.lineTo(l.x, l.y);
  }
  function spikyDome(c, S, n) { // ubun-ubun runcing ala anime (dari kiri ke kanan)
    const P = (a, k) => onHead(S, a, k);
    for (let j = 0; j < n; j++) {
      const a0 = Math.PI + Math.PI * j / n, a1 = a0 + Math.PI / n, am = (a0 + a1) / 2, lean = (am - Math.PI * 1.5) * .35;
      const tip = P(am + lean, 1.2 + .05 * Math.cos(j * 2.1)), m = P(am, 1.03), e = P(a1, 1);
      c.quadraticCurveTo(m.x, m.y, tip.x, tip.y); c.quadraticCurveTo(m.x, m.y, e.x, e.y);
    }
  }
  function tipsTo(c, a, b, style, n, depth) { // ujung rambut dari titik a ke b
    if (style === 'blunt') { for (let i = 1; i <= 8; i++) c.lineTo(lerp(a.x, b.x, i / 8), lerp(a.y, b.y, i / 8) + (i % 2 && i < 8 ? depth * .25 : 0)); return; }
    for (let i = 0; i < n; i++) {
      const xm = lerp(a.x, b.x, (i + .5) / n), ym = lerp(a.y, b.y, (i + .5) / n), xe = lerp(a.x, b.x, (i + 1) / n), ye = lerp(a.y, b.y, (i + 1) / n);
      if (style === 'wavy') c.quadraticCurveTo(xm, ym + depth * 1.7, xe, ye);
      else { c.quadraticCurveTo(lerp(a.x, b.x, (i + .2) / n), ym + depth * .6, xm, ym + depth); c.quadraticCurveTo(lerp(a.x, b.x, (i + .75) / n), ym + depth * .2, xe, i === n - 1 ? ye : ye - depth * .35); }
    }
  }
  function backPath(c, S, B, spiky) {
    const W = S.W, yE = B.yEnd, n = 18, L = [], R = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, y = lerp(S.cy, yE, u), e = u * u * (3 - 2 * u);
      const half = S.Rx + (B.flare * W - S.Rx) * e + (B.bulge != null ? B.bulge : .03) * W * Math.sin(u * Math.PI) * (1 - u * .3);
      const wv = (B.wave || 0) * W * Math.sin(u * Math.PI * (B.waves || 3) + (B.ph || 0)) * Math.min(1, u * 4);
      L.push({ x: S.cx - half - wv, y }); R.push({ x: S.cx + half + wv, y });
    }
    c.beginPath(); c.moveTo(L[n].x, L[n].y);
    curveThrough(c, L.slice().reverse());
    if (spiky) spikyDome(c, S, spiky); else c.ellipse(S.cx, S.cy, S.Rx, S.Ry, 0, Math.PI, TAU);
    c.lineTo(R[0].x, R[0].y); curveThrough(c, R);
    const d = B.depth != null ? B.depth * W : W * .05, tn = B.tipN || 3;
    if (B.inner != null) { // celah leher: sempit di dagu, melebar ke bahu
      const ix = Math.max(B.inner, .36) * W, nx = W * .26, iy = Math.min(yE - W * .05, S.chinY - S.H * .04);
      tipsTo(c, R[n], { x: S.cx + ix, y: yE }, B.tips, tn, d);
      c.bezierCurveTo(S.cx + ix * .98, lerp(yE, iy, .5), S.cx + nx, lerp(yE, iy, .75), S.cx + nx, iy);
      c.lineTo(S.cx - nx, iy);
      c.bezierCurveTo(S.cx - nx, lerp(yE, iy, .75), S.cx - ix * .98, lerp(yE, iy, .5), S.cx - ix, yE);
      tipsTo(c, { x: S.cx - ix, y: yE }, L[n], B.tips, tn, d);
    } else tipsTo(c, R[n], L[n], B.tips, tn * 3, d);
    c.closePath();
    B._L = L; B._R = R;
  }
  function backStrands(c, S, B, col) { // helai mengikuti kontur samping (ikut bergelombang)
    const L = B._L, R = B._R, W = S.W; if (!L) return;
    c.strokeStyle = col; c.lineWidth = W * .009;
    const n = P0 => P0.length, step = 2; // satu path per warna = lebih ringan
    c.globalAlpha = .38; c.beginPath();
    for (const [P, sd] of [[L, -1], [R, 1]]) for (let j = 1; j <= 3; j++) {
      const off = j * W * .055, pts = [];
      for (let i = 0; i < n(P) - 1; i += step) pts.push({ x: P[i].x - sd * off * (1 - .35 * i / n(P)), y: P[i].y });
      c.moveTo(S.cx + sd * S.Rx * (.25 + j * .12), S.hairTop + S.Ry * .35);
      c.quadraticCurveTo(S.cx + sd * (S.Rx - off * .6), S.cy - S.Ry * .45, pts[0].x, pts[0].y);
      curveThrough(c, pts);
    }
    c.stroke();
    c.globalAlpha = 1; c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = W * .03; c.beginPath();
    for (const [P, sd] of [[L, -1], [R, 1]]) {
      const pts = []; for (let i = 1; i < Math.max(3, Math.round(n(P) * .7)); i += step) pts.push({ x: P[i].x - sd * W * .065, y: P[i].y });
      c.moveTo(pts[0].x, pts[0].y); curveThrough(c, pts);
    }
    c.stroke();
  }
  function faceShadow(c, F) { // bayangan lembut rambut di tepi wajah (kesan rambut di belakang wajah)
    const o = F.oval; if (!o || o.length < 3) return;
    c.beginPath(); o.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath();
    c.strokeStyle = 'rgba(25,8,8,.28)'; c.lineWidth = F.W * .07; c.stroke();
  }
  /* tepi poni (dari pelipis kanan xr ke pelipis kiri xl, sama-sama di yT) */
  const EDGES = {
    blunt(c, S, F, xr, xl, yT) { // poni rata (hime)
      const W = S.W, y = S.bangY + W * .015, a = xr - W * .09, b = xl + W * .09;
      c.quadraticCurveTo(xr - W * .01, y + W * .01, a, y);
      for (let i = 1; i <= 12; i++) c.lineTo(lerp(a, b, i / 12), y + (i % 2 ? W * .012 : 0) + Math.sin(i / 12 * Math.PI) * W * .008);
      c.quadraticCurveTo(xl + W * .01, y + W * .01, xl, yT);
    },
    scallop(c, S, F, xr, xl, yT) {
      const W = S.W, y = S.bangY, a = xr - W * .05, b = xl + W * .05, n = 6;
      c.quadraticCurveTo(xr, y + W * .02, a, y + W * .01);
      for (let i = 0; i < n; i++) c.quadraticCurveTo(lerp(a, b, (i + .5) / n), y + W * .055, lerp(a, b, (i + 1) / n), y + (i === n - 1 ? W * .01 : -W * .005));
      c.quadraticCurveTo(xl, y + W * .02, xl, yT);
    },
    curtain(c, S, F, xr, xl, yT) { // belah tengah melengkung (curtain bangs)
      const W = S.W, fx = S.fx, py = lerp(F.top.y, S.bangY, .3);
      c.bezierCurveTo(xr - W * .02, S.bangY + W * .07, fx + W * .2, S.bangY + W * .04, fx + W * .07, lerp(py, S.bangY, .45));
      c.quadraticCurveTo(fx + W * .02, py + W * .015, fx, py);
      c.quadraticCurveTo(fx - W * .02, py + W * .015, fx - W * .07, lerp(py, S.bangY, .45));
      c.bezierCurveTo(fx - W * .2, S.bangY + W * .04, xl + W * .02, S.bangY + W * .07, xl, yT);
    },
    part(c, S, F, xr, xl, yT) { // tanpa poni, garis rambut belah tengah
      const W = S.W, fx = S.fx, py = F.top.y + W * .02;
      c.bezierCurveTo(xr - W * .03, lerp(yT, py, .7), fx + W * .26, py + W * .03, fx + W * .025, py - W * .01);
      c.lineTo(fx, py + W * .015); c.lineTo(fx - W * .025, py - W * .01);
      c.bezierCurveTo(fx - W * .26, py + W * .03, xl + W * .03, lerp(yT, py, .7), xl, yT);
    },
    spiky(c, S, F, xr, xl, yT) { // poni runcing anime
      const W = S.W, n = 7, fx = S.fx;
      for (let i = 0; i < n; i++) {
        const xm = lerp(xr, xl, (i + .5) / n), xe = lerp(xr, xl, (i + 1) / n), ctr = 1 - Math.min(1, Math.abs(xm - fx) / (W * .5));
        const tipY = lerp(yT + W * .03, S.bangY + W * .06, ctr) + (i % 2 ? W * .02 : 0), lean = (fx - xm) * .22, notch = S.bangY - W * .05;
        c.quadraticCurveTo(lerp(xm, xe, -.4), lerp(notch, tipY, .5), xm + lean, tipY);
        c.quadraticCurveTo(lerp(xm, xe, .3), lerp(notch, tipY, .4), xe, i === n - 1 ? yT : notch);
      }
    },
    side(c, S, F, xr, xl, yT) { // poni menyamping (tinggi di kanan, turun ke kiri)
      const W = S.W, y = S.bangY;
      const a = { x: xr - W * .1, y: y - W * .07 }, b = { x: xl + W * .03, y: y + W * .04 }, n = 5;
      c.quadraticCurveTo(xr - W * .02, y - W * .04, a.x, a.y);
      for (let i = 0; i < n; i++) {
        const p = { x: lerp(a.x, b.x, (i + 1) / n), y: lerp(a.y, b.y, (i + 1) / n) }, q = { x: lerp(a.x, b.x, (i + .35) / n), y: lerp(a.y, b.y, (i + .35) / n) };
        c.quadraticCurveTo(q.x, q.y + W * .06, p.x - W * .02, p.y + W * .045);
        if (i < n - 1) c.quadraticCurveTo(p.x, p.y + W * .01, p.x + W * .005, p.y - W * .02);
      }
      c.quadraticCurveTo(xl - W * .01, y + W * .03, xl, yT);
    }
  };
  function bangPath(c, S, F, edge, spiky) {
    const W = S.W, yT = S.yT, xr = S.fx + W * .47, xl = S.fx - W * .47;
    c.beginPath(); c.moveTo(S.cx - S.Rx, S.cy);
    if (spiky) spikyDome(c, S, spiky); else c.ellipse(S.cx, S.cy, S.Rx, S.Ry, 0, Math.PI, TAU);
    c.quadraticCurveTo(S.cx + S.Rx * 1.01, lerp(S.cy, yT, .55), xr, yT);
    EDGES[edge](c, S, F, xr, xl, yT);
    c.quadraticCurveTo(S.cx - S.Rx * 1.01, lerp(S.cy, yT, .55), S.cx - S.Rx, S.cy);
    c.closePath();
  }
  function bangStrands(c, S, col) {
    c.strokeStyle = col; c.globalAlpha = .38; c.lineWidth = S.W * .008;
    const oy = S.hairTop + S.Ry * .22;
    c.beginPath();
    for (let i = -4; i <= 4; i++) {
      const ex = S.fx + i * S.W * .115, ey = S.bangY + S.W * .05;
      c.moveTo(S.cx + i * S.W * .035, oy); c.quadraticCurveTo(S.cx + i * S.W * .1, lerp(oy, ey, .45), ex, ey);
    }
    c.stroke();
    c.globalAlpha = 1;
  }
  function hairShine(c, S, a) {
    c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = S.W * .045;
    c.beginPath(); c.ellipse(S.cx, S.cy, S.Rx * .8, S.Ry * .8, 0, Math.PI * 1.2, Math.PI * 1.43); c.stroke();
    c.lineWidth = S.W * .022; c.beginPath(); c.ellipse(S.cx, S.cy, S.Rx * .8, S.Ry * .8, 0, Math.PI * 1.5, Math.PI * 1.62); c.stroke();
  }
  /* pembuat gaya rambut: o = { cols[], line, strand?, shine?, back(F,S)→{yEnd, flare, inner?, tips, tipN, depth, wave, waves, bulge},
     bang: nama tepi, spiky?: jumlah duri, behind/mid/front(c,F,S,t): hiasan tambahan } */
  function hairStyle(o) {
    return (c, F, t) => {
      const S = skull(F), W = S.W, B = o.back(F, S);
      const g = c.createLinearGradient(0, S.hairTop, 0, Math.max(B.yEnd, S.yT + W * .25));
      o.cols.forEach((col, i) => g.addColorStop(i / (o.cols.length - 1), col));
      c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
      c.save(); outsideFace(c, F, .95, .97);
      if (o.behind) o.behind(c, F, S, t);
      backPath(c, S, B, o.spiky); c.fillStyle = g; c.fill();
      c.lineWidth = W * .011; c.strokeStyle = o.line; c.stroke();
      c.save(); c.clip(); backStrands(c, S, B, o.strand || o.line); faceShadow(c, F); c.restore();
      if (o.mid) o.mid(c, F, S, t, g);
      c.restore();
      // bayangan lembut poni di dahi, lalu poni
      c.save(); c.translate(0, W * .022); bangPath(c, S, F, o.bang, o.spiky); c.fillStyle = 'rgba(80,30,40,.16)'; c.fill(); c.restore();
      bangPath(c, S, F, o.bang, o.spiky); c.fillStyle = g; c.fill();
      c.lineWidth = W * .011; c.strokeStyle = o.line; c.stroke();
      c.save(); c.clip(); bangStrands(c, S, o.strand || o.line); hairShine(c, S, o.shine == null ? .3 : o.shine); c.restore();
      if (o.front) o.front(c, F, S, t);
      c.restore();
    };
  }

  /* ---------- hiasan kecil (pita, stroberi, bunga matahari) ---------- */
  const spriteCache = new Map();
  function drawSprite(c, key, x, y, r, rot, pad, fn) { // gambar statis di-cache per ukuran (bertingkat ~19%)
    const b = Math.max(6, Math.ceil(Math.pow(2, Math.ceil(Math.log2(Math.max(1, r)) * 4) / 4)));
    const k = key + '@' + b; let cv = spriteCache.get(k);
    if (!cv) {
      cv = document.createElement('canvas'); const n = Math.ceil(b * 2 * pad); cv.width = cv.height = n;
      const x2 = cv.getContext('2d'); x2.translate(n / 2, n / 2); x2.lineJoin = 'round'; x2.lineCap = 'round'; fn(x2, b);
      spriteCache.set(k, cv); if (spriteCache.size > 80) spriteCache.delete(spriteCache.keys().next().value);
    }
    const n = cv.width * r / b;
    c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.drawImage(cv, -n / 2, -n / 2, n, n); c.restore();
  }
  function bowArt(c, s, col, dark, dots) { // pita besar, s = setengah lebar
    c.lineJoin = 'round';
    const tails = () => [-1, 1].forEach(sd => {
      c.beginPath(); c.moveTo(sd * s * .06, s * .02); c.quadraticCurveTo(sd * s * .3, s * .45, sd * s * .55, s * .92);
      c.lineTo(sd * s * .36, s * .84); c.lineTo(sd * s * .24, s * 1.0); c.quadraticCurveTo(sd * s * .12, s * .5, -sd * s * .04, s * .1); c.closePath();
    });
    const loop = sd => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(sd * s * .3, -s * .78, sd * s * 1.08, -s * .62, sd * s * 1.0, -s * .02); c.bezierCurveTo(sd * s * 1.06, s * .58, sd * s * .32, s * .55, 0, 0); c.closePath(); };
    // garis luar putih ala stiker
    c.strokeStyle = '#fff'; c.lineWidth = s * .14;
    tails(); c.stroke(); [-1, 1].forEach(sd => { loop(sd); c.stroke(); });
    c.fillStyle = dark; tails(); c.fill();
    [-1, 1].forEach(sd => {
      loop(sd);
      const g = c.createRadialGradient(sd * s * .45, -s * .25, s * .05, sd * s * .5, 0, s * .8);
      g.addColorStop(0, '#fff'); g.addColorStop(.25, col); g.addColorStop(1, dark);
      c.fillStyle = g; c.fill();
      if (dots) { c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(sd * s * (.25 + (i % 3) * .3), -s * .4 + Math.floor(i / 3) * s * .33 + (i % 2) * s * .1, s * .06, 0, TAU); c.fill(); } c.restore(); }
      c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = s * .03;
      c.beginPath(); c.moveTo(sd * s * .15, -s * .1); c.quadraticCurveTo(sd * s * .5, -s * .3, sd * s * .8, -s * .25); c.stroke();
      c.beginPath(); c.moveTo(sd * s * .15, s * .1); c.quadraticCurveTo(sd * s * .5, s * .25, sd * s * .78, s * .2); c.stroke();
    });
    roundRectPath(c, -s * .17, -s * .22, s * .34, s * .44, s * .12);
    c.strokeStyle = '#fff'; c.lineWidth = s * .08; c.stroke();
    const gk = c.createLinearGradient(0, -s * .22, 0, s * .22); gk.addColorStop(0, col); gk.addColorStop(1, dark);
    c.fillStyle = gk; c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-s * .05, -s * .1, s * .05, s * .03, -.5, 0, TAU); c.fill();
  }
  const bow = (c, x, y, s, rot, col, dark, dots) => drawSprite(c, 'bow' + col + (dots ? 'd' : ''), x, y, s, rot, 1.25, (x2, b) => bowArt(x2, b, col, dark, dots));
  function strawberryArt(c, s) {
    const body = () => { c.beginPath(); c.moveTo(0, -s * .42); c.bezierCurveTo(s * .78, -s * .62, s * .78, s * .2, 0, s * .66); c.bezierCurveTo(-s * .78, s * .2, -s * .78, -s * .62, 0, -s * .42); c.closePath(); };
    c.strokeStyle = '#fff'; c.lineWidth = s * .16; body(); c.stroke();
    const g = c.createRadialGradient(-s * .2, -s * .2, s * .05, 0, 0, s * .75);
    g.addColorStop(0, '#ff9aa8'); g.addColorStop(.45, '#ff3355'); g.addColorStop(1, '#c0102c');
    body(); c.fillStyle = g; c.fill();
    c.fillStyle = '#ffe9a0';
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - (r > 1 ? r - 1 : 0); i++) {
      const n = 4 - (r > 1 ? r - 1 : 0), x = (i - (n - 1) / 2) * s * .24 + (r % 2) * s * .05, y = -s * .18 + r * s * .2;
      c.beginPath(); c.ellipse(x, y, s * .035, s * .05, 0, 0, TAU); c.fill();
    }
    // daun
    c.fillStyle = '#3dbb5c'; c.strokeStyle = '#fff'; c.lineWidth = s * .08;
    c.beginPath();
    for (let i = 0; i < 5; i++) { const a = Math.PI + i * Math.PI / 4; c.lineTo(Math.cos(a) * s * .38, -s * .44 + Math.sin(a) * s * .2 + s * .05); c.lineTo(Math.cos(a + Math.PI / 8) * s * .12, -s * .46 + Math.sin(a + Math.PI / 8) * s * .06); }
    c.closePath(); c.stroke(); c.fill();
    c.fillStyle = '#2e9a49'; roundRectPath(c, -s * .04, -s * .7, s * .08, s * .24, s * .04); c.fill();
    c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-s * .3, -s * .12, s * .07, s * .13, .4, 0, TAU); c.fill();
  }
  function sunflowerArt(c, r, face) {
    for (let layer = 0; layer < 2; layer++) {
      const n = 14, off = layer ? Math.PI / n : 0;
      c.fillStyle = layer ? '#ffd21f' : '#f5a516';
      for (let i = 0; i < n; i++) {
        const a = off + i * TAU / n; c.save(); c.rotate(a);
        c.beginPath(); c.moveTo(r * .3, 0); c.quadraticCurveTo(r * .7, -r * .2, r * (layer ? .95 : 1), 0); c.quadraticCurveTo(r * .7, r * .2, r * .3, 0); c.fill();
        c.restore();
      }
    }
    c.strokeStyle = 'rgba(190,110,0,.5)'; c.lineWidth = r * .03;
    const g = c.createRadialGradient(-r * .1, -r * .1, r * .02, 0, 0, r * .42);
    g.addColorStop(0, '#9a5a2a'); g.addColorStop(1, '#5b3216');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * .4, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = 'rgba(40,20,8,.45)';
    for (let i = 0; i < 18; i++) { const a = i * 2.4, d = r * .34 * Math.sqrt((i + .5) / 18); c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, r * .025, 0, TAU); c.fill(); }
    if (face) {
      c.strokeStyle = '#2a1608'; c.lineWidth = r * .045; c.lineCap = 'round';
      [-1, 1].forEach(sd => { c.beginPath(); c.arc(sd * r * .13, -r * .02, r * .06, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); });
      c.beginPath(); c.arc(0, r * .06, r * .1, Math.PI * .15, Math.PI * .85); c.stroke();
      c.fillStyle = 'rgba(255,120,150,.75)'; [-1, 1].forEach(sd => { c.beginPath(); c.ellipse(sd * r * .25, r * .1, r * .07, r * .045, 0, 0, TAU); c.fill(); });
    }
    c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(-r * .14, -r * .16, r * .1, r * .05, -.6, 0, TAU); c.fill();
  }

  /* ---------- gaya rambut ---------- */
  function twinTail(c, ax, ay, sd, len, W, sw, cols, line) {
    c.save(); c.translate(ax, ay); c.rotate(sw); c.scale(sd, 1);
    const w = W * .2, g = c.createLinearGradient(0, 0, w * 1.4, len);
    g.addColorStop(0, cols[0]); g.addColorStop(.5, cols[1]); g.addColorStop(1, cols[2]);
    c.beginPath(); c.moveTo(-w * .3, -w * .25);
    c.bezierCurveTo(w * 2.6, -w * 1.1, w * 2.9, len * .4, w * 1.9, len * .66);
    c.bezierCurveTo(w * 1.4, len * .8, w * 2.0, len * .95, w * 1.45, len);
    c.bezierCurveTo(w * .7, len * .93, w * .55, len * .74, w * 1.0, len * .58);
    c.bezierCurveTo(w * 1.5, len * .4, w * .9, len * .12, -w * .1, w * .4);
    c.closePath(); c.fillStyle = g; c.fill(); c.lineWidth = W * .011; c.strokeStyle = line; c.stroke();
    c.save(); c.clip(); c.strokeStyle = line; c.globalAlpha = .4; c.lineWidth = W * .009;
    for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(w * (.1 + i * .2), 0); c.bezierCurveTo(w * (2.0 + i * .1), -w * .3, w * (2.3 - i * .25), len * .4, w * (1.2 + i * .15), len * .8); c.stroke(); }
    c.globalAlpha = 1; c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = W * .035;
    c.beginPath(); c.moveTo(w * .8, -w * .2); c.quadraticCurveTo(w * 2.3, len * .12, w * 2.1, len * .42); c.stroke();
    c.restore(); c.restore();
  }
  const TT = ['#9a6440', '#7a4a2c', '#4e2a16'];
  const hairTwin = hairStyle({
    cols: ['#a06a45', '#7a4a2c', '#5a3119'], line: '#3d200f', bang: 'scallop',
    back: (F, S) => ({ yEnd: S.yT + S.W * .3, flare: .58, tips: 'point', tipN: 2, depth: .05 }),
    behind(c, F, S, t) {
      const W = S.W, len = S.H * 1.1;
      [-1, 1].forEach(sd => { const a = onHead(S, Math.PI * (sd < 0 ? 1.22 : 1.78), .97); twinTail(c, a.x, a.y, sd, len, W, Math.sin(t * 2.1 + sd) * .05 + sd * .05, TT, '#3d200f'); });
    },
    front(c, F, S) {
      [-1, 1].forEach(sd => { const a = onHead(S, Math.PI * (sd < 0 ? 1.22 : 1.78), 1.0); bow(c, a.x, a.y, S.W * .15, sd * .6, '#ff6fa5', '#d63a78', true); });
    }
  });
  const hairBuns = hairStyle({
    cols: ['#5a3524', '#432517', '#2c160c'], line: '#1d0d05', bang: 'scallop', shine: .28,
    back: (F, S) => ({ yEnd: S.yT + S.W * .32, flare: .57, tips: 'point', tipN: 2, depth: .06 }),
    behind(c, F, S, t) {
      const W = S.W;
      [-1, 1].forEach(sd => {
        const p = onHead(S, Math.PI * (1.5 + sd * .25), 1.12), r = W * .21;
        const g = c.createRadialGradient(p.x - r * .3, p.y - r * .35, r * .1, p.x, p.y, r);
        g.addColorStop(0, '#6e4430'); g.addColorStop(1, '#2c160c');
        c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill();
        c.lineWidth = W * .011; c.strokeStyle = '#1d0d05'; c.stroke();
        c.strokeStyle = 'rgba(20,8,2,.5)'; c.lineWidth = W * .01;
        for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(p.x, p.y, r * (.3 + i * .22), Math.PI * (.9 + i * .3), Math.PI * (2.2 + i * .3)); c.stroke(); }
        c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = W * .03; c.beginPath(); c.arc(p.x, p.y, r * .7, Math.PI * 1.15, Math.PI * 1.45); c.stroke();
      });
    },
    front(c, F, S, t) {
      const W = S.W;
      [-1, 1].forEach(sd => { // ikat rambut pom-pom + helai pembingkai wajah
        const p = onHead(S, Math.PI * (1.5 + sd * .25), 1.12), r = W * .21, a = Math.PI * (1.5 + sd * .25) + Math.PI;
        const q = { x: p.x + Math.cos(a) * r * .5, y: p.y + Math.sin(a) * r * .5 };
        c.save(); c.translate(q.x, q.y); c.rotate(a + Math.PI / 2);
        for (let i = -3; i <= 3; i++) { c.fillStyle = i % 2 ? '#ff8fc0' : '#ffc2dd'; c.beginPath(); c.arc(i * r * .16, -Math.abs(i) * r * .04, r * .13, 0, TAU); c.fill(); }
        c.fillStyle = 'rgba(255,255,255,.7)'; [-2, 0, 2].forEach(i => { c.beginPath(); c.arc(i * r * .16 - r * .04, -Math.abs(i) * r * .04 - r * .05, r * .035, 0, TAU); c.fill(); });
        c.restore();
        // helai tipis pembingkai wajah
        const x0 = S.fx + sd * W * .44, y0 = S.yT - W * .03, sw = Math.sin(t * 2 + sd) * W * .012, len = W * .3;
        c.beginPath(); c.moveTo(x0 - sd * W * .035, y0);
        c.bezierCurveTo(x0 + sd * W * .02, y0 + len * .4, x0 - sd * W * .05 + sw, y0 + len * .7, x0 - sd * W * .01 + sw, y0 + len);
        c.bezierCurveTo(x0 - sd * W * .005, y0 + len * .6, x0 + sd * W * .03, y0 + len * .35, x0 + sd * W * .01, y0);
        c.closePath(); c.fillStyle = '#3e2215'; c.fill();
        sparkle(c, p.x + sd * r * .9, p.y - r * .8, W * .05, .5 + .5 * Math.sin(t * 3.5 + sd));
      });
    }
  });
  function sideLocks(c, F, S, cols, line, len, w) { // helai depan sejajar pipi (gaya hime)
    const W = S.W;
    [-1, 1].forEach(sd => {
      const x0 = S.fx + sd * W * .47, x1 = S.fx + sd * W * (.47 - w), y0 = S.yT - W * .06, y1 = y0 + len;
      const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]);
      c.beginPath(); c.moveTo(x0 + sd * W * .02, y0); c.quadraticCurveTo(x0 + sd * W * .03, lerp(y0, y1, .5), x0, y1);
      c.lineTo(x1, y1 - W * .01); c.quadraticCurveTo(x1 - sd * W * .005, lerp(y0, y1, .4), x1 - sd * W * .02, y0);
      c.closePath(); c.fillStyle = g; c.fill(); c.lineWidth = W * .01; c.strokeStyle = line; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = W * .012;
      c.beginPath(); c.moveTo(lerp(x0, x1, .5), y0 + W * .03); c.lineTo(lerp(x0, x1, .5), y1 - W * .04); c.stroke();
    });
  }
  const hairHime = hairStyle({
    cols: ['#3a3f5c', '#1d1f2e', '#14151f', '#0c0c14'], line: '#05050a', strand: '#5a6488', bang: 'blunt', shine: .34,
    back: (F, S) => ({ yEnd: S.chinY + S.H * .85, flare: .62, inner: .3, tips: 'blunt', depth: .03 }),
    front(c, F, S) { sideLocks(c, F, S, ['#262a3d', '#14151f'], '#05050a', lerp(0, S.chinY, .78) - S.yT + S.W * .06, .12); }
  });
  const hairWavy = hairStyle({
    cols: ['#c98a4b', '#a86a34', '#8a4f22', '#6b3a17'], line: '#4a250d', strand: '#ffd29a', bang: 'curtain', shine: .3,
    back: (F, S) => ({ yEnd: S.chinY + S.H * .7, flare: .7, inner: .38, tips: 'wavy', tipN: 3, depth: .045, wave: .055, waves: 4, bulge: .05 })
  });
  function wispBangs(c, F, S, col, line, t) { // poni tipis tembus pandang (Korea)
    const W = S.W, oy = lerp(F.top.y, S.bangY, .15), n = 11;
    c.fillStyle = col; c.strokeStyle = line; c.lineWidth = W * .006;
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n - .5, x0 = S.fx + u * W * .62, w = W * (.035 + .012 * Math.cos(i * 1.7)), len = S.bangY + W * (.045 - Math.abs(u) * .06) - oy;
      const sw = Math.sin(t * 1.6 + i) * W * .004, lean = u * W * .08;
      c.beginPath(); c.moveTo(x0 - w, oy);
      c.quadraticCurveTo(x0 - w * .6 + lean * .5, oy + len * .6, x0 + lean + sw, oy + len);
      c.quadraticCurveTo(x0 + w * .7 + lean * .5, oy + len * .55, x0 + w, oy);
      c.closePath(); c.fill(); c.stroke();
    }
  }
  const hairKorean = hairStyle({
    cols: ['#4a2e22', '#3a2219', '#2a1710', '#1f110b'], line: '#140904', strand: '#8a5a44', bang: 'part', shine: .26,
    back: (F, S) => ({ yEnd: S.chinY + S.H * .45, flare: .6, inner: .31, tips: 'point', tipN: 3, depth: .045, wave: .012, waves: 2 }),
    front(c, F, S, t) {
      wispBangs(c, F, S, '#3a2219', 'rgba(20,9,4,.6)', t);
      const W = S.W; c.strokeStyle = '#2a1710'; c.lineWidth = W * .016;
      [-1, 1].forEach(sd => { const x0 = S.fx + sd * W * .44, y0 = S.yT - W * .04; c.beginPath(); c.moveTo(x0, y0); c.bezierCurveTo(x0 - sd * W * .06, y0 + W * .15, x0 + sd * W * .02, y0 + W * .3, x0 - sd * W * .04, y0 + W * .45); c.stroke(); });
    }
  });
  const hairOmbre = hairStyle({
    cols: ['#ff8cc6', '#ff9fd0', '#e7a6ee', '#c4a3ff', '#a98bff'], line: '#a8559a', strand: '#fff0fb', bang: 'side', shine: .4,
    back: (F, S) => ({ yEnd: S.chinY + S.H * .8, flare: .66, inner: .31, tips: 'wavy', tipN: 3, depth: .04, wave: .035, waves: 3.5, ph: 1, bulge: .04 }),
    front(c, F, S, t) {
      for (let k = 0; k < 4; k++) sparkle(c, S.cx + Math.cos(k * 1.9) * S.Rx * 1.05, S.cy + S.Ry * (.25 + k * .35), S.W * .045, Math.max(0, Math.sin(t * 3 + k * 1.7)), '#fff');
    }
  });
  const hairAnime = hairStyle({
    cols: ['#7fd4ff', '#3b9cff', '#2a6ff0', '#1d4fc4'], line: '#102a78', strand: '#c8ecff', bang: 'spiky', spiky: 7, shine: .4,
    back: (F, S) => ({ yEnd: S.chinY + S.H * .12, flare: .66, inner: .3, tips: 'point', tipN: 3, depth: .09 }),
    front(c, F, S, t) { // antena (ahoge) memantul
      const W = S.W, p = onHead(S, Math.PI * 1.47, 1.12), b = Math.sin(t * 4.5) * .2;
      c.save(); c.translate(p.x, p.y); c.rotate(b);
      c.beginPath(); c.moveTo(-W * .03, 0); c.bezierCurveTo(-W * .05, -W * .2, W * .2, -W * .28, W * .16, -W * .14);
      c.bezierCurveTo(W * .12, -W * .22, W * .02, -W * .15, W * .03, 0); c.closePath();
      c.fillStyle = '#3b9cff'; c.fill(); c.lineWidth = W * .01; c.strokeStyle = '#102a78'; c.stroke();
      c.restore();
    }
  });
  function braid(c, x0, y0, x1, y1, W, cols, line, t, sd) {
    const n = 9, dx = (x1 - x0) / n, dy = (y1 - y0) / n, len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
    for (let i = 0; i < n; i++) {
      const s = 1 - i * .045, cx = x0 + dx * (i + .5), cy = y0 + dy * (i + .5), side = i % 2 ? 1 : -1;
      c.save(); c.translate(cx + side * W * .018 * s, cy); c.rotate(ang - Math.PI / 2 - side * .6);
      const g = c.createLinearGradient(-W * .08, 0, W * .08, 0); g.addColorStop(0, cols[1]); g.addColorStop(.5, cols[0]); g.addColorStop(1, cols[2]);
      c.beginPath(); c.moveTo(0, -len * .85); c.bezierCurveTo(W * .1 * s, -len * .5, W * .07 * s, len * .55, 0, len * .8);
      c.bezierCurveTo(-W * .07 * s, len * .55, -W * .1 * s, -len * .5, 0, -len * .85); c.fillStyle = g; c.fill();
      c.lineWidth = W * .009; c.strokeStyle = line; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = W * .012; c.beginPath(); c.ellipse(0, 0, W * .045 * s, len * .5, 0, Math.PI * 1.1, Math.PI * 1.45); c.stroke();
      c.restore();
    }
    // ikat + ujung kuas
    const sw = Math.sin(t * 2 + sd) * .15;
    c.save(); c.translate(x1, y1); c.rotate(ang - Math.PI / 2 + sw);
    c.fillStyle = cols[1];
    c.beginPath(); c.moveTo(-W * .05, 0); c.quadraticCurveTo(-W * .1, W * .12, -W * .03, W * .17); c.lineTo(0, W * .12); c.lineTo(W * .03, W * .17); c.quadraticCurveTo(W * .1, W * .12, W * .05, 0); c.closePath();
    c.fill(); c.lineWidth = W * .009; c.strokeStyle = line; c.stroke();
    c.restore();
    flower(c, x1, y1, W * .085, '#ff9fc6', t * .4 + sd);
  }
  const BR = ['#f2c27a', '#c98b3f', '#a96d2a'];
  const hairBraids = hairStyle({
    cols: ['#f0c070', '#d9a050', '#b77c30'], line: '#7a4d14', strand: '#fff1c8', bang: 'part', shine: .38,
    back: (F, S) => ({ yEnd: S.yT + S.W * .34, flare: .6, tips: 'point', tipN: 2, depth: .04 }),
    front(c, F, S, t) {
      const W = S.W;
      [-1, 1].forEach(sd => braid(c, S.cx + sd * W * .5, S.yT + W * .05, S.cx + sd * W * .58, S.chinY + S.H * .55, W, BR, '#7a4d14', t, sd));
    }
  });
  const hairPixie = hairStyle({
    cols: ['#f4eefc', '#d9cdf0', '#b9a8dc', '#9a86c4'], line: '#6c5a94', strand: '#ffffff', bang: 'side', shine: .5,
    back: (F, S) => ({ yEnd: S.yT + S.W * .2, flare: .55, tips: 'point', tipN: 2, depth: .07, bulge: .02 }),
    front(c, F, S, t) {
      const W = S.W; // helai runcing di depan telinga
      [-1, 1].forEach(sd => {
        const x0 = S.fx + sd * W * .47, y0 = S.yT - W * .05;
        c.beginPath(); c.moveTo(x0 + sd * W * .02, y0); c.quadraticCurveTo(x0, y0 + W * .12, x0 - sd * W * .04, y0 + W * .2);
        c.quadraticCurveTo(x0 - sd * W * .03, y0 + W * .08, x0 - sd * W * .07, y0); c.closePath();
        c.fillStyle = '#c4b4e2'; c.fill(); c.lineWidth = W * .008; c.strokeStyle = '#6c5a94'; c.stroke();
      });
    }
  });

  /* ======================= AKSESORI KEPALA LUCU ======================= */
  function headbandArc(c, S, col, col2, w) {
    c.save(); c.lineCap = 'round';
    c.strokeStyle = col2; c.lineWidth = w * 1.25; c.beginPath(); c.ellipse(S.cx, S.cy, S.Rx * .97, S.Ry * .9, 0, Math.PI * 1.04, Math.PI * 1.96); c.stroke();
    c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(S.cx, S.cy, S.Rx * .97, S.Ry * .9, 0, Math.PI * 1.04, Math.PI * 1.96); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = w * .3; c.beginPath(); c.ellipse(S.cx, S.cy, S.Rx * .97, S.Ry * .9 - w * .2, 0, Math.PI * 1.15, Math.PI * 1.45); c.stroke();
    c.restore();
  }
  function drawBowBand(c, F, t) {
    const S = skull(F), W = S.W;
    headbandArc(c, S, '#ff7eb3', '#d94a86', W * .05);
    const p = onHead(S, Math.PI * 1.4, .92), wob = Math.sin(t * 2.2) * .05;
    bow(c, p.x, p.y, W * .3, -.28 + wob, '#ff6fa5', '#d63a78', true);
    for (let k = 0; k < 3; k++) sparkle(c, p.x + W * (.32 - k * .3), p.y - W * (.28 - (k % 2) * .12), W * .04, Math.max(0, Math.sin(t * 3.4 + k * 2)));
  }
  function drawStrawberry(c, F, t) {
    const S = skull(F), W = S.W, bob = Math.sin(t * 2.5) * .06;
    const L1 = onHead(S, Math.PI * 1.13, .9), L2 = onHead(S, Math.PI * 1.27, .92), R1 = onHead(S, Math.PI * 1.85, .9);
    // jepit mutiara di bawahnya
    [[L1, -.9], [L2, -.55], [R1, .8]].forEach(([a, r]) => { // jepit pastel di bawah stroberi
      c.save(); c.translate(a.x, a.y + W * .03); c.rotate(r);
      roundRectPath(c, -W * .11, -W * .022, W * .22, W * .044, W * .022);
      c.fillStyle = '#ffd1e3'; c.fill(); c.lineWidth = W * .01; c.strokeStyle = '#fff'; c.stroke();
      c.restore();
    });
    const sw = (x, y, s, r) => drawSprite(c, 'strawb', x, y, s, r, 1.1, strawberryArt);
    sw(L1.x, L1.y, W * .12, -.5 + bob); sw(L2.x, L2.y, W * .15, -.2 - bob); sw(R1.x, R1.y, W * .13, .45 + bob);
    sparkle(c, L2.x + W * .14, L2.y - W * .1, W * .035, Math.max(0, Math.sin(t * 3 + 1)));
    sparkle(c, R1.x - W * .12, R1.y - W * .12, W * .03, Math.max(0, Math.sin(t * 3 + 3)));
  }
  function drawBearHat(c, F, t) {
    const S = skull(F), W = S.W, by = F.browY - W * .07, rx = S.Rx * 1.06, top = S.hairTop - W * .02, ry = by - top;
    c.save(); c.lineJoin = 'round';
    // telinga
    [-1, 1].forEach(sd => {
      const a = Math.PI * (1.5 + sd * .3), ex = S.cx + Math.cos(a) * rx * .92, ey = by + Math.sin(a) * ry * .92, r = W * .16;
      const g = c.createRadialGradient(ex - r * .3, ey - r * .3, r * .1, ex, ey, r);
      g.addColorStop(0, '#b97f52'); g.addColorStop(1, '#7a4a28');
      c.fillStyle = g; c.beginPath(); c.arc(ex, ey, r, 0, TAU); c.fill(); c.lineWidth = W * .012; c.strokeStyle = '#4a2a14'; c.stroke();
      c.fillStyle = '#ffc9a6'; c.beginPath(); c.arc(ex + sd * r * .05, ey + r * .08, r * .55, 0, TAU); c.fill();
    });
    // kubah rajut
    const g = c.createLinearGradient(0, top, 0, by); g.addColorStop(0, '#c58a5c'); g.addColorStop(1, '#8a5530');
    c.beginPath(); c.ellipse(S.cx, by, rx, ry, 0, Math.PI, TAU); c.closePath(); c.fillStyle = g; c.fill(); c.lineWidth = W * .012; c.strokeStyle = '#4a2a14'; c.stroke();
    c.save(); c.clip(); c.strokeStyle = 'rgba(70,35,15,.25)'; c.lineWidth = W * .012;
    for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(S.cx + i * W * .02, top); c.quadraticCurveTo(S.cx + i * rx * .2, lerp(top, by, .45), S.cx + i * rx * .19, by); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = W * .05; c.beginPath(); c.ellipse(S.cx, by, rx * .78, ry * .8, 0, Math.PI * 1.2, Math.PI * 1.42); c.stroke();
    c.restore();
    // lipatan bawah (rib)
    const bh = W * .13;
    c.beginPath(); c.moveTo(S.cx - rx * 1.02, by - bh * .5); c.quadraticCurveTo(S.cx, by - bh * 1.3, S.cx + rx * 1.02, by - bh * .5);
    c.lineTo(S.cx + rx * 1.02, by + bh * .45); c.quadraticCurveTo(S.cx, by - bh * .3, S.cx - rx * 1.02, by + bh * .45); c.closePath();
    const gb = c.createLinearGradient(0, by - bh, 0, by + bh * .5); gb.addColorStop(0, '#f3e3cf'); gb.addColorStop(1, '#d8bf9f');
    c.fillStyle = gb; c.fill(); c.lineWidth = W * .012; c.strokeStyle = '#8a6a4a'; c.stroke();
    c.save(); c.clip(); c.strokeStyle = 'rgba(120,90,60,.35)'; c.lineWidth = W * .01;
    for (let i = -9; i <= 9; i++) { const x = S.cx + i * rx * .11; c.beginPath(); c.moveTo(x, by - bh * 1.2); c.lineTo(x, by + bh); c.stroke(); }
    c.restore();
    // wajah beruang kecil di topi
    const fx = S.cx, fy = lerp(top, by, .55);
    c.fillStyle = '#3a2210'; [-1, 1].forEach(sd => { c.beginPath(); c.arc(fx + sd * W * .07, fy, W * .022, 0, TAU); c.fill(); });
    c.fillStyle = '#f3dcc3'; c.beginPath(); c.ellipse(fx, fy + W * .06, W * .07, W * .05, 0, 0, TAU); c.fill();
    c.fillStyle = '#3a2210'; c.beginPath(); c.ellipse(fx, fy + W * .045, W * .025, W * .017, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,120,140,.6)'; [-1, 1].forEach(sd => { c.beginPath(); c.ellipse(fx + sd * W * .12, fy + W * .04, W * .03, W * .018, 0, 0, TAU); c.fill(); });
    c.restore();
  }
  function bee(c, x, y, s, t) {
    c.save(); c.translate(x, y); c.rotate(Math.sin(t * 6) * .15);
    c.fillStyle = 'rgba(255,255,255,.8)'; const fl = .7 + .3 * Math.abs(Math.sin(t * 30));
    c.beginPath(); c.ellipse(-s * .2, -s * .55, s * .3, s * .45 * fl, -.4, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(s * .2, -s * .55, s * .3, s * .45 * fl, .4, 0, TAU); c.fill();
    c.fillStyle = '#ffd21f'; c.beginPath(); c.ellipse(0, 0, s * .6, s * .42, 0, 0, TAU); c.fill();
    c.save(); c.clip(); c.fillStyle = '#2a1a08'; [-.15, .2].forEach(k => c.fillRect(k * s, -s, s * .16, s * 2)); c.restore();
    c.fillStyle = '#2a1a08'; c.beginPath(); c.arc(-s * .38, -s * .06, s * .06, 0, TAU); c.fill();
    c.restore();
  }
  function drawSunflowerBand(c, F, t) {
    const S = skull(F), W = S.W;
    headbandArc(c, S, '#5cc46d', '#2f8f45', W * .04);
    const spots = [[1.17, .1, .085], [1.3, -.25, .15], [1.5, .3, .1], [1.66, -.1, .13], [1.83, .2, .09]];
    spots.forEach(([a], i) => { const p = onHead(S, Math.PI * a, .9); leaf(c, p.x, p.y, W * .14, -Math.PI / 2 + (i % 2 ? .9 : -.9) + (a - 1.5) * 2); });
    spots.forEach(([a, rot, r], i) => {
      const p = onHead(S, Math.PI * a, .9), big = r > .12;
      drawSprite(c, big ? 'sunf' : 'sunfs', p.x, p.y, W * r, rot + Math.sin(t * 1.5 + i) * .06, 1.05, (x2, b) => sunflowerArt(x2, b, big));
    });
    const bx = S.cx + Math.cos(t * 1.3) * S.Rx * .9, by = S.hairTop - W * .05 + Math.sin(t * 2.6) * W * .06;
    bee(c, bx, by, W * .07, t);
  }
  function drawTiara(c, F, t) {
    const S = skull(F), W = S.W, w = W * .76, x0 = S.cx - w / 2, by = F.top.y - S.H * .07;
    const Y = x => by + Math.pow((x - S.cx) / (w / 2), 2) * W * .07; // dasar melengkung mengikuti kepala
    const peaks = [[.0, .07], [.12, .12], [.26, .18], [.5, .3], [.74, .18], [.88, .12], [1, .07]];
    const path = () => {
      c.beginPath(); c.moveTo(x0, Y(x0));
      for (let i = 0; i < peaks.length - 1; i++) {
        const [u0, h0] = peaks[i], [u1, h1] = peaks[i + 1], xa = x0 + w * u0, xb = x0 + w * u1, xm = (xa + xb) / 2;
        c.quadraticCurveTo(xa + (xm - xa) * .5, Y(xa) - W * h0 * .9, xm, Y(xm) - W * Math.min(h0, h1) * .45);
        c.quadraticCurveTo(xb - (xb - xm) * .5, Y(xb) - W * h1 * .9, xb, Y(xb) - W * h1);
      }
      const xe = x0 + w; c.lineTo(xe, Y(xe) + W * .035);
      for (let i = 20; i >= 0; i--) { const x = x0 + w * i / 20; c.lineTo(x, Y(x) + W * .035); }
      c.closePath();
    };
    c.save(); c.lineJoin = 'round';
    path(); const g = c.createLinearGradient(0, by - W * .3, 0, by + W * .05);
    g.addColorStop(0, '#ffffff'); g.addColorStop(.45, '#e3e8f5'); g.addColorStop(1, '#9fa9c4');
    c.fillStyle = g; c.fill(); c.lineWidth = W * .012; c.strokeStyle = '#7b86a6'; c.stroke();
    // kilau yang menyapu
    c.save(); c.clip();
    const sx = x0 - w * .3 + ((t * .35) % 1) * w * 1.6;
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.moveTo(sx, by + W * .1); c.lineTo(sx + W * .08, by + W * .1); c.lineTo(sx + W * .2, by - W * .4); c.lineTo(sx + W * .12, by - W * .4); c.fill();
    // filigri
    c.strokeStyle = 'rgba(123,134,166,.6)'; c.lineWidth = W * .008;
    [.26, .5, .74].forEach(u => { const x = x0 + w * u; c.beginPath(); c.arc(x, Y(x) - W * .06, W * .035, 0, TAU); c.stroke(); });
    c.restore();
    // permata
    const gem = (x, y, r, col) => {
      const gg = c.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r); gg.addColorStop(0, '#fff'); gg.addColorStop(.35, col); gg.addColorStop(1, 'rgba(0,0,0,.35)');
      c.fillStyle = gg; c.beginPath(); c.moveTo(x, y - r * 1.2); c.lineTo(x + r, y); c.lineTo(x, y + r * 1.2); c.lineTo(x - r, y); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = r * .15; c.stroke();
    };
    gem(S.cx, Y(S.cx) - W * .15, W * .055, '#ff6fae');
    [.26, .74].forEach(u => { const x = x0 + w * u; gem(x, Y(x) - W * .06, W * .03, '#7fd8ff'); });
    [.12, .88].forEach(u => { const x = x0 + w * u; gem(x, Y(x) - W * .05, W * .02, '#c9a6ff'); });
    c.fillStyle = '#fff';
    for (let i = 1; i < 12; i++) { const x = x0 + w * i / 12; c.beginPath(); c.arc(x, Y(x) + W * .017, W * .012, 0, TAU); c.fill(); }
    c.restore();
    [[.5, .15], [.26, .06], [.74, .06], [.12, .05], [.88, .05]].forEach(([u, h], k) => {
      const x = x0 + w * u, a = Math.max(0, Math.sin(t * 3.2 + k * 1.9));
      sparkle(c, x + W * .03, Y(x) - W * h - W * .04, W * (.05 + .03 * a), a);
    });
  }
  /* ---------- hewan ---------- */
  function drawFox(c, F, t) {
    const S = skull(F), W = S.W, tw = Math.max(0, Math.sin(t * 2.3)) ** 10 * .3;
    [-1, 1].forEach(sd => {
      const a = Math.PI * (1.5 + sd * .25), p = onHead(S, a, .92);
      c.save(); c.translate(p.x, p.y); c.rotate(sd * .38 + (sd < 0 ? -tw : 0));
      const w = W * .34, h = W * .44;
      const ear = () => { c.beginPath(); c.moveTo(-w / 2, 0); c.quadraticCurveTo(-w * .4, -h * .65, -w * .02, -h); c.quadraticCurveTo(w * .38, -h * .6, w / 2, 0); c.closePath(); };
      ear(); const g = c.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, '#ff9a3c'); g.addColorStop(1, '#e86a12');
      c.fillStyle = g; c.fill(); c.lineWidth = W * .013; c.strokeStyle = '#9a3e05'; c.stroke();
      c.save(); ear(); c.clip(); c.fillStyle = '#3a1e10'; c.beginPath(); c.ellipse(-w * .02, -h, w * .4, h * .26, 0, 0, TAU); c.fill(); c.restore();
      c.beginPath(); c.moveTo(-w * .3, -h * .04); c.quadraticCurveTo(-w * .22, -h * .5, -w * .03, -h * .7); c.quadraticCurveTo(w * .2, -h * .48, w * .3, -h * .04); c.closePath();
      const gi = c.createLinearGradient(0, -h * .7, 0, 0); gi.addColorStop(0, '#ffc9a8'); gi.addColorStop(1, '#fff3e6');
      c.fillStyle = gi; c.fill();
      c.fillStyle = '#fffaf3'; // bulu halus di pangkal
      for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(lerp(-w * .3, w * .3, i / 4), -h * .06 - Math.sin(i / 4 * Math.PI) * h * .06, w * .11, h * .09, 0, 0, TAU); c.fill(); }
      c.restore();
    });
    // hidung hitam + garis pipi
    const nx = F.nose.x, ny = F.nose.y;
    c.fillStyle = '#1d1414'; c.beginPath(); c.moveTo(nx - W * .05, ny - W * .025); c.quadraticCurveTo(nx, ny - W * .045, nx + W * .05, ny - W * .025); c.quadraticCurveTo(nx + W * .02, ny + W * .04, nx, ny + W * .04); c.quadraticCurveTo(nx - W * .02, ny + W * .04, nx - W * .05, ny - W * .025); c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(nx - W * .015, ny - W * .018, W * .014, W * .008, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(214,96,20,.85)'; c.lineWidth = W * .016; c.lineCap = 'round';
    [[F.cheekL, -1], [F.cheekR, 1]].forEach(([p, sd]) => { for (let i = 0; i < 3; i++) { const y = p.y - W * .02 + i * W * .035, x = p.x + sd * W * .06; c.beginPath(); c.moveTo(x, y); c.lineTo(x + sd * W * .07, y - W * .01 + i * W * .008); c.stroke(); } });
  }
  function drawDeer(c, F, t) {
    const S = skull(F), W = S.W;
    // telinga rusa ke samping
    [-1, 1].forEach(sd => {
      const p = onHead(S, Math.PI * (1.5 + sd * .38), .98), fl = Math.sin(t * 2 + sd) * .06;
      c.save(); c.translate(p.x, p.y); c.rotate(sd * 1.05 + fl); c.scale(sd, 1);
      c.beginPath(); c.moveTo(-W * .07, 0); c.quadraticCurveTo(-W * .08, -W * .2, W * .02, -W * .26); c.quadraticCurveTo(W * .1, -W * .18, W * .07, 0); c.closePath();
      c.fillStyle = '#c98a55'; c.fill(); c.lineWidth = W * .011; c.strokeStyle = '#7a4a24'; c.stroke();
      c.beginPath(); c.moveTo(-W * .035, -W * .02); c.quadraticCurveTo(-W * .045, -W * .17, W * .015, -W * .2); c.quadraticCurveTo(W * .065, -W * .14, W * .04, -W * .02); c.closePath();
      c.fillStyle = '#ffc8c8'; c.fill(); c.restore();
    });
    // tanduk
    [-1, 1].forEach(sd => {
      const p = onHead(S, Math.PI * (1.5 + sd * .2), .95);
      c.save(); c.translate(p.x, p.y); c.scale(sd, 1); c.rotate(.1);
      const tines = () => {
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(W * .02, -W * .22, W * .14, -W * .4);
        c.moveTo(W * .025, -W * .15); c.quadraticCurveTo(-W * .07, -W * .22, -W * .06, -W * .32);
        c.moveTo(W * .08, -W * .31); c.quadraticCurveTo(W * .18, -W * .3, W * .24, -W * .36);
        c.moveTo(W * .12, -W * .37); c.quadraticCurveTo(W * .07, -W * .46, W * .1, -W * .52);
      };
      c.lineCap = 'round'; c.lineJoin = 'round';
      tines(); c.strokeStyle = '#5b3416'; c.lineWidth = W * .062; c.stroke();
      tines(); c.strokeStyle = '#b07a46'; c.lineWidth = W * .042; c.stroke();
      c.save(); c.translate(-W * .008, -W * .008); tines(); c.strokeStyle = 'rgba(255,230,190,.55)'; c.lineWidth = W * .012; c.stroke(); c.restore();
      c.restore();
    });
    // bunga & daun di pangkal
    const fl = [[1.36, '#ffb3cf', .08], [1.43, '#ffffff', .06], [1.57, '#ffd6e5', .065], [1.64, '#ff9fc0', .085]];
    fl.forEach(([a], i) => { const p = onHead(S, Math.PI * a, .93); leaf(c, p.x, p.y, W * .12, -Math.PI / 2 + (i < 2 ? -1 : 1) * 1.1); });
    fl.forEach(([a, col, r], i) => { const p = onHead(S, Math.PI * a, .93); flower(c, p.x, p.y, W * r, col, t * .3 + i * 1.3); });
    // bintik rusa di pipi + hidung
    c.fillStyle = 'rgba(255,255,255,.85)';
    [[F.cheekL, -1], [F.cheekR, 1]].forEach(([p, sd]) => [[0, 0, .018], [.05, -.03, .013], [.04, .04, .015], [.09, .01, .011], [-.02, .06, .01]].forEach(([dx, dy, r]) => { c.beginPath(); c.arc(p.x + sd * W * (dx + .03), p.y - W * .02 + W * dy, W * r, 0, TAU); c.fill(); }));
    c.fillStyle = '#4a2a18'; c.beginPath(); c.ellipse(F.nose.x, F.nose.y, W * .045, W * .03, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(F.nose.x - W * .013, F.nose.y - W * .01, W * .012, W * .007, 0, 0, TAU); c.fill();
  }
  function fuzzyEar(c, x, y, r, outer, inner) {
    const g = c.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r * 1.05);
    g.addColorStop(0, outer[0]); g.addColorStop(1, outer[1]);
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.lineWidth = r * .06; c.strokeStyle = 'rgba(255,255,255,.9)'; c.stroke();
    if (inner) { c.fillStyle = inner; c.beginPath(); c.arc(x, y + r * .12, r * .5, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(x - r * .35, y - r * .4, r * .25, r * .14, -.6, 0, TAU); c.fill();
  }
  function drawPanda(c, F, t) {
    const S = skull(F), W = S.W, wig = Math.sin(t * 2.4) * W * .006;
    [-1, 1].forEach(sd => { const p = onHead(S, Math.PI * (1.5 + sd * .27), .95); fuzzyEar(c, p.x, p.y + (sd < 0 ? wig : -wig), W * .17, ['#55555f', '#16161c'], '#2c2c34'); });
    // daun bambu kecil
    const p = onHead(S, Math.PI * 1.8, .95);
    leaf(c, p.x + W * .05, p.y + W * .05, W * .2, -.4); leaf(c, p.x + W * .05, p.y + W * .05, W * .16, .3);
    // hidung & pipi
    const nx = F.nose.x, ny = F.nose.y;
    c.fillStyle = '#16161c'; c.beginPath(); c.moveTo(nx - W * .045, ny - W * .02); c.quadraticCurveTo(nx, ny - W * .04, nx + W * .045, ny - W * .02); c.quadraticCurveTo(nx + W * .015, ny + W * .035, nx, ny + W * .035); c.quadraticCurveTo(nx - W * .015, ny + W * .035, nx - W * .045, ny - W * .02); c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(nx - W * .012, ny - W * .016, W * .012, W * .007, 0, 0, TAU); c.fill();
    [[F.cheekL, -1], [F.cheekR, 1]].forEach(([q, sd]) => { const g = c.createRadialGradient(q.x, q.y + W * .02, 0, q.x, q.y + W * .02, W * .09); g.addColorStop(0, 'rgba(255,110,150,.55)'); g.addColorStop(1, 'rgba(255,110,150,0)'); c.fillStyle = g; c.beginPath(); c.arc(q.x, q.y + W * .02, W * .09, 0, TAU); c.fill(); });
  }
  function drawHamster(c, F, t) {
    const S = skull(F), W = S.W, tw = Math.max(0, Math.sin(t * 3)) ** 12 * .25;
    [-1, 1].forEach(sd => {
      const p = onHead(S, Math.PI * (1.5 + sd * .3), .9);
      c.save(); c.translate(p.x, p.y); c.rotate(sd * (.35 + (sd > 0 ? tw : 0)));
      c.fillStyle = '#e8a368'; c.beginPath(); c.ellipse(0, 0, W * .11, W * .1, 0, 0, TAU); c.fill(); c.lineWidth = W * .01; c.strokeStyle = '#a8632c'; c.stroke();
      c.fillStyle = '#ffb8c4'; c.beginPath(); c.ellipse(0, W * .01, W * .065, W * .058, 0, 0, TAU); c.fill();
      c.restore();
    });
    // pipi gembul
    [[F.cheekL, -1], [F.cheekR, 1]].forEach(([q, sd]) => {
      const x = q.x + sd * W * .03, y = q.y + W * .03, r = W * .14;
      const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,140,160,.55)'); g.addColorStop(.6, 'rgba(255,190,150,.25)'); g.addColorStop(1, 'rgba(255,200,160,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(90,50,30,.6)'; c.lineWidth = W * .008; c.lineCap = 'round';
      for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(x + sd * W * .02, y - W * .02 + i * W * .025); c.lineTo(x + sd * W * .12, y - W * .03 + i * W * .04); c.stroke(); }
    });
    const nx = F.nose.x, ny = F.nose.y;
    c.fillStyle = '#ff7f9e'; c.beginPath(); c.ellipse(nx, ny, W * .03, W * .022, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(nx - W * .01, ny - W * .007, W * .007, 0, TAU); c.fill();
    if (F.mouthOpen > .05) {
      const x = (F.mouthL.x + F.mouthR.x) / 2, y = F.lipUp.y - W * .004, tw2 = W * .028, th = Math.min(W * .06, (F.lipLow.y - F.lipUp.y) * .7);
      c.save(); c.fillStyle = '#fff'; c.strokeStyle = '#d9d2dc'; c.lineWidth = W * .005;
      roundRectPath(c, x - tw2, y, tw2 * .95, th, tw2 * .25); c.fill(); c.stroke();
      roundRectPath(c, x + tw2 * .05, y, tw2 * .95, th, tw2 * .25); c.fill(); c.stroke(); c.restore();
    }
  }
  /* ---------- LUCU: stiker wajah & efek ---------- */
  function stickerHeart(c, x, y, s, rot) {
    c.save(); c.translate(x, y); c.rotate(rot);
    heartPath(c, 0, 0, s); c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.lineWidth = s * .16; c.stroke();
    heart(c, 0, 0, s, 1, '#ffd0e0', '#ff4f8b');
    c.restore();
  }
  function drawCheekHearts(c, F, t) {
    const W = F.W;
    [[F.cheekL, -1], [F.cheekR, 1]].forEach(([p, sd]) => {
      const x = p.x + sd * W * .03, y = p.y + W * .04, pul = 1 + Math.sin(t * 4 + sd) * .06;
      const g = c.createRadialGradient(x, y, 0, x, y, W * .15); g.addColorStop(0, 'rgba(255,110,150,.35)'); g.addColorStop(1, 'rgba(255,110,150,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, W * .15, 0, TAU); c.fill();
      stickerHeart(c, x, y, W * .15 * pul, sd * .25);
      stickerHeart(c, x + sd * W * .1, y - W * .08, W * .06, -sd * .3);
      sparkle(c, x - sd * W * .06, y - W * .09, W * .03, .5 + .5 * Math.sin(t * 3.5 + sd * 2));
    });
  }
  function drawCatNose(c, F, t) {
    const W = F.W, nx = F.nose.x, ny = F.nose.y + W * .005, ns = W * .09, tw = Math.sin(t * 3) * .04;
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    // kumis (3 per sisi)
    c.strokeStyle = '#fff'; c.lineWidth = W * .024;
    const wh = () => [-1, 1].forEach(sd => { for (let i = -1; i <= 1; i++) { const x0 = nx + sd * W * .12, y0 = ny + W * .05 + i * W * .032; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + sd * W * .15, y0 + (i + tw * sd) * W * .025 - W * .012, x0 + sd * W * .3, y0 + (i + tw * sd * 3) * W * .055); c.stroke(); } });
    wh(); c.strokeStyle = '#3a2f45'; c.lineWidth = W * .011; wh();
    // hidung
    const nose = () => { c.beginPath(); c.moveTo(nx - ns / 2, ny - ns * .3); c.quadraticCurveTo(nx, ny - ns * .55, nx + ns / 2, ny - ns * .3); c.quadraticCurveTo(nx + ns * .15, ny + ns * .45, nx, ny + ns * .45); c.quadraticCurveTo(nx - ns * .15, ny + ns * .45, nx - ns / 2, ny - ns * .3); };
    nose(); c.strokeStyle = '#fff'; c.lineWidth = W * .02; c.stroke();
    const g = c.createRadialGradient(nx - ns * .15, ny - ns * .2, ns * .05, nx, ny, ns * .6); g.addColorStop(0, '#ffc2d8'); g.addColorStop(1, '#ff5f98');
    nose(); c.fillStyle = g; c.fill();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(nx - ns * .15, ny - ns * .2, ns * .12, ns * .07, 0, 0, TAU); c.fill();
    // mulut ω
    const my = ny + ns * .45;
    c.strokeStyle = '#3a2f45'; c.lineWidth = W * .011;
    c.beginPath(); c.moveTo(nx, my); c.lineTo(nx, my + W * .02); c.stroke();
    c.beginPath(); c.arc(nx - W * .025, my + W * .02, W * .025, 0, Math.PI); c.stroke();
    c.beginPath(); c.arc(nx + W * .025, my + W * .02, W * .025, 0, Math.PI); c.stroke();
    // titik kumis
    c.fillStyle = 'rgba(58,47,69,.6)';
    [-1, 1].forEach(sd => [[.08, .03], [.11, .055], [.075, .075]].forEach(([dx, dy]) => { c.beginPath(); c.arc(nx + sd * W * dx, ny + W * dy, W * .007, 0, TAU); c.fill(); }));
    c.restore();
  }
  function drawEyeSparkle(c, F, t) {
    const W = F.W, E = F.E;
    [[F.eyeL, -1], [F.eyeR, 1]].forEach(([e, sd]) => {
      // kilau di sekitar mata
      [[.58, -.42, .17], [.74, .02, .1], [.3, -.66, .09], [.62, .4, .08]].forEach(([dx, dy, r], k) => {
        const a = Math.max(0, Math.sin(t * 3.2 + k * 2.1 + sd));
        sparkle(c, e.x + sd * E * dx, e.y + E * dy, E * r * (.6 + .5 * a), .35 + .65 * a, k === 1 ? '#fff6b0' : k === 3 ? '#ffd6f0' : '#fff');
      });
      // stiker bintang di sudut bawah mata
      const sx = e.x + sd * E * .42, sy = e.y + E * .34;
      c.save(); starPath(c, sx, sy, E * .13, sd * .3, 5, .5); c.strokeStyle = '#fff'; c.lineWidth = E * .035; c.lineJoin = 'round'; c.stroke(); c.restore();
      star(c, sx, sy, E * .13, sd * .3, 1);
      // air mata kilau bintang turun ke pipi
      for (let k = 0; k < 3; k++) {
        const life = (t * .45 + k / 3 + (sd > 0 ? .5 : 0)) % 1, x = e.x + sd * E * (.12 + .05 * Math.sin(k * 2 + t)), y = e.y + E * (.3 + life * .75);
        const a = Math.sin(life * Math.PI);
        sparkle(c, x, y, E * (.07 + .05 * (1 - life)), a, k % 2 ? '#bfe9ff' : '#ffd6f0');
      }
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(e.x + sd * E * .24, e.y + E * .3, E * .025, 0, TAU); c.fill();
    });
  }
  function drawLoveBubbles(c, F, t) {
    const W = F.W, mx = (F.mouthL.x + F.mouthR.x) / 2, my = (F.lipUp.y + F.lipLow.y) / 2;
    const open = clamp((F.mouthOpen - .025) / .06, 0, 1), N = 9;
    if (open < .05) { // mulut tertutup: satu hati kecil berdenyut di sudut bibir
      const p = 1 + Math.sin(t * 5) * .12;
      stickerHeart(c, F.mouthR.x + W * .06, F.mouthR.y - W * .05, W * .06 * p, .3);
      return;
    }
    for (let k = 0; k < N; k++) {
      const life = (t * .55 + k / N) % 1, side = (k % 2 ? 1 : -1) * (.55 + .45 * Math.abs(Math.sin(k * 2.39)));
      const x = mx + side * W * (.08 + .7 * life) + Math.sin(t * 3 + k) * W * .03 * life, y = my - W * .03 - life * W * (.35 + .25 * Math.cos(k * 1.7)) + life * life * W * .05;
      const s = W * (.05 + .13 * Math.min(1, life * 2.2)), a = open * Math.min(1, (1 - life) * 3) * Math.min(1, life * 8);
      c.save(); c.globalAlpha *= a;
      heartPath(c, x, y, s);
      const g = c.createRadialGradient(x - s * .2, y - s * .2, s * .02, x, y, s * .6);
      g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.5, 'rgba(255,140,190,.45)'); g.addColorStop(1, 'rgba(255,60,130,.7)');
      c.fillStyle = g; c.fill(); c.lineWidth = s * .06; c.strokeStyle = 'rgba(255,255,255,.9)'; c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x - s * .2, y - s * .17, s * .09, s * .05, -.6, 0, TAU); c.fill();
      c.restore();
    }
  }
  function drawRainCloud(c, F, t) {
    const S = skull(F), W = S.W, cx = S.cx + Math.sin(t * .9) * W * .05, cy = S.hairTop - W * .3 + Math.sin(t * 1.8) * W * .025;
    const bot = S.hairTop + W * .06;
    // tetes hujan
    for (let k = 0; k < 7; k++) {
      const life = (t * 1.1 + k / 7 + (k % 2) * .13) % 1, x = cx + (k / 6 - .5) * W * .62, y = lerp(cy + W * .14, bot, life), s = W * .035;
      c.save(); c.globalAlpha *= Math.min(1, (1 - life) * 4);
      c.fillStyle = '#7cc7ff'; c.beginPath(); c.moveTo(x, y - s * 1.6); c.quadraticCurveTo(x + s, y - s * .2, x, y + s * .6); c.quadraticCurveTo(x - s, y - s * .2, x, y - s * 1.6); c.fill();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(x - s * .25, y - s * .2, s * .2, 0, TAU); c.fill();
      c.restore();
      if (life > .9) { c.save(); c.strokeStyle = `rgba(124,199,255,${(1 - life) * 6})`; c.lineWidth = W * .008; c.beginPath(); c.ellipse(x, bot, W * .04 * (life - .85) * 8, W * .012, 0, 0, TAU); c.stroke(); c.restore(); }
    }
    // awan
    const blobs = [[-.3, .04, .16], [-.12, -.07, .2], [.1, -.09, .22], [.3, .02, .16], [0, .06, .2]];
    const cloud = () => { c.beginPath(); blobs.forEach(([dx, dy, r]) => { c.moveTo(cx + dx * W + r * W, cy + dy * W); c.arc(cx + dx * W, cy + dy * W, r * W, 0, TAU); }); };
    c.save();
    cloud(); c.strokeStyle = '#fff'; c.lineWidth = W * .05; c.stroke();
    cloud(); c.strokeStyle = '#a9b8d6'; c.lineWidth = W * .02; c.stroke();
    const g = c.createLinearGradient(0, cy - W * .3, 0, cy + W * .25); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#dbe4f5');
    cloud(); c.fillStyle = g; c.fill();
    // wajah awan
    c.strokeStyle = '#4a4a6a'; c.lineWidth = W * .016; c.lineCap = 'round';
    [-1, 1].forEach(sd => { c.beginPath(); c.arc(cx + sd * W * .1, cy + W * .01, W * .03, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); });
    c.beginPath(); c.arc(cx, cy + W * .06, W * .025, Math.PI * .1, Math.PI * .9); c.stroke();
    c.fillStyle = 'rgba(255,130,160,.6)'; [-1, 1].forEach(sd => { c.beginPath(); c.ellipse(cx + sd * W * .17, cy + W * .06, W * .04, W * .022, 0, 0, TAU); c.fill(); });
    c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(cx - W * .18, cy - W * .1, W * .05, W * .025, -.4, 0, TAU); c.fill();
    c.restore();
    sparkle(c, cx + W * .36, cy - W * .14, W * .04, Math.max(0, Math.sin(t * 3)));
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
    { id: 'afro', name: 'Wig Pelangi', cat: 'rambut', slot: 'hair', z: 1, draw: drawAfro },
    // rambut lucu
    { id: 'hair-twintail', name: 'Kuncir Dua', cat: 'rambut', slot: 'hair', z: 1, draw: hairTwin },
    { id: 'hair-buns', name: 'Cepol Space Buns', cat: 'rambut', slot: 'hair', z: 1, draw: hairBuns },
    { id: 'hair-hime', name: 'Panjang Lurus', cat: 'rambut', slot: 'hair', z: 1, draw: hairHime },
    { id: 'hair-wavy', name: 'Ikal Panjang', cat: 'rambut', slot: 'hair', z: 1, draw: hairWavy },
    { id: 'hair-korean', name: 'Poni Korea', cat: 'rambut', slot: 'hair', z: 1, draw: hairKorean },
    { id: 'hair-ombre', name: 'Ombre Pink', cat: 'rambut', slot: 'hair', z: 1, draw: hairOmbre },
    { id: 'hair-anime', name: 'Biru Anime', cat: 'rambut', slot: 'hair', z: 1, draw: hairAnime },
    { id: 'hair-braids', name: 'Kepang Dua', cat: 'rambut', slot: 'hair', z: 1, draw: hairBraids },
    { id: 'hair-pixie', name: 'Pendek Pixie', cat: 'rambut', slot: 'hair', z: 1, draw: hairPixie },
    // aksesori kepala lucu
    { id: 'bowband', name: 'Bando Pita', cat: 'kepala', slot: 'head', z: 5, draw: drawBowBand },
    { id: 'tiara', name: 'Tiara Kristal', cat: 'kepala', slot: 'head', z: 5, draw: drawTiara },
    { id: 'sunflower', name: 'Bando Bunga Matahari', cat: 'kepala', slot: 'head', z: 5, draw: drawSunflowerBand },
    { id: 'bearhat', name: 'Topi Beruang', cat: 'kepala', slot: 'head', z: 5, draw: drawBearHat },
    { id: 'strawberry', name: 'Jepit Stroberi', cat: 'kepala', slot: 'clip', z: 5, draw: drawStrawberry },
    // hewan
    { id: 'fox', name: 'Rubah', cat: 'hewan', slot: 'head', z: 5, draw: drawFox },
    { id: 'deer', name: 'Rusa Bunga', cat: 'hewan', slot: 'head', z: 5, draw: drawDeer },
    { id: 'panda', name: 'Panda', cat: 'hewan', slot: 'head', z: 5, draw: drawPanda },
    { id: 'hamster', name: 'Hamster', cat: 'hewan', slot: 'head', z: 5, draw: drawHamster },
    // stiker & efek lucu
    { id: 'cheekhearts', name: 'Pipi Stiker Love', cat: 'lucu', slot: 'cheek', z: 2, draw: drawCheekHearts, thumbZoom: .5 },
    { id: 'catnose', name: 'Hidung Kucing', cat: 'lucu', slot: 'nose', z: 3, draw: drawCatNose, thumbZoom: .5 },
    { id: 'eyesparkle', name: 'Mata Berkilau', cat: 'lucu', slot: 'eyefx', z: 4, draw: drawEyeSparkle, thumbZoom: .5 },
    { id: 'lovebubbles', name: 'Gelembung Love', cat: 'lucu', slot: 'mouthfx', z: 6, draw: drawLoveBubbles, thumbZoom: .5 },
    { id: 'raincloud', name: 'Awan Hujan', cat: 'lucu', slot: 'float', z: 6, draw: drawRainCloud }
  ];
  const CATS = [['all', '✨ Semua'], ['cantik', '💄 Cantik'], ['kepala', '👑 Kepala'], ['wajah', '😎 Wajah'], ['hewan', '🐱 Hewan'], ['lucu', '🧸 Lucu'], ['rambut', '💇 Rambut']];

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
    const it = ITEMS.find(i => i.id === id), hair = it && it.cat === 'rambut', zoom = it && it.thumbZoom;
    const x = c.getContext('2d'), F = demoFace(size * (zoom || (hair ? .32 : .36)));
    const bg = x.createLinearGradient(0, 0, size, size); bg.addColorStop(0, '#2a2233'); bg.addColorStop(1, '#3b2f47');
    x.fillStyle = bg; x.fillRect(0, 0, size, size);
    x.translate(size / 2, size * (zoom ? .4 : hair ? .5 : .6));
    drawDemoHead(x, F);
    if (it) it.draw(x, F, .9);
    return (thumbCache[key] = c);
  }

  window.PB = window.PB || {};
  PB.FACE_ITEMS = ITEMS;
  PB.FACE_CATS = CATS;
  PB.faceArt = { thumb, demoFace, drawDemoHead, heart, sparkle, star, starPath, heartPath, roundRectPath, skull, onHead, headbandArc, temples, bow, leaf, flower, drawSprite, headEllipse, lerp };
})();
