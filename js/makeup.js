/* Makeup virtual (live & foto) — lipstik, eyeliner, eyeshadow, blush, alis, softlens.
 * Digambar dari titik wajah MediaPipe (478 titik) ke 2 lapisan:
 *   mul : dicampur "multiply" ke wajah (pigmen yang mengikuti tekstur kulit/bibir — tampak alami)
 *   nor : lapisan biasa (kilau gloss, shimmer, warna softlens)
 * Tidak memakai ctx.filter (iOS Safari); tepi lembut memakai trik bayangan (shadowBlur). */
(function () {
  const PB = window.PB = window.PB || {};

  /* ---------- titik wajah ---------- */
  const LIP_OUT = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146];
  const LIP_IN = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];
  const EYES = [ // kelopak atas & bawah: dalam → luar
    { up: [133, 173, 157, 158, 159, 160, 161, 246, 33], low: [133, 155, 154, 153, 145, 144, 163, 7, 33], iris: [468, 469, 470, 471, 472],
      browUp: [107, 66, 105, 63, 70], browLow: [55, 65, 52, 53, 46], cheek: 50, bone: 117, ear: 234 },
    { up: [362, 398, 384, 385, 386, 387, 388, 466, 263], low: [362, 382, 381, 380, 374, 373, 390, 249, 263], iris: [473, 474, 475, 476, 477],
      browUp: [336, 296, 334, 293, 300], browLow: [285, 295, 282, 283, 276], cheek: 280, bone: 346, ear: 454 }
  ];
  const LANDMARKS = Array.from(new Set([].concat(LIP_OUT, LIP_IN, [10, 152, 13, 14, 17, 0],
    ...EYES.map(e => [].concat(e.up, e.low, e.iris, e.browUp, e.browLow, [e.cheek, e.bone, e.ear])))));

  /* ---------- palet ---------- */
  // mul: kekuatan multiply · nor: kekuatan warna biasa (menutup warna asli / shimmer) · gloss: kilau bibir · grad: bibir gradasi ala Korea
  const PARTS = [
    { id: 'lip', name: 'Lipstik', icon: '💋', opts: [
      { id: 'nude', name: 'Nude', c: '#c98272', mul: .55, nor: .25 },
      { id: 'mlbb', name: 'MLBB', c: '#b5615f', mul: .7, nor: .15 },
      { id: 'rose', name: 'Rose', c: '#d0566d', mul: .75, nor: .2, gloss: .5 },
      { id: 'pink', name: 'Pink', c: '#ff5f9e', mul: .6, nor: .3, gloss: .6 },
      { id: 'coral', name: 'Coral', c: '#ff6f5e', mul: .7, nor: .25, gloss: .5 },
      { id: 'oranye', name: 'Oranye', c: '#ff7a3d', mul: .7, nor: .25 },
      { id: 'merah', name: 'Merah', c: '#c8102e', mul: .9, nor: .3 },
      { id: 'berry', name: 'Berry', c: '#8e2350', mul: .85, nor: .2 },
      { id: 'plum', name: 'Plum', c: '#6d2a4a', mul: .85, nor: .15 },
      { id: 'ombre', name: 'Ombre Korea', c: '#e8364f', mul: .8, nor: .15, grad: true, gloss: .7 },
      { id: 'ombre-coral', name: 'Ombre Coral', c: '#ff5a4a', mul: .75, nor: .15, grad: true, gloss: .6 }
    ] },
    { id: 'liner', name: 'Eyeliner', icon: '✒️', opts: [
      { id: 'natural', name: 'Natural', c: '#1d1316', w: .9, wing: 0 },
      { id: 'wing', name: 'Winged', c: '#140c10', w: 1.15, wing: 1 },
      { id: 'cat', name: 'Cat Eye', c: '#0d0709', w: 1.5, wing: 1.6 },
      { id: 'puppy', name: 'Puppy', c: '#2a1a16', w: 1, wing: -.8 },
      { id: 'lentik', name: 'Bulu Lentik', c: '#140c10', w: 1, wing: .6, lash: 1 },
      { id: 'bold', name: 'Bold', c: '#0d0709', w: 1.9, wing: 1.1, lower: 1, lash: .7 },
      { id: 'coklat', name: 'Coklat', c: '#4a2a1c', w: 1, wing: .7 }
    ] },
    { id: 'shadow', name: 'Eyeshadow', icon: '🎨', opts: [
      { id: 'champagne', name: 'Champagne', c: '#e9c29a', mul: .3, nor: .28, shimmer: 1 },
      { id: 'peach', name: 'Peach', c: '#f08a5d', mul: .55, nor: .12 },
      { id: 'bronze', name: 'Bronze', c: '#9a5a32', mul: .6, nor: .1, shimmer: .6 },
      { id: 'pink', name: 'Pink', c: '#e8679a', mul: .55, nor: .15, shimmer: .5 },
      { id: 'gold', name: 'Gold', c: '#d9a443', mul: .45, nor: .3, shimmer: 1 },
      { id: 'ungu', name: 'Ungu', c: '#7b4fa0', mul: .6, nor: .1 },
      { id: 'smoky', name: 'Smoky', c: '#3a2f37', mul: .75, nor: 0, smoky: 1 },
      { id: 'oranye', name: 'Sunset', c: '#ff7a18', mul: .55, nor: .15, shimmer: .4 }
    ] },
    { id: 'blush', name: 'Blush On', icon: '🌸', opts: [
      { id: 'peach', name: 'Peach', c: '#ff9472' },
      { id: 'pink', name: 'Pink', c: '#ff6fa3' },
      { id: 'coral', name: 'Coral', c: '#ff6a5a' },
      { id: 'rose', name: 'Rose', c: '#e0607e' },
      { id: 'berry', name: 'Berry', c: '#c4456a' },
      { id: 'bronze', name: 'Bronze', c: '#c47a55', contour: 1 }
    ] },
    { id: 'brow', name: 'Alis', icon: '〰️', opts: [
      { id: 'coklat', name: 'Coklat', c: '#5a3a28' },
      { id: 'tua', name: 'Coklat Tua', c: '#3a2519' },
      { id: 'hitam', name: 'Hitam', c: '#231a17' },
      { id: 'muda', name: 'Coklat Muda', c: '#8a6248' }
    ] },
    { id: 'lens', name: 'Softlens', icon: '👁️', opts: [
      { id: 'madu', name: 'Coklat Madu', c: '#c78a3c' },
      { id: 'hazel', name: 'Hazel', c: '#9d7d3c' },
      { id: 'abu', name: 'Abu', c: '#aab4bd' },
      { id: 'biru', name: 'Biru', c: '#4f91e0' },
      { id: 'hijau', name: 'Hijau', c: '#4fb07c' },
      { id: 'ungu', name: 'Ungu', c: '#a07fe0' }
    ] }
  ];
  /* look siap pakai: [bagian, pilihan, kekuatan] */
  const PRESETS = [
    { id: 'none', name: 'Tanpa', set: {} },
    { id: 'natural', name: 'Natural', set: { lip: ['mlbb', .5], blush: ['peach', .35], brow: ['coklat', .35], liner: ['natural', .5] } },
    { id: 'softglam', name: 'Soft Glam', set: { lip: ['rose', .7], shadow: ['bronze', .55], liner: ['wing', .75], blush: ['rose', .45], brow: ['coklat', .5] } },
    { id: 'korea', name: 'Korean Look', set: { lip: ['ombre', .7], shadow: ['peach', .4], liner: ['puppy', .55], blush: ['pink', .5], brow: ['muda', .35] } },
    { id: 'doll', name: 'Pink Doll', set: { lip: ['pink', .75], shadow: ['pink', .5], liner: ['lentik', .75], blush: ['pink', .55], lens: ['abu', .55], brow: ['muda', .35] } },
    { id: 'party', name: 'Party Bold', set: { lip: ['merah', .9], shadow: ['smoky', .65], liner: ['bold', .85], blush: ['berry', .4], brow: ['tua', .6] } },
    { id: 'sunset', name: 'Sunset ELS', set: { lip: ['coral', .7], shadow: ['oranye', .55], liner: ['cat', .7], blush: ['coral', .45], lens: ['madu', .5], brow: ['coklat', .45] } }
  ];

  /* ---------- alat gambar ---------- */
  const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const rgba = (c, a) => { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`; };
  const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const add = (a, v, s) => ({ x: a.x + v.x * s, y: a.y + v.y * s });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const norm = v => { const l = Math.hypot(v.x, v.y) || 1; return { x: v.x / l, y: v.y / l }; };

  function smooth(ctx, pts, closed) {
    const n = pts.length; if (n < 2) return;
    if (closed) {
      const m0 = lerp(pts[n - 1], pts[0], .5); ctx.moveTo(m0.x, m0.y);
      for (let i = 0; i < n; i++) { const p = pts[i], m = lerp(p, pts[(i + 1) % n], .5); ctx.quadraticCurveTo(p.x, p.y, m.x, m.y); }
      ctx.closePath();
    } else {
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < n - 1; i++) { const m = lerp(pts[i], pts[i + 1], .5); ctx.quadraticCurveTo(pts[i].x, pts[i].y, m.x, m.y); }
      ctx.lineTo(pts[n - 1].x, pts[n - 1].y);
    }
  }
  /* isi bentuk dengan tepi lembut: bentuk digambar di luar kanvas, hanya bayangannya (blur) yang tampil */
  const OFF = 20000;
  function soft(ctx, path, color, alpha, blur, rule) {
    if (alpha <= .002) return;
    ctx.save();
    if (blur < .6) { ctx.fillStyle = rgba(color, alpha); ctx.beginPath(); path(ctx); ctx.fill(rule || 'nonzero'); ctx.restore(); return; }
    ctx.shadowColor = rgba(color, alpha); ctx.shadowBlur = blur; ctx.shadowOffsetX = OFF; ctx.shadowOffsetY = 0;
    ctx.translate(-OFF, 0); ctx.fillStyle = '#000';
    ctx.beginPath(); path(ctx); ctx.fill(rule || 'nonzero');
    ctx.restore();
  }

  /* ---------- bagian makeup ---------- */
  function lips(m, n, P, o, k, sc) {
    const out = LIP_OUT.map(P), inn = LIP_IN.map(P);
    const mw = dist(P(61), P(291)), blur = Math.max(.8, mw * .025 * sc);
    const shape = c => { smooth(c, out, true); smooth(c, inn, true); };
    if (o.grad) { // ombre: tipis di luar, pekat di dalam
      soft(m, shape, o.c, o.mul * k * .35, blur, 'evenodd');
      const ctr = lerp(P(13), P(14), .5);
      const io = out.map(p => lerp(ctr, p, .62)), ii = inn.map(p => lerp(ctr, p, .9));
      soft(m, c => { smooth(c, io, true); smooth(c, ii, true); }, o.c, o.mul * k, mw * .09 * sc, 'evenodd');
      soft(n, c => { smooth(c, io, true); smooth(c, ii, true); }, o.c, o.nor * k, mw * .09 * sc, 'evenodd');
    } else {
      soft(m, shape, o.c, o.mul * k, blur, 'evenodd');
      soft(n, shape, o.c, o.nor * k, blur, 'evenodd');
    }
    if (o.gloss) { // kilau di tengah bibir bawah
      const c = lerp(P(14), P(17), .42), lw = mw * .2, lh = Math.max(1, dist(P(14), P(17)) * .22);
      const ang = Math.atan2(P(291).y - P(61).y, P(291).x - P(61).x);
      n.save(); n.translate(c.x, c.y); n.rotate(ang); n.scale(1, lh / lw);
      const g = n.createRadialGradient(0, 0, 0, 0, 0, lw);
      g.addColorStop(0, `rgba(255,255,255,${(.5 * o.gloss * k).toFixed(3)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      n.fillStyle = g; n.beginPath(); n.arc(0, 0, lw, 0, Math.PI * 2); n.fill(); n.restore();
    }
  }
  function eyeFrame(P, e, upv) {
    const up = e.up.map(P), low = e.low.map(P), inner = up[0], outer = up[up.length - 1];
    const E = dist(inner, outer), along = norm({ x: outer.x - inner.x, y: outer.y - inner.y });
    let nv = { x: along.y, y: -along.x }; if (nv.x * upv.x + nv.y * upv.y < 0) nv = { x: -nv.x, y: -nv.y };
    return { up, low, inner, outer, E, along, nv };
  }
  function shadow(m, n, P, o, k, upv, sc) {
    EYES.forEach(e => {
      const f = eyeFrame(P, e, upv), N = f.up.length;
      const browLow = e.browLow.map(P);
      const top = f.up.map((p, i) => { const t = i / (N - 1); const hgt = f.E * (.2 + .16 * t) * (o.smoky ? 1.25 : 1); return add(add(p, f.nv, hgt), f.along, f.E * .1 * t); });
      // jangan melewati alis
      top.forEach((p, i) => { const b = browLow[Math.min(browLow.length - 1, Math.round(i / (N - 1) * (browLow.length - 1)))]; if (dist(p, f.up[i]) > dist(b, f.up[i]) * .85) top[i] = lerp(f.up[i], b, .85); });
      const path = c => { smooth(c, f.up.concat(top.slice().reverse()), true); };
      soft(m, path, o.c, o.mul * k, f.E * .13 * sc);
      if (o.nor) soft(n, path, o.c, o.nor * k * .8, f.E * .12 * sc);
      if (o.smoky) { // bawah mata tipis
        const lw = f.low.map((p, i) => add(p, f.nv, -f.E * .07 * Math.sin(Math.PI * i / (N - 1))));
        soft(m, c => smooth(c, f.low.concat(lw.slice().reverse()), true), o.c, o.mul * k * .6, f.E * .06 * sc);
      }
      if (o.shimmer) { // kilau di tengah kelopak
        const c = add(f.up[4], f.nv, f.E * .1), r = f.E * .2;
        const g = n.createRadialGradient(c.x, c.y, 0, c.x, c.y, r);
        g.addColorStop(0, `rgba(255,246,225,${(.4 * o.shimmer * k).toFixed(3)})`); g.addColorStop(1, 'rgba(255,246,225,0)');
        n.fillStyle = g; n.beginPath(); n.arc(c.x, c.y, r, 0, Math.PI * 2); n.fill();
      }
    });
  }
  function liner(m, P, o, k, upv, sc) {
    EYES.forEach(e => {
      const f = eyeFrame(P, e, upv), N = f.up.length, th = f.E * .028 * o.w * (.55 + .45 * k);
      const base = f.up.map(p => add(p, f.nv, -f.E * .006));
      const top = f.up.map((p, i) => { const t = i / (N - 1); return add(p, f.nv, th * (.25 + .9 * t * t)); });
      const pts = base.concat(top.slice().reverse());
      if (o.wing) { // sayap dari ujung luar
        const tip = add(add(f.outer, f.along, f.E * .2 * Math.abs(o.wing)), f.nv, f.E * .1 * o.wing);
        pts.splice(N, 0, tip); // di antara ujung bawah-luar & ujung atas-luar
      }
      soft(m, c => smooth(c, pts, true), o.c, Math.min(1, .55 + .45 * k), Math.max(.7, f.E * .012 * sc));
      if (o.lower) {
        const lw = f.low.slice(Math.floor(N * .45));
        m.save(); m.strokeStyle = rgba(o.c, .55 * k); m.lineWidth = th * .45; m.lineCap = 'round';
        m.beginPath(); smooth(m, lw, false); m.stroke(); m.restore();
      }
      if (o.lash) { // bulu mata lentik
        m.save(); m.strokeStyle = rgba(o.c, Math.min(1, .5 + .5 * k)); m.lineCap = 'round';
        for (let i = 2; i < N; i++) {
          const t = i / (N - 1), p = top[i], len = f.E * (.06 + .09 * t) * o.lash * (.6 + .4 * k);
          const dir = norm(add(f.nv, f.along, .25 + .9 * t));
          m.lineWidth = Math.max(.6, f.E * .012);
          m.beginPath(); m.moveTo(p.x, p.y);
          const mid = add(add(p, dir, len * .6), f.nv, len * .15), end = add(add(p, dir, len), f.along, len * .25);
          m.quadraticCurveTo(mid.x, mid.y, end.x, end.y); m.stroke();
        }
        m.restore();
      }
    });
  }
  function blush(m, n, P, o, k, upv, faceW) {
    EYES.forEach(e => {
      const ch = P(e.cheek), bone = P(e.bone), ear = P(e.ear);
      let c = lerp(lerp(ch, bone, .35), ear, .1);
      if (o.contour) c = lerp(lerp(ch, ear, .38), P(152), .08);
      const rx = faceW * (o.contour ? .16 : .13), ry = faceW * (o.contour ? .07 : .09);
      const ang = Math.atan2(ear.y - ch.y, ear.x - ch.x) + (o.contour ? .35 * Math.sign(ear.x - ch.x) : 0);
      [[m, .5], [n, .18]].forEach(([x, a]) => {
        x.save(); x.translate(c.x, c.y); x.rotate(ang); x.scale(1, ry / rx);
        const g = x.createRadialGradient(0, 0, 0, 0, 0, rx);
        g.addColorStop(0, rgba(o.c, a * k)); g.addColorStop(.55, rgba(o.c, a * k * .55)); g.addColorStop(1, rgba(o.c, 0));
        x.fillStyle = g; x.beginPath(); x.arc(0, 0, rx, 0, Math.PI * 2); x.fill(); x.restore();
      });
    });
    void upv;
  }
  function brows(m, P, o, k, sc) {
    EYES.forEach(e => {
      const up = e.browUp.map(P), low = e.browLow.map(P), w = dist(up[0], up[up.length - 1]);
      // ujung dalam sedikit lebih tipis & lembut, ekor lebih tegas
      soft(m, c => smooth(c, up.concat(low.slice().reverse()), true), o.c, .55 * k, Math.max(.8, w * .05 * sc));
    });
  }
  function lens(n, P, o, k) {
    EYES.forEach(e => {
      const ir = e.iris.map(P); if (ir.some(p => !p)) return;
      const c = ir[0], r = (dist(ir[1], ir[3]) + dist(ir[2], ir[4])) / 4 || 1;
      const up = e.up.map(P), low = e.low.map(P);
      n.save(); n.beginPath(); smooth(n, up.concat(low.slice().reverse()), true); n.clip();
      const g = n.createRadialGradient(c.x, c.y, r * .3, c.x, c.y, r * 1.02);
      g.addColorStop(0, rgba(o.c, 0)); g.addColorStop(.42, rgba(o.c, .5 * k)); g.addColorStop(.82, rgba(o.c, .62 * k));
      g.addColorStop(.93, `rgba(25,18,22,${(.55 * k).toFixed(3)})`); g.addColorStop(1, 'rgba(25,18,22,0)');
      n.fillStyle = g; n.beginPath(); n.arc(c.x, c.y, r * 1.02, 0, Math.PI * 2); n.fill();
      // titik cahaya
      n.fillStyle = `rgba(255,255,255,${(.55 * k).toFixed(3)})`; n.beginPath(); n.arc(c.x - r * .3, c.y - r * .32, r * .14, 0, Math.PI * 2); n.fill();
      n.restore();
    });
  }

  const opt = (part, id) => { const p = PARTS.find(x => x.id === part); return p && p.opts.find(o => o.id === id); };
  /* mk: { lip:{id,k}, ... } · P(i) → titik piksel · sc: kekuatan blur (1 = normal) */
  function draw(mul, nor, P, mk, sc) {
    sc = sc || 1;
    const faceW = dist(P(234), P(454)) || dist(P(61), P(291)) * 2.6;
    const upv = norm({ x: P(10).x - P(152).x, y: P(10).y - P(152).y });
    const on = part => mk[part] && mk[part].id && mk[part].k > 0 && opt(part, mk[part].id);
    let o;
    if ((o = on('blush'))) blush(mul, nor, P, o, mk.blush.k, upv, faceW);
    if ((o = on('brow'))) brows(mul, P, o, mk.brow.k, sc);
    if ((o = on('shadow'))) shadow(mul, nor, P, o, mk.shadow.k, upv, sc);
    if ((o = on('liner'))) liner(mul, P, o, mk.liner.k, upv, sc);
    if ((o = on('lip'))) lips(mul, nor, P, o, mk.lip.k, sc);
    if ((o = on('lens'))) lens(nor, P, o, mk.lens.k);
  }
  const isOn = mk => !!mk && PARTS.some(p => mk[p.id] && mk[p.id].id && mk[p.id].k > 0);

  PB.MAKEUP = { PARTS, PRESETS, LANDMARKS: LANDMARKS.concat([234, 454]), draw, isOn, opt };
})();
