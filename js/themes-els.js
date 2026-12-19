/* Template khusus ELS.ID (dimuat setelah themes-titles.js):
   - els-post  : "ELS.ID Oranye" — gaya poster oranye, foto dalam bingkai ala postingan Instagram, laptop mengintip.
   - els-promo : "Promo ELS.ID"  — gaya poster promo biru muda, teks promo bisa diganti admin (promoTitle / promoSub).
   Canvas 2D murni, tanpa gambar eksternal (logo dari PB.DEFAULT_LOGO / unggahan). */
(function () {
  const PB = window.PB;
  if (!PB || !PB.TK || !PB.THEMES) return;
  const TK = PB.TK;
  const { rr, setFont, text, brand, shadowOn, shadowOff, heartSticker } = TK;
  const TAU = Math.PI * 2, POP = 'Poppins, sans-serif';

  /* ---------------- HELPER ---------------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const bmin = s => Math.min(s.w, s.h);
  function lin(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(s => g.addColorStop(s[0], s[1])); return g;
  }
  function radG(ctx, x, y, r0, r1, stops) {
    const g = ctx.createRadialGradient(x, y, Math.max(0, r0), x, y, Math.max(1, r1));
    stops.forEach(s => g.addColorStop(s[0], s[1])); return g;
  }
  function glow(ctx, x, y, r, rgb, a) {
    ctx.fillStyle = radG(ctx, x, y, 0, r, [[0, `rgba(${rgb},${a})`], [.55, `rgba(${rgb},${(a * .35).toFixed(3)})`], [1, `rgba(${rgb},0)`]]);
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  function measure(ctx, str, size, weight, fam, ls) {
    setFont(ctx, weight, size, fam, ls); const w = ctx.measureText(str || '').width;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    return w;
  }
  function fitSize(ctx, str, size, weight, fam, maxW, ls) {
    let s = size; while (s > 8 && measure(ctx, str, s, weight, fam, ls) > maxW) s *= .94; return s;
  }
  /* Pecah teks panjang jadi 2 baris seimbang (di spasi terdekat tengah) */
  function split2(str) {
    const mid = str.length / 2; let best = -1;
    for (let i = 0; i < str.length; i++) if (str[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
    return best < 0 ? [str] : [str.slice(0, best), str.slice(best + 1)];
  }
  /* Ukuran logo yang akan digambar brand() (logo punya baris tagline → tinggi ×1.25) */
  function logoBox(ctx, T, maxW, maxH) {
    if (T.logo && T.logo.width) {
      const s = Math.min(maxW / T.logo.width, maxH * 1.25 / T.logo.height);
      return { w: T.logo.width * s, h: T.logo.height * s };
    }
    const str = (T.brand || '').toUpperCase();
    return { w: Math.min(maxW, measure(ctx, str, maxH, 800, POP)), h: maxH };
  }
  /* Bungkus hook: simpan/pulihkan state kanvas dan jangan pernah melempar galat ke compose() */
  function safe(t) {
    ['bg', 'panel', 'under', 'over', 'stickers', 'header', 'footer'].forEach(k => {
      const f = t[k]; if (!f) return;
      t[k] = function (ctx, a, b, c) {
        ctx.save();
        try { return f.call(this, ctx, a, b, c); } catch (e) { if (window.console) console.warn('[themes-els]', t.id, k, e); } finally { ctx.restore(); }
      };
    });
    return t;
  }
  /* Info panel aktif: batas atas/bawah bingkai foto (dipakai header/footer agar tidak bertabrakan) */
  function panelInfo(p, pad) {
    const s0 = p.slots[0] || { x: p.x, y: 200, w: p.w, h: 800 }, heart = !!s0.shape, single = p.slots.length === 1 && !heart;
    let top = Infinity, bottom = -Infinity;
    p.slots.forEach(s => { const d = pad(s, single, heart); top = Math.min(top, s.y - d.t); bottom = Math.max(bottom, s.y + s.h + d.b); });
    if (!isFinite(top)) { top = p.header.y + p.header.h; bottom = p.footer.y; }
    return { p, single, heart, top, bottom, narrow: p.w < 800 };
  }
  function fallbackInfo(r) { return { single: false, heart: false, top: r.y + r.h, bottom: r.y, narrow: r.w < 800 }; }
  function headArea(r, c, up) {
    const y0 = Math.max(6, r.y - up), y1 = Math.max(y0 + 60, c.top - 10);
    return { y0, y1, h: y1 - y0 };
  }
  function footArea(r, c) {
    const H = TK.H, y0 = Math.min(Math.max(c.bottom + 12, r.y - 40), H - 80), y1 = Math.max(y0 + 60, Math.min(H - 12, r.y + r.h + 14));
    return { y0, y1, h: y1 - y0 };
  }

  /* ---------------- ORNAMEN ---------------- */
  /* Ikon "e" ELS dalam lingkaran */
  function elsIcon(ctx, cx, cy, r, bg, fg) {
    ctx.save();
    ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = fg; ctx.lineWidth = r * .25; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r * .5, -Math.PI * .12, -Math.PI * .58 + TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - r * .3, cy + r * .1); ctx.lineTo(cx + r * .36, cy - r * .4); ctx.stroke();
    ctx.restore();
  }
  /* Laptop tampak depan (layar + dek keyboard). (cx,cy) = engsel tengah, w = lebar layar */
  function laptop(ctx, cx, cy, w, rot, flip, seed) {
    const sh = w * .62, dh = w * .27, bz = w * .028, bw = w * 1.08;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0); if (flip) ctx.scale(-1, 1);
    // bodi + bayangan
    shadowOn(ctx, 'rgba(90,20,0,.5)', w * .1, w * .045);
    ctx.fillStyle = '#17171b'; rr(ctx, -w / 2, -sh, w, sh + w * .01, w * .03); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.lineTo(bw / 2, dh); ctx.lineTo(-bw / 2, dh); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, 0, 0, dh, [[0, '#3d3d45'], [1, '#26262c']]); ctx.fill();
    shadowOff(ctx);
    // bibir depan
    ctx.fillStyle = '#5a5a64'; ctx.beginPath(); ctx.moveTo(-bw / 2, dh); ctx.lineTo(bw / 2, dh);
    ctx.lineTo(bw / 2 - w * .012, dh + w * .02); ctx.lineTo(-bw / 2 + w * .012, dh + w * .02); ctx.closePath(); ctx.fill();
    // keyboard
    const ky0 = dh * .1, ky1 = dh * .58, rows = 5, cols = 13;
    ctx.fillStyle = '#111114'; ctx.beginPath();
    for (let j = 0; j < rows; j++) {
      const t0 = ky0 + (ky1 - ky0) * j / rows, kh = (ky1 - ky0) / rows * .78;
      const half = (w / 2 + (bw / 2 - w / 2) * (t0 / dh)) * .88, kwd = half * 2 / cols;
      for (let i = 0; i < cols; i++) ctx.rect(-half + i * kwd + kwd * .1, t0, kwd * .8, kh);
    }
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(-w * .44, ky0 - dh * .04, w * .88, dh * .02);
    // touchpad
    ctx.fillStyle = '#34343b'; rr(ctx, -w * .15, dh * .66, w * .3, dh * .26, w * .012); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = Math.max(1, w * .003); ctx.stroke();
    // layar
    const sx = -w / 2 + bz, sy = -sh + bz, sw = w - bz * 2, shh = sh - bz * 1.9;
    ctx.save(); ctx.beginPath(); ctx.rect(sx, sy, sw, shh); ctx.clip();
    ctx.fillStyle = lin(ctx, 0, sy, 0, sy + shh, [[0, '#ffd3e6'], [.5, '#f3a9d4'], [1, '#a184ea']]); ctx.fillRect(sx, sy, sw, shh);
    glow(ctx, sx + sw * .68, sy + shh * .4, sw * .35, '255,240,210', .8);
    const r = PB.rng(seed || 7);
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let k = 0; k < 3; k++) {
      const x = sx + sw * (.15 + r() * .7), y = sy + shh * (.25 + r() * .25), cw = sw * (.12 + r() * .1);
      ctx.beginPath(); ctx.ellipse(x, y, cw, cw * .22, 0, 0, TAU); ctx.ellipse(x + cw * .3, y - cw * .12, cw * .45, cw * .2, 0, 0, TAU); ctx.fill();
    }
    [['rgba(140,90,200,.55)', .62, .09, 2.2], ['rgba(96,58,170,.75)', .76, .07, 3.4]].forEach(([c, base, amp, f]) => {
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(sx, sy + shh);
      for (let i = 0; i <= 16; i++) { const t = i / 16; ctx.lineTo(sx + sw * t, sy + shh * (base + Math.sin(t * f * Math.PI + f) * amp)); }
      ctx.lineTo(sx + sw, sy + shh); ctx.closePath(); ctx.fill();
    });
    // dock
    const dw = sw * .4, dhh = shh * .075, dx = -dw / 2, dy = sy + shh - dhh * 1.5;
    ctx.fillStyle = 'rgba(255,255,255,.5)'; rr(ctx, dx, dy, dw, dhh, dhh * .4); ctx.fill();
    ['#ff7a18', '#4c8dff', '#34c759', '#ffcc00', '#ff375f'].forEach((c, i) => {
      ctx.fillStyle = c; rr(ctx, dx + dw * (.08 + i * .18), dy + dhh * .18, dhh * .64, dhh * .64, dhh * .18); ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + sw * .42, sy); ctx.lineTo(sx + sw * .12, sy + shh); ctx.lineTo(sx, sy + shh); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#34343a'; ctx.beginPath(); ctx.arc(0, -sh + bz * .5, bz * .2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#0c0c0f'; ctx.fillRect(-w * .42, -w * .006, w * .84, w * .014);
    ctx.restore();
  }
  /* Pita/lakban kuning dengan ujung sobek. anchor 'r' → x = tepi kanan, selain itu x = tengah. Kembalikan lebar. */
  function tapeBanner(ctx, str, x, cy, maxW, h, rot, anchor, seed) {
    const pad = h * .6, wt = 'italic 800';
    const fs = fitSize(ctx, str, h * .48, wt, POP, maxW - pad * 2);
    const w = Math.min(maxW, measure(ctx, str, fs, wt, POP) + pad * 2);
    const cx = anchor === 'r' ? x - w / 2 : x, r = PB.rng(seed || 5), n = 7, z = h * .1;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0);
    ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2);
    for (let i = 1; i <= n; i++) ctx.lineTo(w / 2 + (i % 2 ? -z * (.6 + r() * .6) : z * .2), -h / 2 + i * h / n);
    ctx.lineTo(-w / 2, h / 2);
    for (let i = 1; i <= n; i++) ctx.lineTo(-w / 2 + (i % 2 ? z * (.6 + r() * .6) : -z * .2), h / 2 - i * h / n);
    ctx.closePath();
    shadowOn(ctx, 'rgba(110,35,0,.4)', h * .3, h * .1);
    ctx.fillStyle = lin(ctx, 0, -h / 2, 0, h / 2, [[0, '#ffea6b'], [.5, '#ffdc2e'], [1, '#f7c900']]); ctx.fill(); shadowOff(ctx);
    ctx.save(); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(-w / 2, -h / 2, w, h * .16);
    ctx.fillStyle = 'rgba(170,120,0,.14)'; ctx.fillRect(-w / 2, h * .36, w, h * .14);
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = Math.max(1, h * .03);
    for (let k = 0; k < 4; k++) { const xx = -w / 2 + w * (.12 + r() * .76); ctx.beginPath(); ctx.moveTo(xx, -h / 2); ctx.lineTo(xx + h * (r() - .5) * .8, h / 2); ctx.stroke(); }
    ctx.restore();
    text(ctx, str, 0, h * .03, { size: fs, weight: wt, fam: POP, color: '#2b1d00' });
    ctx.restore();
    return w;
  }
  /* Ikon garis ala Instagram */
  function igComment(ctx, x, y, r) {
    ctx.beginPath(); ctx.arc(x, y, r, Math.PI * .8, Math.PI * .62 + TAU); ctx.lineTo(x - r * 1.05, y + r * 1.02); ctx.closePath(); ctx.stroke();
  }
  function igSend(ctx, x, y, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y - r * .95); ctx.lineTo(x - r, y - r * .35); ctx.lineTo(x - r * .2, y + r * .05); ctx.lineTo(x + r * .2, y + r * .95); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - r * .2, y + r * .05); ctx.lineTo(x + r, y - r * .95); ctx.stroke();
  }
  function igBookmark(ctx, x, y, r) {
    ctx.beginPath(); ctx.moveTo(x - r * .62, y - r); ctx.lineTo(x + r * .62, y - r); ctx.lineTo(x + r * .62, y + r); ctx.lineTo(x, y + r * .45); ctx.lineTo(x - r * .62, y + r); ctx.closePath(); ctx.stroke();
  }
  function burst(ctx, x, y, R, n, fill, stroke, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.beginPath();
    for (let k = 0; k < n * 2; k++) { const a = k * Math.PI / n, d = k % 2 ? R * .82 : R; ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(2, R * .07); ctx.lineJoin = 'round'; ctx.stroke(); }
    ctx.restore();
  }
  function ticketPath(ctx, x, y, w, h, nr) {
    const my = y + h / 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, my - nr);
    ctx.arc(x + w, my, nr, -Math.PI / 2, Math.PI / 2, true); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, my + nr);
    ctx.arc(x, my, nr, Math.PI / 2, -Math.PI / 2, true); ctx.closePath();
  }

  /* ================================================================
     1. ELS.ID ORANYE — poster oranye + bingkai postingan IG
     ================================================================ */
  let cp = null;
  const igDims = s => { const b = bmin(s); return { tb: clamp(b * .068, 40, 76), bb: clamp(b * .076, 46, 84), sd: clamp(b * .024, 12, 26) }; };
  const postPad = s => clamp(bmin(s) * .024, 7, 14);
  const postInfo = p => panelInfo(p, (s, single, heart) => {
    if (heart) return { t: 24, b: 24 };
    if (single) { const d = igDims(s); return { t: d.tb, b: d.bb }; }
    const o = postPad(s); return { t: o, b: o };
  });
  const laptopW = (c, fa) => (c.narrow ? clamp(fa.h * .85, 150, 200) : clamp(fa.h * 1.35, 290, (c.p ? c.p.w : 1200) * .3));

  const POST = {
    id: 'els-post', name: 'ELS.ID Oranye', cat: 'els', shapeBorder: '#ffffff',
    get radius() { return cp && cp.single ? 6 : 16; },
    bg(ctx) {
      const W = TK.W, H = TK.H;
      ctx.fillStyle = radG(ctx, W / 2, H * .46, 0, Math.hypot(W, H) * .6, [[0, '#ffa443'], [.38, '#ff8418'], [.72, '#fb6a06'], [1, '#f25500']]);
      ctx.fillRect(0, 0, W, H);
    },
    panel(ctx, p) {
      const c = cp = postInfo(p), H = TK.H, cx = p.x + p.w / 2;
      ctx.beginPath(); ctx.rect(p.x, 0, p.w, H); ctx.clip();
      glow(ctx, cx, (c.top + c.bottom) / 2, Math.max(p.w * .62, (c.bottom - c.top) * .5), '255,196,70', .4);
      // kata "ELS.ID" raksasa transparan di belakang judul
      const ha = headArea(p.header, c, 28), gy = ha.y0 + ha.h * .44, gs = ha.h * .84;
      text(ctx, 'ELS.ID', cx, gy, { size: gs, weight: 800, fam: POP, ls: .02, maxW: p.w * (c.narrow ? .8 : .62),
        color: lin(ctx, 0, gy - gs * .4, 0, gy + gs * .45, [[0, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,.1)']]) });
      // laptop mengintip dari tepi kiri & kanan, di belakang foto
      const fa = footArea(p.footer, c), lw = laptopW(c, fa);
      if (c.heart) { // sudut bawah di samping bentuk hati masih kosong
        const s0 = p.slots[0], hw = Math.min(lw * 1.15, p.w * .32);
        laptop(ctx, p.x + hw * .1, s0.y + s0.h * .8, hw, .38, false, 11);
        laptop(ctx, p.x + p.w - hw * .08, s0.y + s0.h * .98, hw, -.42, true, 12);
      } else {
        laptop(ctx, p.x + lw * .1, fa.y0 + fa.h * .34, lw, .38, false, 11);
        laptop(ctx, p.x + p.w - lw * .08, fa.y0 + fa.h * .66, lw, -.42, true, 12);
      }
    },
    under(ctx, s) {
      if (cp && cp.single) {
        const d = igDims(s), x = s.x - d.sd, y = s.y - d.tb, w = s.w + d.sd * 2, h = s.h + d.tb + d.bb;
        shadowOn(ctx, 'rgba(110,30,0,.42)', 44, 18); ctx.fillStyle = '#ffffff'; rr(ctx, x, y, w, h, d.sd * .7); ctx.fill(); shadowOff(ctx);
        ctx.fillStyle = '#efefef'; ctx.fillRect(s.x - 2, s.y - 2, s.w + 4, s.h + 4);
        return;
      }
      const o = postPad(s);
      shadowOn(ctx, 'rgba(110,30,0,.38)', 30, 10); ctx.fillStyle = '#ffffff'; rr(ctx, s.x - o, s.y - o, s.w + o * 2, s.h + o * 2, 16 + o); ctx.fill(); shadowOff(ctx);
    },
    over(ctx, s) {
      if (cp && cp.single) {
        const d = igDims(s), ty = s.y - d.tb / 2, ir = d.tb * .3, ink = '#1c1c1e';
        elsIcon(ctx, s.x + ir + 2, ty, ir, '#ff7a18', '#ffffff');
        text(ctx, 'ELS.ID', s.x + ir * 2 + ir * .7, ty + 1, { size: d.tb * .34, weight: 700, fam: POP, color: ink, align: 'left' });
        ctx.fillStyle = '#4a4a4f';
        for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(s.x + s.w - d.tb * (.12 + k * .2), ty, d.tb * .045, 0, TAU); ctx.fill(); }
        const by = s.y + s.h + d.bb / 2, ic = d.bb * .2;
        heartSticker(ctx, s.x + ic * 1.1, by, ic * 2.3, '#ff3040');
        ctx.strokeStyle = ink; ctx.lineWidth = Math.max(2, ic * .2); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        igComment(ctx, s.x + ic * 4.2, by, ic * .95);
        igSend(ctx, s.x + ic * 7.1, by, ic * .95);
        igBookmark(ctx, s.x + s.w - ic * .9, by, ic);
        return;
      }
      const b = bmin(s), R = clamp(b * .045, 13, 26), x = s.x + R * 1.5, y = s.y + s.h - R * 1.5;
      shadowOn(ctx, 'rgba(0,0,0,.25)', R * .5, R * .12); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill(); shadowOff(ctx);
      heartSticker(ctx, x, y + R * .04, R * 1.05, '#ff3040');
    },
    stickers(ctx, s) {
      if (!s.shape) return;
      const R = clamp(bmin(s) * .06, 30, 60), x = s.x + s.w * .5, y = s.y + s.h + R * .4;
      shadowOn(ctx, 'rgba(110,30,0,.35)', R * .6, R * .15); ctx.fillStyle = '#ffffff'; rr(ctx, x - R * 2.4, y - R * .7, R * 4.8, R * 1.4, R * .7); ctx.fill(); shadowOff(ctx);
      heartSticker(ctx, x - R * 1.45, y + R * .02, R * 1.05, '#ff3040');
      text(ctx, 'ELS.ID', x + R * .45, y + R * .04, { size: R * .62, weight: 800, fam: POP, color: '#1c1c1e', maxW: R * 2.6 });
    },
    header(ctx, r, T) {
      const c = cp || fallbackInfo(r), n = r.w < 800, ha = headArea(r, c, 28), cx = r.x + r.w / 2;
      const r1 = ha.y0 + ha.h * .24, r1h = ha.h * .36, pad = r.w * (n ? .05 : .045);
      const lmw = r.w * (n ? .34 : .26), lb = logoBox(ctx, T, lmw, r1h * .78);
      brand(ctx, T, r.x + pad + lb.w / 2, r1, lmw, r1h * .78, { logoColor: '#fff', color: '#fff', fam: POP, weight: 800, ls: .04 });
      const room = r.w - pad * 2 - lb.w - r.w * .05;
      tapeBanner(ctx, T.hashtag || 'SENYUM DULU, YA!', r.x + r.w - pad, r1 + r1h * .04, Math.min(room, r.w * (n ? .56 : .42)), r1h * (n ? .95 : .9), -.04, 'r', 21 + r.x);
      text(ctx, (T.title || 'Photobooth').toUpperCase(), cx, ha.y0 + ha.h * .77, { size: ha.h * .38, weight: 800, fam: POP, color: '#fff', ls: .03, maxW: r.w * .86, shadow: 'rgba(140,40,0,.4)' });
    },
    footer(ctx, r, T) {
      const c = cp || fallbackInfo(r), fa = footArea(r, c), cx = r.x + r.w / 2, kk = c.narrow ? .62 : 1;
      const lw = c.heart ? 0 : laptopW(c, fa), maxW = Math.max(r.w * .48, r.w - lw * 1.55 - 30), big = fa.h > 300 ? 1.3 : 1;
      const s1 = Math.min(fa.h * .2, 46 * kk * big), s2 = Math.min(fa.h * .25, 60 * kk * big), s3 = Math.min(fa.h * .1, 22 * kk * big);
      const tot = s1 * 1.3 + s2 * 1.35 + s3 * 1.6; let y = fa.y0 + (fa.h - tot) / 2;
      text(ctx, 'Abadikan Momen Serumu', cx, y + s1 * .6, { size: s1, weight: 400, fam: POP, color: '#fff', maxW, shadow: 'rgba(120,30,0,.3)' });
      y += s1 * 1.3;
      text(ctx, 'Belanja Hemat di ELS.ID', cx, y + s2 * .62, { size: s2, weight: 'italic 800', fam: POP, color: '#fff', maxW, shadow: 'rgba(120,30,0,.35)' });
      y += s2 * 1.35;
      const small = T.hashtag ? T.date : [T.date, 'els.id'].join('  •  ');
      text(ctx, small, cx, y + s3 * .9, { size: s3, weight: 600, fam: POP, color: 'rgba(255,255,255,.88)', ls: .08, maxW });
    }
  };

  /* ================================================================
     2. PROMO ELS.ID — poster promo biru muda (teks promo dari admin)
     ================================================================ */
  let cq = null;
  const cardPad = s => clamp(bmin(s) * .022, 8, 20);
  const promoInfo = p => panelInfo(p, (s, single, heart) => {
    if (heart) return { t: 24, b: 24 };
    const o = cardPad(s); return { t: o, b: o };
  });
  const promoTitle = T => String(T.promoTitle || '').trim() || 'PROMO SPESIAL ELS.ID';
  const promoSub = T => String(T.promoSub || '').trim() || 'Diskon & Hadiah Menarik Setiap Hari!';
  const ORANGE = (ctx, y0, y1) => lin(ctx, 0, y0, 0, y1, [[0, '#ffb347'], [.5, '#ff7a18'], [1, '#e8480c']]);
  const BLUE = (ctx, y0, y1) => lin(ctx, 0, y0, 0, y1, [[0, '#4aa8ff'], [.55, '#1f6fff'], [1, '#0b3fbf']]);

  /* Garis diagonal warna-warni di sudut (sx,sy = arah ke dalam) */
  function corner(ctx, x, y, sx, sy, bands, k) {
    bands.forEach(([c1, c2, d0, d1]) => {
      const a = d0 * k, b = d1 * k;
      ctx.fillStyle = lin(ctx, x, y, x + sx * b, y + sy * b, [[0, c1], [1, c2]]);
      ctx.beginPath(); ctx.moveTo(x + sx * a, y); ctx.lineTo(x + sx * b, y); ctx.lineTo(x, y + sy * b); ctx.lineTo(x, y + sy * a); ctx.closePath(); ctx.fill();
    });
  }
  /* Logo + label kecil sebaris (ala "ELS.ID  YEAR END SALE 2026") */
  function logoRow(ctx, T, cx, cy, maxW, lh, label, color) {
    const lb = logoBox(ctx, T, maxW * .45, lh), gap = lh * .35;
    let fs = lh * .62; const lw0 = measure(ctx, label, fs, 800, POP, .04), room = maxW - lb.w - gap;
    if (lw0 > room) fs = fitSize(ctx, label, fs, 800, POP, room, .04);
    const lw = label ? measure(ctx, label, fs, 800, POP, .04) : 0, tot = lb.w + (label ? gap + lw : 0), x0 = cx - tot / 2;
    brand(ctx, T, x0 + lb.w / 2, cy, maxW * .45, lh, { logoColor: 'original', color: '#ff7a18', fam: POP, weight: 800 });
    if (label) text(ctx, label, x0 + lb.w + gap, cy - lb.h * .08, { size: fs, weight: 800, fam: POP, color: color || '#13224a', align: 'left', ls: .04 });
  }
  /* Kupon kuning + ikon tiket biru "%" */
  function coupon(ctx, str, cx, cy, maxW, h) {
    const wt = 'italic 700', icw = h * 1.25, pad = h * .55;
    let lines = [str], fs = fitSize(ctx, str, h * .44, wt, POP, maxW - icw - pad * 1.6);
    if (fs < h * .3 && str.indexOf(' ') > 0) { // terlalu kecil → 2 baris
      lines = split2(str); fs = Math.min(h * .34, ...lines.map(l => fitSize(ctx, l, h * .34, wt, POP, maxW - icw - pad * 1.6)));
    }
    const txw = Math.max(...lines.map(l => measure(ctx, l, fs, wt, POP)));
    const w = Math.min(maxW, txw + icw + pad * 1.6), x0 = cx - w / 2;
    shadowOn(ctx, 'rgba(200,130,0,.35)', h * .4, h * .12);
    ctx.fillStyle = lin(ctx, 0, cy - h / 2, 0, cy + h / 2, [[0, '#ffe766'], [.6, '#ffc928'], [1, '#ffb300']]);
    rr(ctx, x0, cy - h / 2, w, h, h / 2); ctx.fill(); shadowOff(ctx);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; rr(ctx, x0 + h * .3, cy - h * .42, w - h * .6, h * .2, h * .1); ctx.fill();
    // tiket biru miring
    const tw = h * 1.08, th = h * .74, tx = x0 + h * .62;
    ctx.save(); ctx.translate(tx, cy); ctx.rotate(-.3);
    shadowOn(ctx, 'rgba(10,40,120,.35)', h * .2, h * .06);
    ticketPath(ctx, -tw / 2, -th / 2, tw, th, th * .16); ctx.fillStyle = lin(ctx, 0, -th / 2, 0, th / 2, [[0, '#3b8cff'], [1, '#0a49d0']]); ctx.fill(); shadowOff(ctx);
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = Math.max(1, h * .03); ctx.setLineDash([h * .06, h * .06]);
    ctx.beginPath(); ctx.moveTo(-tw * .22, -th * .38); ctx.lineTo(-tw * .22, th * .38); ctx.stroke(); ctx.setLineDash([]);
    text(ctx, '%', tw * .1, th * .03, { size: th * .7, weight: 800, fam: POP, color: '#fff' });
    ctx.restore();
    lines.forEach((l, i) => text(ctx, l, x0 + icw + (w - icw - pad * .6) / 2, cy + h * .02 + (i - (lines.length - 1) / 2) * fs * 1.12, { size: fs, weight: wt, fam: POP, color: '#13224a' }));
  }

  /* Kartu langkah ala poster (Datang → Foto → Klaim → Belanja) untuk footer yang lega */
  function stepIcon(ctx, kind, x, y, u) {
    ctx.save(); ctx.strokeStyle = '#1663f2'; ctx.fillStyle = '#1663f2'; ctx.lineWidth = Math.max(2, u * .12); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (kind === 0) { // toko
      ctx.beginPath(); ctx.moveTo(x - u, y - u * .25); ctx.lineTo(x - u * .8, y - u * .9); ctx.lineTo(x + u * .8, y - u * .9); ctx.lineTo(x + u, y - u * .25); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - u * .8, y - u * .2); ctx.lineTo(x - u * .8, y + u * .9); ctx.lineTo(x + u * .8, y + u * .9); ctx.lineTo(x + u * .8, y - u * .2); ctx.stroke();
      ctx.strokeRect(x - u * .28, y + u * .3, u * .56, u * .6);
    } else if (kind === 1) { // kamera
      rr(ctx, x - u, y - u * .55, u * 2, u * 1.4, u * .25); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y + u * .13, u * .42, 0, TAU); ctx.stroke();
      ctx.fillRect(x - u * .45, y - u * .8, u * .5, u * .25);
    } else if (kind === 2) { // label diskon
      ctx.save(); ctx.translate(x, y); ctx.rotate(-.6);
      ctx.beginPath(); ctx.moveTo(-u * .5, -u * .95); ctx.lineTo(u * .5, -u * .95); ctx.lineTo(u * .5, u * .55); ctx.lineTo(0, u * 1.05); ctx.lineTo(-u * .5, u * .55); ctx.closePath();
      ctx.fillStyle = '#ffc928'; ctx.fill(); ctx.strokeStyle = '#e0a000'; ctx.stroke();
      text(ctx, '%', 0, -u * .1, { size: u * .9, weight: 800, fam: POP, color: '#13224a' });
      ctx.restore();
    } else { // troli
      ctx.beginPath(); ctx.moveTo(x - u * 1.05, y - u * .8); ctx.lineTo(x - u * .7, y - u * .8); ctx.lineTo(x - u * .4, y + u * .4); ctx.lineTo(x + u * .8, y + u * .4); ctx.lineTo(x + u, y - u * .45); ctx.lineTo(x - u * .6, y - u * .45); ctx.stroke();
      ctx.strokeStyle = '#ff6a00'; [x - u * .25, x + u * .6].forEach(xx => { ctx.beginPath(); ctx.arc(xx, y + u * .78, u * .17, 0, TAU); ctx.stroke(); });
    }
    ctx.restore();
  }
  function stepsCard(ctx, cx, y, w, h) {
    const x = cx - w / 2, L = [['Datang', 'ke ELS.ID'], ['Foto di', 'Photobooth'], ['Klaim', 'Promonya'], ['Belanja', 'Favoritmu']];
    shadowOn(ctx, 'rgba(30,80,170,.18)', 30, 8); ctx.fillStyle = 'rgba(255,255,255,.92)'; rr(ctx, x, y, w, h, h * .22); ctx.fill(); shadowOff(ctx);
    const cw = w / 4, u = h * .2, fs = Math.min(h * .17, 24);
    L.forEach((t, i) => {
      const x0 = x + cw * i, ix = x0 + cw * .17;
      if (i) { ctx.fillStyle = 'rgba(30,80,170,.15)'; ctx.fillRect(x0, y + h * .2, 2, h * .6); }
      stepIcon(ctx, i, ix, y + h / 2, u);
      text(ctx, t[0], x0 + cw * .63, y + h * .38, { size: fs, weight: 600, fam: POP, color: '#13224a', maxW: cw * .54 });
      text(ctx, t[1], x0 + cw * .63, y + h * .64, { size: fs, weight: 700, fam: POP, color: '#13224a', maxW: cw * .54 });
    });
  }

  const PROMO = {
    id: 'els-promo', name: 'Promo ELS.ID', cat: 'els', radius: 16, shapeBorder: '#ffffff',
    bg(ctx) {
      const W = TK.W, H = TK.H;
      ctx.fillStyle = lin(ctx, 0, 0, W * .3, H, [[0, '#f2f8ff'], [.45, '#e3efff'], [1, '#cfe2ff']]); ctx.fillRect(0, 0, W, H);
      const r = PB.rng(3301);
      for (let k = 0; k < 7; k++) glow(ctx, r() * W, r() * H, 180 + r() * 280, k % 2 ? '255,255,255' : '160,200,255', .55);
    },
    panel(ctx, p) {
      cq = promoInfo(p);
      const H = TK.H, k = clamp(p.w / 1200, .62, 1) * 1.25;
      ctx.beginPath(); ctx.rect(p.x, 0, p.w, H); ctx.clip();
      corner(ctx, p.x, 0, 1, 1, [['#1257e6', '#3a8dff', 0, 78], ['#ff9a2e', '#ff6a00', 94, 120]], k);
      corner(ctx, p.x + p.w, 0, -1, 1, [['#ffb000', '#ff7a18', 0, 62], ['#ffe14d', '#ffc300', 62, 104]], k);
      corner(ctx, p.x, H, 1, -1, [['#ff6a00', '#ff9a2e', 0, 84], ['#ffd23f', '#ffb000', 84, 116], ['#2f7bff', '#5aa2ff', 128, 142]], k);
      corner(ctx, p.x + p.w, H, -1, -1, [['#1257e6', '#2f7bff', 0, 70], ['#25c26e', '#5ee08f', 70, 112], ['#ffd23f', '#ffd23f', 122, 134]], k);
    },
    under(ctx, s) {
      const o = cardPad(s);
      shadowOn(ctx, 'rgba(30,80,170,.25)', 36, 12);
      ctx.fillStyle = lin(ctx, 0, s.y - o, 0, s.y + s.h + o, [[0, '#ffffff'], [1, '#f1f7ff']]);
      rr(ctx, s.x - o, s.y - o, s.w + o * 2, s.h + o * 2, 16 + o); ctx.fill(); shadowOff(ctx);
      ctx.strokeStyle = 'rgba(40,110,255,.14)'; ctx.lineWidth = 2; ctx.stroke();
    },
    stickers(ctx, s, i, L) {
      const b = bmin(s), R = clamp(b * .075, 28, 72), multi = L && L.shots > 1;
      if (s.shape) {
        burst(ctx, s.x + s.w * .9, s.y + s.h * .1, R, 14, lin(ctx, 0, s.y + s.h * .1 - R, 0, s.y + s.h * .1 + R, [[0, '#ff5a3c'], [1, '#e0201b']]), '#fff', .2);
        text(ctx, '%', s.x + s.w * .9, s.y + s.h * .1 + R * .04, { size: R * .95, weight: 800, fam: POP, color: '#fff' });
        return;
      }
      if (i === 0) {
        const x = s.x + s.w - R * .35, y = s.y + R * .35;
        shadowOn(ctx, 'rgba(160,20,0,.35)', R * .3, R * .1);
        burst(ctx, x, y, R, 14, lin(ctx, 0, y - R, 0, y + R, [[0, '#ff5a3c'], [1, '#e0201b']]), '#fff', .2); shadowOff(ctx);
        text(ctx, '%', x, y + R * .04, { size: R * .95, weight: 800, fam: POP, color: '#fff' });
      } else if (multi && i === L.shots - 1) {
        const fs = clamp(b * .045, 14, 34);
        ctx.save(); ctx.translate(s.x + fs * .4, s.y + s.h - fs * 1.4); ctx.rotate(-.06);
        shadowOn(ctx, 'rgba(160,20,0,.3)', fs * .5, fs * .15);
        const w = measure(ctx, 'HEMAT!', fs, 'italic 800', POP) + fs * 1.3;
        ctx.fillStyle = lin(ctx, 0, -fs * .8, 0, fs * .8, [[0, '#ff5a3c'], [1, '#e0201b']]); rr(ctx, 0, -fs * .8, w, fs * 1.6, fs * .8); ctx.fill(); shadowOff(ctx);
        text(ctx, 'HEMAT!', w / 2, fs * .04, { size: fs, weight: 'italic 800', fam: POP, color: '#fff' });
        ctx.restore();
      }
    },
    header(ctx, r, T) {
      const c = cq || fallbackInfo(r), ha = headArea(r, c, 30), cx = r.x + r.w / 2, n = r.w < 800;
      const title = promoTitle(T), sub = promoSub(T);
      if (ha.h < 125) { // ringkas (4-cut strip): logo + judul promo, lalu kupon
        logoRow(ctx, T, cx, ha.y0 + ha.h * .28, r.w * .74, ha.h * .28, title, '#f26a0c');
        coupon(ctx, sub, cx, ha.y0 + ha.h * .75, r.w * .84, ha.h * .4);
        return;
      }
      logoRow(ctx, T, cx, ha.y0 + ha.h * .13, r.w * (n ? .9 : .7), ha.h * .16, (T.title || 'Photobooth').toUpperCase());
      const hy = ha.y0 + ha.h * .47, want = ha.h * .33;
      let lines = [title], hs = fitSize(ctx, title, want, 'italic 800', POP, r.w * .88);
      if (hs < want * .55 && title.indexOf(' ') > 0) { lines = split2(title); hs = Math.min(want * .56, ...lines.map(l => fitSize(ctx, l, want * .56, 'italic 800', POP, r.w * .88))); }
      lines.forEach((l, i) => {
        const y = hy + (i - (lines.length - 1) / 2) * hs * 1.02;
        text(ctx, l, cx, y, { size: hs, weight: 'italic 800', fam: POP, color: '#fff', stroke: '#ffffff', strokeW: hs * .16, shadow: 'rgba(200,80,10,.35)' });
        text(ctx, l, cx, y, { size: hs, weight: 'italic 800', fam: POP, color: ORANGE(ctx, y - hs * .5, y + hs * .5) });
      });
      coupon(ctx, sub, cx, ha.y0 + ha.h * .84, r.w * (n ? .94 : .9), ha.h * .27);
    },
    footer(ctx, r, T) {
      const c = cq || fallbackInfo(r), fa = footArea(r, c), cx = r.x + r.w / 2, kk = c.narrow ? .6 : 1;
      const steps = !c.narrow && fa.h > 380, sh = steps ? Math.min(150, fa.h * .3) : 0, big = fa.h > 300 ? 1.2 : 1;
      const rest = fa.h - (steps ? sh * 1.25 : 0);
      const s1 = Math.min(rest * .16, 36 * kk * big), ph = Math.min(rest * .38, 96 * kk * big), s3 = Math.min(rest * .085, 20 * kk * big);
      const tot = (steps ? sh * 1.25 : 0) + s1 * 1.55 + ph + s3 * 2.1; let y = fa.y0 + (fa.h - tot) / 2;
      if (steps) { stepsCard(ctx, cx, y, r.w * .86, sh); y += sh * 1.25; }
      text(ctx, 'Cari Laptop & Kebutuhan IT Lainnya?', cx, y + s1 * .6, { size: s1, weight: 'italic 700', fam: POP, color: '#13224a', maxW: r.w * .84 });
      y += s1 * 1.55;
      const str = 'Ke ELS Dulu Aja!', fs = fitSize(ctx, str, ph * .5, 'italic 800', POP, r.w * .74 - ph);
      const pw = measure(ctx, str, fs, 'italic 800', POP) + ph * 1.1, py = y + ph / 2;
      shadowOn(ctx, 'rgba(10,50,170,.4)', ph * .35, ph * .12);
      ctx.fillStyle = lin(ctx, 0, y, 0, y + ph, [[0, '#3a8dff'], [.55, '#1663f2'], [1, '#0a3fbf']]); rr(ctx, cx - pw / 2, y, pw, ph, ph / 2); ctx.fill(); shadowOff(ctx);
      ctx.fillStyle = lin(ctx, 0, y, 0, y + ph * .45, [[0, 'rgba(255,255,255,.28)'], [1, 'rgba(255,255,255,0)']]); rr(ctx, cx - pw / 2 + ph * .25, y + ph * .06, pw - ph * .5, ph * .4, ph * .2); ctx.fill();
      text(ctx, str, cx, py + ph * .03, { size: fs, weight: 'italic 800', fam: POP, color: '#fff' });
      y += ph + s3 * .5;
      text(ctx, [T.date, T.hashtag].filter(Boolean).join('   •   '), cx, y + s3 * .9, { size: s3, weight: 600, fam: POP, color: '#3d5285', ls: .06, maxW: r.w * .7 });
    }
  };

  PB.THEMES.push(safe(POST), safe(PROMO));
})();
