/* Aksesori wajah v15: kacamata lebih realistis (bayangan, bevel, lensa bening + pantulan) & bando beragam.
 * Digambar di bingkai wajah lokal yang sama dengan face-items.js (lihat keterangan di sana). Desain orisinal. */
(function () {
  const PB = window.PB;
  if (!PB || !PB.FACE_ITEMS || !PB.faceArt || !PB.faceArt.skull) return;
  const A = PB.faceArt, TAU = Math.PI * 2;
  const { skull, temples, sparkle, bow, drawSprite, lerp } = A;

  /* ---------- warna ---------- */
  const hex = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  const mix = (a, b, k) => { const x = hex(a), y = hex(b); return 'rgb(' + x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',') + ')'; };

  /* ---------- bentuk lensa (sisi luar = arah sd) ---------- */
  function norm(c, cx, cy, w, h, sd, pts) { // pts: [['M',u,v],['L',u,v],['C',u1,v1,u2,v2,u,v]]
    const X = u => cx + u * sd * w / 2, Y = v => cy + v * h / 2;
    pts.forEach(p => {
      if (p[0] === 'M') c.moveTo(X(p[1]), Y(p[2]));
      else if (p[0] === 'L') c.lineTo(X(p[1]), Y(p[2]));
      else c.bezierCurveTo(X(p[1]), Y(p[2]), X(p[3]), Y(p[4]), X(p[5]), Y(p[6]));
    });
    c.closePath();
  }
  function rrect(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  const SHAPES = {
    round: (c, cx, cy, w, h) => { c.moveTo(cx + w / 2, cy); c.ellipse(cx, cy, w / 2, w / 2 * (h / w > .9 ? h / w : 1), 0, 0, TAU); },
    oval: (c, cx, cy, w, h) => { c.moveTo(cx + w / 2, cy); c.ellipse(cx, cy, w / 2, h / 2, 0, 0, TAU); },
    rect: (c, cx, cy, w, h) => rrect(c, cx - w / 2, cy - h / 2, w, h, h * .16),
    square: (c, cx, cy, w, h) => rrect(c, cx - w / 2, cy - h / 2, w, h, h * .28),
    hex: (c, cx, cy, w, h, sd) => norm(c, cx, cy, w, h, sd, [['M', -.55, -1], ['L', .55, -1], ['L', 1, 0], ['L', .55, 1], ['L', -.55, 1], ['L', -1, 0]]),
    cateye: (c, cx, cy, w, h, sd) => norm(c, cx, cy, w, h, sd, [['M', -.95, -.5], ['C', -.6, -.95, .3, -.95, .7, -.98], ['C', .92, -1.0, 1.08, -1.12, 1.12, -1.05],
      ['C', 1.1, -.7, 1.06, -.2, .95, .2], ['C', .8, .8, .3, .98, -.2, .96], ['C', -.75, .94, -1.02, .5, -1.0, .0], ['C', -1.0, -.25, -.98, -.42, -.95, -.5]]),
    aviator: (c, cx, cy, w, h, sd) => norm(c, cx, cy, w, h, sd, [['M', -.92, -.9], ['L', .85, -.92], ['C', 1.05, -.9, 1.08, -.35, 1.0, .05], ['C', .85, .75, .2, 1.05, -.3, 1.0],
      ['C', -.8, .95, -1.02, .45, -1.0, -.2], ['C', -.99, -.6, -.97, -.85, -.92, -.9]]),
    star: (c, cx, cy, w) => { const r = w * .62; for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * .5 : r, a = i * Math.PI / 5 - Math.PI / 2; c[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } c.closePath(); },
    heart: (c, x, y, w) => { const s = w * 1.05; c.moveTo(x, y + s * .38); c.bezierCurveTo(x - s * .62, y - s * .05, x - s * .42, y - s * .62, x, y - s * .24);
      c.bezierCurveTo(x + s * .42, y - s * .62, x + s * .62, y - s * .05, x, y + s * .38); c.closePath(); }
  };

  /* corak kulit penyu (tortoise) — kanvas kecil di-cache */
  let tortPat = null;
  function tortoise(c) {
    if (!tortPat) {
      const p = document.createElement('canvas'); p.width = p.height = 72; const x = p.getContext('2d');
      x.fillStyle = '#5a3013'; x.fillRect(0, 0, 72, 72);
      let s = 7; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
      for (let i = 0; i < 26; i++) { x.fillStyle = ['#8a4d1c', '#c27a32', '#2a1408', '#a8622a'][i % 4]; x.globalAlpha = .55 + r() * .4; x.beginPath(); x.ellipse(r() * 72, r() * 72, 4 + r() * 10, 3 + r() * 6, r() * 3, 0, TAU); x.fill(); }
      tortPat = p;
    }
    return c.createPattern(tortPat, 'repeat');
  }

  /* ---------- kacamata generik ---------- */
  function glasses(o) {
    return function (c, F, t) {
      const E = F.E, y = (F.eyeL.y + F.eyeR.y) / 2 + E * (o.dy || .02), th = E * (o.th == null ? .07 : o.th);
      // sisakan jembatan hidung ±0,16 jarak mata di antara bingkai (seperti kacamata asli)
      const w = Math.min(E * (o.w || .84), E * .84 - th * 2), h = E * (o.h || .62) * (o.shape === 'star' || o.shape === 'round' ? w / (E * (o.w || .84)) : 1);
      const shape = SHAPES[o.shape] || SHAPES.round, L = [[F.eyeL.x, -1], [F.eyeR.x, 1]];
      const top = y - h / 2 - th, bot = y + h / 2 + th;
      const fg = () => {
        if (o.tortoise) return tortoise(c);
        const g = c.createLinearGradient(0, top, 0, bot), C = o.frame || ['#3a3a44', '#111118', '#000'];
        g.addColorStop(0, C[0]); g.addColorStop(.45, C[1]); g.addColorStop(1, C[2]); return g;
      };
      // 1) gagang ke telinga
      if (o.temple !== false) temples(c, F, F.eyeL.x - w / 2 - th * .5, F.eyeR.x + w / 2 + th * .5, y - h * .28, o.templeCol || (o.frame ? o.frame[1] : '#111'), Math.max(E * .045, th * .75));
      // 2) bayangan lembut di kulit (bingkai + lensa gelap)
      c.save(); c.globalAlpha = o.lensDark ? .22 : .2; c.fillStyle = '#000';
      c.beginPath(); L.forEach(([cx, sd]) => { shape(c, cx, y + E * .07, w + th * 2, h + th * 2, sd); if (!o.lensDark && th > 0) shape(c, cx, y + E * .07, w, h, sd); });
      if (o.lensDark || th > 0) c.fill('evenodd'); c.restore();
      // 3) lensa
      L.forEach(([cx, sd]) => {
        c.save(); c.beginPath(); shape(c, cx, y, w + th * .6, h + th * .6, sd);
        const lg = c.createLinearGradient(0, y - h / 2, 0, y + h / 2), T = o.lens || ['rgba(255,255,255,.05)', 'rgba(255,255,255,.08)'];
        T.forEach((col, i) => lg.addColorStop(i / Math.max(1, T.length - 1), col)); c.fillStyle = lg; c.fill();
        c.clip();
        // pantulan: pita diagonal lembut + titik kilau
        const rg = c.createLinearGradient(cx - w * .6, y - h * .7, cx + w * .2, y + h * .3);
        rg.addColorStop(0, 'rgba(255,255,255,0)'); rg.addColorStop(.42, `rgba(255,255,255,${o.refl || .22})`); rg.addColorStop(.58, 'rgba(255,255,255,0)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = rg; c.fillRect(cx - w, y - h, w * 2, h * 2);
        if (o.blueRefl) { const bg = c.createRadialGradient(cx + w * .2, y + h * .2, 1, cx + w * .2, y + h * .2, w * .6); bg.addColorStop(0, 'rgba(90,170,255,.35)'); bg.addColorStop(1, 'rgba(90,170,255,0)'); c.fillStyle = bg; c.fillRect(cx - w, y - h, w * 2, h * 2); }
        c.fillStyle = `rgba(255,255,255,${(o.refl || .22) * 1.8})`; c.beginPath(); c.ellipse(cx - sd * w * .22, y - h * .26, w * .07, h * .05, -.5, 0, TAU); c.fill();
        c.restore();
        if (o.edge) { c.save(); c.beginPath(); shape(c, cx, y, w + th * .6, h + th * .6, sd); c.lineWidth = E * .014; c.strokeStyle = 'rgba(255,255,255,.65)'; c.stroke(); c.lineWidth = E * .006; c.strokeStyle = 'rgba(120,150,190,.5)'; c.stroke(); c.restore(); }
      });
      // 4) bingkai (cincin: luar − dalam) dengan bayangan jatuh
      if (th > 0) {
        c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = E * .08; c.shadowOffsetY = E * .03;
        c.beginPath(); L.forEach(([cx, sd]) => { shape(c, cx, y, w + th * 2, h + th * 2, sd); shape(c, cx, y, w, h, sd); });
        c.fillStyle = fg(); c.fill('evenodd'); c.restore();
        if (o.tortoise || o.gloss !== false) { // kilau atas (bevel)
          c.save(); c.beginPath(); c.rect(-E * 5, top - E, E * 10, (y - top) + E * .02); c.clip();
          c.beginPath(); L.forEach(([cx, sd]) => shape(c, cx, y - th * .25, w + th * 1.1, h + th * 1.1, sd));
          c.lineWidth = th * .28; c.strokeStyle = `rgba(255,255,255,${o.gloss || .32})`; c.stroke(); c.restore();
        }
        if (o.tortoise) { const sh = c.createLinearGradient(0, top, 0, bot); sh.addColorStop(0, 'rgba(255,220,170,.15)'); sh.addColorStop(1, 'rgba(0,0,0,.35)'); c.save(); c.beginPath(); L.forEach(([cx, sd]) => { shape(c, cx, y, w + th * 2, h + th * 2, sd); shape(c, cx, y, w, h, sd); }); c.fillStyle = sh; c.fill('evenodd'); c.restore(); }
        if (o.browline) { // alis bingkai tebal di atas
          c.save(); c.beginPath(); c.rect(-E * 5, top - E, E * 10, (y - top) - h * .05); c.clip();
          c.beginPath(); L.forEach(([cx, sd]) => { shape(c, cx, y, w + th * 4, h + th * 4, sd); shape(c, cx, y, w, h, sd); });
          const g = c.createLinearGradient(0, top - th, 0, y); g.addColorStop(0, '#2a2a30'); g.addColorStop(1, '#050507'); c.fillStyle = g; c.fill('evenodd'); c.restore();
        }
      }
      // 5) jembatan hidung
      const ix = F.eyeL.x + w / 2 + th * .3, rx = F.eyeR.x - w / 2 - th * .3, mx = (F.eyeL.x + F.eyeR.x) / 2;
      c.save(); c.lineCap = 'round'; c.strokeStyle = o.bridgeCol || (o.tortoise ? '#5a3013' : (o.frame ? o.frame[1] : '#111')); c.lineWidth = Math.max(E * .04, th * .9);
      c.beginPath(); c.moveTo(ix, y - h * .18); c.quadraticCurveTo(mx, y - h * .42, rx, y - h * .18); c.stroke();
      if (o.doubleBridge) { c.lineWidth = E * .035; c.beginPath(); c.moveTo(ix - th, y - h * .46); c.lineTo(rx + th, y - h * .46); c.stroke(); }
      if (o.pads) { c.fillStyle = 'rgba(255,255,255,.35)'; c.strokeStyle = 'rgba(160,160,170,.6)'; c.lineWidth = E * .012; [-1, 1].forEach(d => { c.beginPath(); c.ellipse(mx + d * E * .14, y + h * .05, E * .035, E * .06, d * .3, 0, TAU); c.fill(); c.stroke(); }); }
      c.restore();
      if (o.sparkle) for (let k = 0; k < 3; k++) sparkle(c, F.eyeL.x + (k - .5) * E * .9, y - h * .7 + (k % 2) * E * .2, E * .07, Math.max(0, Math.sin(t * 3.4 + k * 2)));
    };
  }
  /* visor Y2K satu lensa lebar */
  function drawShield(c, F, t) {
    const E = F.E, y = (F.eyeL.y + F.eyeR.y) / 2, x0 = F.eyeL.x - E * .72, x1 = F.eyeR.x + E * .72, mx = (x0 + x1) / 2, top = y - E * .42, bot = y + E * .36;
    const path = () => { c.beginPath(); c.moveTo(x0, top + E * .08); c.quadraticCurveTo(mx, top - E * .14, x1, top + E * .08); c.quadraticCurveTo(x1 + E * .06, y, x1 - E * .1, bot);
      c.quadraticCurveTo(mx + E * .45, bot + E * .1, mx + E * .12, y + E * .2); c.quadraticCurveTo(mx, y + E * .12, mx - E * .12, y + E * .2); c.quadraticCurveTo(mx - E * .45, bot + E * .1, x0 + E * .1, bot);
      c.quadraticCurveTo(x0 - E * .06, y, x0, top + E * .08); c.closePath(); };
    temples(c, F, x0 + E * .02, x1 - E * .02, top + E * .14, '#c9d2e6', E * .05);
    c.save(); c.globalAlpha = .2; c.translate(0, E * .07); path(); c.fillStyle = '#000'; c.fill(); c.restore();
    path(); const g = c.createLinearGradient(x0, top, x1, bot);
    const sh = Math.sin(t * .8) * .08;
    g.addColorStop(0, 'rgba(120,220,255,.85)'); g.addColorStop(.35 + sh, 'rgba(190,140,255,.82)'); g.addColorStop(.7 + sh, 'rgba(255,140,210,.82)'); g.addColorStop(1, 'rgba(255,230,150,.85)');
    c.fillStyle = g; c.fill();
    c.save(); c.clip(); const rg = c.createLinearGradient(x0, top, mx, bot); rg.addColorStop(0, 'rgba(255,255,255,0)'); rg.addColorStop(.45, 'rgba(255,255,255,.55)'); rg.addColorStop(.6, 'rgba(255,255,255,0)'); c.fillStyle = rg; c.fillRect(x0, top - E, x1 - x0, E * 2); c.restore();
    c.lineWidth = E * .04; c.strokeStyle = 'rgba(235,240,255,.9)'; c.stroke();
  }

  /* ---------- bando ---------- */
  function bandArc(c, S, k, ky, a0, a1, off) { c.beginPath(); c.ellipse(S.cx, S.cy - (off || 0), S.Rx * k, S.Ry * ky, 0, Math.PI * a0, Math.PI * a1); }
  function band(c, S, dark, light, thick, o) { // bando berbantalan: tumpukan garis → efek tabung 3D
    o = o || {}; const k = o.k || .97, ky = o.ky || .9, a0 = o.a0 || 1.04, a1 = o.a1 || 1.96, n = 7;
    c.save(); c.lineCap = 'round';
    c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = thick * .7; c.shadowOffsetY = thick * .3;
    c.strokeStyle = o.pattern || dark; c.lineWidth = thick; bandArc(c, S, k, ky, a0, a1); c.stroke();
    c.shadowColor = 'transparent';
    if (!o.pattern) for (let i = 1; i <= n; i++) { c.strokeStyle = mix(dark, light, i / n); c.lineWidth = thick * (1 - i / n * .78); bandArc(c, S, k, ky, a0 + .01, a1 - .01, i * thick * .035); c.stroke(); }
    else { c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = thick * .3; bandArc(c, S, k, ky, a0, a1, -thick * .32); c.stroke(); }
    c.strokeStyle = `rgba(255,255,255,${o.sheen || .4})`; c.lineWidth = thick * .12; bandArc(c, S, k, ky, 1.2, 1.46, thick * .3); c.stroke();
    c.restore();
  }
  const ptOn = (S, a, k, ky) => ({ x: S.cx + Math.cos(Math.PI * a) * S.Rx * (k || .97), y: S.cy + Math.sin(Math.PI * a) * S.Ry * (ky || .9) });
  function pearl(c, x, y, r) {
    const g = c.createRadialGradient(x - r * .35, y - r * .4, r * .08, x, y, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(.45, '#f4ede4'); g.addColorStop(.85, '#cdbfb0'); g.addColorStop(1, '#a8998a');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  function gem(c, x, y, r, col, t, i) {
    c.save(); c.translate(x, y); c.rotate(Math.PI / 4);
    const g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.4, col); g.addColorStop(.6, '#ffffff'); g.addColorStop(1, col);
    c.fillStyle = '#d9dde6'; c.fillRect(-r * 1.15, -r * 1.15, r * 2.3, r * 2.3);
    c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2);
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = r * .12; c.beginPath(); c.moveTo(-r, -r); c.lineTo(r, r); c.moveTo(r, -r); c.lineTo(-r, r); c.stroke();
    c.restore();
    sparkle(c, x + r * .5, y - r * .6, r * 1.1, Math.max(0, Math.sin(t * 3 + i * 1.7)));
  }
  function ear(c, x, y, s, rot, outer, inner, kind, t) {
    c.save(); c.translate(x, y); c.rotate(rot); c.lineJoin = 'round';
    c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = s * .25; c.shadowOffsetY = s * .1;
    if (kind === 'cat') {
      const g = c.createLinearGradient(0, -s, 0, s * .2); g.addColorStop(0, mix(outer, '#ffffff', .18)); g.addColorStop(1, outer);
      c.fillStyle = g; c.beginPath(); c.moveTo(-s * .62, s * .2); c.quadraticCurveTo(-s * .45, -s * .6, s * .04, -s * 1.05); c.quadraticCurveTo(s * .4, -s * .55, s * .62, s * .2); c.closePath(); c.fill();
      c.shadowColor = 'transparent'; c.fillStyle = inner; c.beginPath(); c.moveTo(-s * .36, s * .1); c.quadraticCurveTo(-s * .26, -s * .45, s * .03, -s * .76); c.quadraticCurveTo(s * .24, -s * .42, s * .36, s * .1); c.closePath(); c.fill();
    } else if (kind === 'bunny') {
      const sway = Math.sin(t * 1.6 + rot * 3) * .06; c.rotate(sway);
      const g = c.createLinearGradient(-s * .3, 0, s * .3, 0); g.addColorStop(0, '#e9e6ef'); g.addColorStop(.5, outer); g.addColorStop(1, '#dcd8e4');
      c.fillStyle = g; c.beginPath(); c.ellipse(0, -s * 1.05, s * .3, s * 1.1, 0, 0, TAU); c.fill();
      c.shadowColor = 'transparent'; c.fillStyle = inner; c.beginPath(); c.ellipse(0, -s * 1.0, s * .15, s * .85, 0, 0, TAU); c.fill();
    } else if (kind === 'horn') {
      const g = c.createLinearGradient(-s * .4, 0, s * .4, 0); g.addColorStop(0, '#7a0010'); g.addColorStop(.45, outer); g.addColorStop(1, '#5a000a');
      c.fillStyle = g; c.beginPath(); c.moveTo(-s * .38, s * .15); c.quadraticCurveTo(-s * .4, -s * .55, s * .22, -s * 1.0); c.quadraticCurveTo(-s * .02, -s * .45, s * .38, s * .15); c.closePath(); c.fill();
      c.shadowColor = 'transparent'; c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = s * .07; c.lineCap = 'round'; c.beginPath(); c.moveTo(-s * .22, 0); c.quadraticCurveTo(-s * .22, -s * .45, s * .08, -s * .78); c.stroke();
    }
    c.restore();
  }
  function furEar(c, x, y, s, col, inner) { // telinga beruang berbulu (di-cache)
    drawSprite(c, 'fur' + col, x, y, s, 0, 1.3, (x2, b) => {
      const g = x2.createRadialGradient(-b * .25, -b * .3, b * .1, 0, 0, b); g.addColorStop(0, mix(col, '#ffffff', .2)); g.addColorStop(1, col);
      x2.fillStyle = g; x2.beginPath(); x2.arc(0, 0, b * .9, 0, TAU); x2.fill();
      x2.strokeStyle = col; x2.lineWidth = b * .05; for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, r0 = b * .78, r1 = b * (.95 + (i % 3) * .04); x2.beginPath(); x2.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); x2.lineTo(Math.cos(a + .05) * r1, Math.sin(a + .05) * r1); x2.stroke(); }
      x2.fillStyle = inner; x2.beginPath(); x2.arc(b * .05, b * .08, b * .48, 0, TAU); x2.fill();
    });
  }
  function antenna(c, base, tip, w, t, ph, deco) {
    const bx = tip.x + Math.sin(t * 2.4 + ph) * w * .04, by = tip.y + Math.cos(t * 3.1 + ph) * w * .02;
    c.save(); c.strokeStyle = '#2b2b33'; c.lineWidth = w * .018; c.lineCap = 'round'; c.beginPath(); c.moveTo(base.x, base.y);
    const n = 10; for (let i = 1; i <= n; i++) { const k = i / n, x = lerp(base.x, bx, k) + Math.sin(i * 2.2) * w * .018 * (1 - k), y = lerp(base.y, by, k); c.lineTo(x, y); } c.stroke(); c.restore();
    deco(bx, by);
  }
  function sakuraFlower(c, x, y, r, rot) {
    c.save(); c.translate(x, y); c.rotate(rot);
    for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); const g = c.createLinearGradient(0, 0, 0, -r); g.addColorStop(0, '#ff9fc0'); g.addColorStop(1, '#ffe3ee'); c.fillStyle = g;
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(r * .55, -r * .3, r * .45, -r * .95, r * .1, -r); c.lineTo(0, -r * .82); c.lineTo(-r * .1, -r); c.bezierCurveTo(-r * .45, -r * .95, -r * .55, -r * .3, 0, 0); c.fill(); }
    c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(0, 0, r * .16, 0, TAU); c.fill(); c.restore();
  }
  function goldLeaf(c, x, y, r, rot) {
    c.save(); c.translate(x, y); c.rotate(rot); const g = c.createLinearGradient(0, -r * .3, r, r * .3); g.addColorStop(0, '#a87822'); g.addColorStop(.5, '#fbe9a0'); g.addColorStop(1, '#b8862b');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * .5, -r * .42, r, 0); c.quadraticCurveTo(r * .5, r * .42, 0, 0); c.fill();
    c.strokeStyle = 'rgba(120,80,20,.5)'; c.lineWidth = r * .05; c.beginPath(); c.moveTo(r * .08, 0); c.lineTo(r * .9, 0); c.stroke(); c.restore();
  }
  let ginghamPat = null;
  function gingham(c) {
    if (!ginghamPat) { const p = document.createElement('canvas'); p.width = p.height = 16; const x = p.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 16, 16); x.fillStyle = 'rgba(214,40,57,.55)'; x.fillRect(0, 0, 8, 16); x.fillRect(0, 0, 16, 8); x.fillStyle = 'rgba(214,40,57,.85)'; x.fillRect(0, 0, 8, 8); ginghamPat = p; }
    return c.createPattern(ginghamPat, 'repeat');
  }

  const BANDO = {
    velvet(c, F) { const S = skull(F); band(c, S, '#3a0d1a', '#a3304f', S.W * .12, { sheen: .25 }); },
    knot(c, F) {
      const S = skull(F), W = S.W; band(c, S, '#c8b293', '#fff6e8', W * .11, { sheen: .55 });
      const p = ptOn(S, 1.5); c.save(); c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = W * .05; c.shadowOffsetY = W * .02;
      [[-1, -.35], [1, .35]].forEach(([d, r]) => { const g = c.createLinearGradient(p.x, p.y - W * .1, p.x + d * W * .16, p.y + W * .05); g.addColorStop(0, '#fff6e8'); g.addColorStop(1, '#c8b293');
        c.fillStyle = g; c.beginPath(); c.ellipse(p.x + d * W * .08, p.y - W * .03, W * .11, W * .075, r, 0, TAU); c.fill(); });
      const g2 = c.createLinearGradient(0, p.y - W * .08, 0, p.y + W * .06); g2.addColorStop(0, '#fffaf0'); g2.addColorStop(1, '#bfa682');
      c.fillStyle = g2; c.beginPath(); c.ellipse(p.x, p.y - W * .02, W * .065, W * .085, 0, 0, TAU); c.fill(); c.restore();
    },
    pearls(c, F) {
      const S = skull(F), W = S.W; band(c, S, '#bfa98d', '#efe3d2', W * .035, { sheen: .5 });
      for (let a = 1.1, i = 0; a <= 1.9; a += .045, i++) { const p = ptOn(S, a, .97, .9); c.save(); c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = W * .02; c.shadowOffsetY = W * .01; pearl(c, p.x, p.y - W * .015, W * (i % 3 === 1 ? .042 : .03)); c.restore(); }
    },
    crystal(c, F, t) {
      const S = skull(F), W = S.W; band(c, S, '#8f96a8', '#f3f5fa', W * .05, { sheen: .6 });
      const cols = ['#bfe3ff', '#ffd1ec', '#e8d8ff', '#c8fff0'];
      for (let a = 1.16, i = 0; a <= 1.85; a += .075, i++) { const p = ptOn(S, a); gem(c, p.x, p.y - W * .01, W * (i % 2 ? .028 : .038), cols[i % 4], t, i); }
    },
    cat(c, F, t) {
      const S = skull(F), W = S.W; band(c, S, '#121216', '#3a3a44', W * .045, { sheen: .3 });
      [[1.3, -.35], [1.7, .35]].forEach(([a, r]) => { const p = ptOn(S, a, .97, .9); ear(c, p.x, p.y, W * .24, r, '#18181d', '#f6a9c0', 'cat', t); });
    },
    bunny(c, F, t) {
      const S = skull(F), W = S.W; band(c, S, '#d9d4e2', '#ffffff', W * .05, { sheen: .5 });
      [[1.38, -.22], [1.62, .22]].forEach(([a, r]) => { const p = ptOn(S, a, .97, .9); ear(c, p.x, p.y, W * .26, r, '#ffffff', '#ffc4d6', 'bunny', t); });
    },
    devil(c, F, t) {
      const S = skull(F), W = S.W; band(c, S, '#3a0006', '#9a0a1c', W * .04, { sheen: .35 });
      [[1.3, -.5], [1.7, .5]].forEach(([a, r]) => { const p = ptOn(S, a, .97, .9); ear(c, p.x, p.y, W * .22, r, '#e0182d', null, 'horn', t); });
    },
    bear(c, F) {
      const S = skull(F), W = S.W; band(c, S, '#5a3518', '#a26b3e', W * .05, { sheen: .25 });
      [1.3, 1.7].forEach(a => { const p = ptOn(S, a, 1.0, .95); furEar(c, p.x, p.y - W * .04, W * .15, '#8a5a32', '#e9c2a0'); });
    },
    starAnt(c, F, t) {
      const S = skull(F), W = S.W; band(c, S, '#111', '#555', W * .035, { sheen: .3 });
      [[1.36, -1], [1.64, 1]].forEach(([a, d], i) => { const b = ptOn(S, a), tip = { x: b.x + d * W * .12, y: b.y - W * .42 };
        antenna(c, b, tip, W, t, i * 1.7, (x, y) => { A.star(c, x, y, W * .1, Math.sin(t * 2 + i) * .3, 1); }); });
    },
    heartAnt(c, F, t) {
      const S = skull(F), W = S.W; band(c, S, '#d63a78', '#ff8fbf', W * .035, { sheen: .4 });
      [[1.36, -1], [1.64, 1]].forEach(([a, d], i) => { const b = ptOn(S, a), tip = { x: b.x + d * W * .12, y: b.y - W * .42 };
        antenna(c, b, tip, W, t, i * 1.3, (x, y) => { A.heart(c, x, y, W * .17, 1); }); });
    },
    gingham(c, F, t) {
      const S = skull(F), W = S.W; band(c, S, '#d62839', '#fff', W * .1, { pattern: gingham(c), sheen: .3 });
      const p = ptOn(S, 1.32, .97, .9); bow(c, p.x, p.y, W * .26, -.35 + Math.sin(t * 2) * .04, '#e23b4c', '#a3172a', true);
    },
    hachimaki(c, F, t) { // ikat kepala kain "semangat" (gaya anime, logo ELS)
      const S = skull(F), W = S.W, y0 = F.browY - W * .24, h = W * .12, x0 = S.cx - S.Rx * .99, x1 = S.cx + S.Rx * .99;
      const path = () => { c.beginPath(); c.moveTo(x0, y0 + h * .55); c.quadraticCurveTo(S.cx, y0 - h * .55, x1, y0 + h * .55); c.lineTo(x1, y0 + h * 1.5); c.quadraticCurveTo(S.cx, y0 + h * .45, x0, y0 + h * 1.5); c.closePath(); };
      // ekor ikatan berkibar
      c.save(); c.fillStyle = '#f2efe8'; c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = W * .006;
      [0, 1].forEach(j => { const w0 = Math.sin(t * 5 + j) * W * .05; c.beginPath(); c.moveTo(x1 - W * .02, y0 + h * .7); c.quadraticCurveTo(x1 + W * .2, y0 + h * (1 + j) + w0, x1 + W * .38, y0 + h * (1.6 + j * .9) - w0);
        c.lineTo(x1 + W * .34, y0 + h * (2.3 + j * .9) - w0); c.quadraticCurveTo(x1 + W * .16, y0 + h * (1.8 + j) + w0, x1 - W * .02, y0 + h * 1.4); c.closePath(); c.fill(); c.stroke(); });
      c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = W * .04; c.shadowOffsetY = W * .015;
      path(); const g = c.createLinearGradient(0, y0 - h * .5, 0, y0 + h * 1.5); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#ddd8cc'); c.fillStyle = g; c.fill(); c.restore();
      c.save(); path(); c.clip(); c.strokeStyle = 'rgba(0,0,0,.07)'; c.lineWidth = W * .008; for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(S.cx + i * W * .09, y0 - h); c.lineTo(S.cx + i * W * .09 + W * .03, y0 + h * 2); c.stroke(); } c.restore();
      const cy = y0 + h * .55; c.fillStyle = '#ff6a1f'; c.beginPath(); c.arc(S.cx, cy, h * .62, 0, TAU); c.fill();
      c.fillStyle = '#fff'; c.font = `800 ${Math.round(h * .5)}px Poppins, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ELS', S.cx, cy + h * .03);
    },
    sakura(c, F, t) {
      const S = skull(F), W = S.W; band(c, S, '#5a3a2a', '#8a6248', W * .028, { sheen: .2 });
      for (let a = 1.12, i = 0; a <= 1.88; a += .085, i++) { const p = ptOn(S, a); sakuraFlower(c, p.x, p.y - W * .01, W * (i % 2 ? .055 : .075), i + Math.sin(t + i) * .1); }
    },
    laurel(c, F) {
      const S = skull(F), W = S.W;
      for (let a = 1.08, i = 0; a <= 1.92; a += .055, i++) { const p = ptOn(S, a, .98, .92), side = a < 1.5 ? -1 : 1, base = Math.atan2(Math.sin(Math.PI * a) * S.Ry, Math.cos(Math.PI * a) * S.Rx);
        goldLeaf(c, p.x, p.y, W * .1, base + Math.PI / 2 * side + (i % 2 ? .6 : -.6) * side); }
      band(c, S, '#a87822', '#f7e08a', W * .02, { sheen: .5, k: .98, ky: .92 });
    }
  };

  /* ---------- daftar ---------- */
  const NEW = [
    // KACAMATA
    { id: 'gl-aviator', name: 'Aviator Emas', cat: 'kacamata', slot: 'eyes', z: 4, draw: glasses({ shape: 'aviator', w: .92, h: .7, th: .035, frame: ['#fff1b8', '#c9962e', '#7a5210'], lens: ['rgba(70,45,20,.85)', 'rgba(150,100,50,.62)'], doubleBridge: true, pads: true, lensDark: true, refl: .25 }) },
    { id: 'gl-mirror', name: 'Aviator Mirror', cat: 'kacamata', slot: 'eyes', z: 4, draw: glasses({ shape: 'aviator', w: .92, h: .7, th: .035, frame: ['#ffffff', '#b8c0cc', '#6b7280'], lens: ['rgba(60,130,255,.92)', 'rgba(170,90,255,.9)', 'rgba(255,120,190,.88)'], doubleBridge: true, pads: true, lensDark: true, refl: .4 }) },
    { id: 'gl-cateye', name: 'Cat Eye Hitam', cat: 'kacamata', slot: 'eyes', z: 4, draw: glasses({ shape: 'cateye', w: .86, h: .58, th: .1, frame: ['#4a4a55', '#121218', '#000'], lens: ['rgba(15,15,22,.9)', 'rgba(60,55,70,.82)'], lensDark: true, gloss: .45 }) },
    { id: 'gl-cateye-tort', name: 'Cat Eye Tortoise', cat: 'kacamata', slot: 'eyes', z: 4, draw: glasses({ shape: 'cateye', w: .86, h: .58, th: .1, tortoise: true, lens: ['rgba(120,70,30,.6)', 'rgba(200,140,80,.4)'], lensDark: true }) },
    { id: 'gl-clear', name: 'Bening Korea', cat: 'kacamata', slot: 'eyes', z: 4, draw: glasses({ shape: 'round', w: .84, h: .8, th: .06, frame: ['rgba(255,255,255,.75)', 'rgba(240,215,220,.45)', 'rgba(200,170,180,.55)'], templeCol: 'rgba(235,210,215,.75)', bridgeCol: 'rgba(235,210,215,.8)', lens: ['rgba(255,255,255,.04)', 'rgba(255,240,245,.07)'], refl: .28, gloss: .6 }) },
    { id: 'gl-round-tort', name: 'Bulat Tortoise', cat: 'kacamata', slot: 'eyes', z: 4, draw: glasses({ shape: 'round', w: .8, h: .78, th: .085, tortoise: true, lens: ['rgba(255,255,255,.04)', 'rgba(255,255,255,.07)'], refl: .24 }) },
    { id: 'gl-nerd', name: 'Kotak Tebal', cat: 'kacamata', slot: 'eyes', z: 4, draw: glasses({ shape: 'rect', w: .9, h: .58, th: .11, frame: ['#3a3a44', '#0e0e12', '#000'], lens: ['rgba(255,255,255,.04)', 'rgba(255,255,255,.07)'], refl: .25, gloss: .4 }) },
    { id: 'gl-browline', name: 'Browline Klasik', cat: 'kacamata', slot: 'eyes', z: 4, draw: glasses({ shape: 'square', w: .88, h: .62, th: .03, frame: ['#fff1b8', '#c9962e', '#7a5210'], browline: true, templeCol: '#111', bridgeCol: '#c9962e', lens: ['rgba(255,255,255,.04)', 'rgba(255,255,255,.07)'], refl: .24, pads: true }) },
    { id: 'gl-oval-pink', name: 'Oval Pink Y2K', cat: 'kacamata', slot: 'eyes', z: 4, draw: glasses({ shape: 'oval', w: .8, h: .44, th: .03, frame: ['#ffffff', '#c8ccd6', '#8a8f9c'], lens: ['rgba(255,90,170,.78)', 'rgba(255,170,210,.6)'], lensDark: true, pads: true, refl: .3 }) },
    { id: 'gl-hex', name: 'Heksagon Emas', cat: 'kacamata', slot: 'eyes', z: 4, draw: glasses({ shape: 'hex', w: .86, h: .66, th: .03, frame: ['#fff1b8', '#c9962e', '#7a5210'], lens: ['rgba(60,80,70,.82)', 'rgba(110,130,110,.7)'], lensDark: true, pads: true, refl: .25 }) },
    { id: 'gl-white', name: 'Kotak Putih', cat: 'kacamata', slot: 'eyes', z: 4, draw: glasses({ shape: 'square', w: .9, h: .62, th: .1, frame: ['#ffffff', '#ececf0', '#b9b9c4'], lens: ['rgba(20,20,26,.9)', 'rgba(70,70,80,.8)'], lensDark: true, gloss: .7 }) },
    { id: 'gl-bluelight', name: 'Anti Radiasi', cat: 'kacamata', slot: 'eyes', z: 4, draw: glasses({ shape: 'rect', w: .88, h: .6, th: 0, temple: true, templeCol: '#9aa3b5', bridgeCol: '#9aa3b5', lens: ['rgba(210,235,255,.03)', 'rgba(180,215,255,.06)'], blueRefl: true, refl: .18, pads: true, edge: true }) },
    { id: 'gl-shield', name: 'Visor Y2K', cat: 'kacamata', slot: 'eyes', z: 4, draw: drawShield },
    { id: 'gl-star', name: 'Bintang Pesta', cat: 'kacamata', slot: 'eyes', z: 4, draw: glasses({ shape: 'star', w: 1.0, h: 1.0, th: .06, frame: ['#fff6b0', '#ffc61a', '#c98a00'], lens: ['rgba(255,210,60,.55)', 'rgba(255,150,40,.55)'], sparkle: true, gloss: .6 }) },
    // BANDO
    { id: 'bd-velvet', name: 'Bando Velvet', cat: 'bando', slot: 'head', z: 5, draw: BANDO.velvet },
    { id: 'bd-knot', name: 'Bando Simpul Satin', cat: 'bando', slot: 'head', z: 5, draw: BANDO.knot },
    { id: 'bd-pearl', name: 'Bando Mutiara', cat: 'bando', slot: 'head', z: 5, draw: BANDO.pearls },
    { id: 'bd-crystal', name: 'Bando Kristal', cat: 'bando', slot: 'head', z: 5, draw: BANDO.crystal },
    { id: 'bd-cat', name: 'Telinga Kucing', cat: 'bando', slot: 'head', z: 5, draw: BANDO.cat },
    { id: 'bd-bunny', name: 'Telinga Kelinci', cat: 'bando', slot: 'head', z: 5, draw: BANDO.bunny },
    { id: 'bd-devil', name: 'Tanduk Iblis', cat: 'bando', slot: 'head', z: 5, draw: BANDO.devil },
    { id: 'bd-bear', name: 'Telinga Beruang', cat: 'bando', slot: 'head', z: 5, draw: BANDO.bear },
    { id: 'bd-star', name: 'Antena Bintang', cat: 'bando', slot: 'head', z: 5, draw: BANDO.starAnt },
    { id: 'bd-heart', name: 'Antena Love', cat: 'bando', slot: 'head', z: 5, draw: BANDO.heartAnt },
    { id: 'bd-gingham', name: 'Bando Gingham', cat: 'bando', slot: 'head', z: 5, draw: BANDO.gingham },
    { id: 'bd-sakura', name: 'Bando Sakura', cat: 'bando', slot: 'head', z: 5, draw: BANDO.sakura },
    { id: 'bd-laurel', name: 'Mahkota Daun Emas', cat: 'bando', slot: 'head', z: 5, draw: BANDO.laurel },
    { id: 'bd-hachimaki', name: 'Ikat Kepala Semangat', cat: 'bando', slot: 'head', z: 5, draw: BANDO.hachimaki }
  ];
  PB.FACE_ITEMS.push(...NEW);
  // kacamata & bando lama masuk kategori barunya
  PB.FACE_ITEMS.forEach(it => { if (it.slot === 'eyes' && it.cat === 'wajah') it.cat = 'kacamata'; if (it.id === 'bowband' || it.id === 'sunflower') it.cat = 'bando'; });
  const C = PB.FACE_CATS, at = C.findIndex(c => c[0] === 'kepala');
  if (!C.some(c => c[0] === 'kacamata')) C.splice(at + 1, 0, ['kacamata', '🕶️ Kacamata'], ['bando', '🎀 Bando']);
})();
