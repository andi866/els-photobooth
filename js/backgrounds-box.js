/* Latar "Photo Box" — seolah berdiri di dalam bilik foto berwarna (dinding belakang, dua sisi, langit-langit, lantai).
   Canvas 2D murni. Perspektif menyesuaikan ukuran foto (tegak maupun mendatar). */
(function () {
  const PB = window.PB;
  if (!PB || !PB.BACKGROUNDS) return;
  const TAU = Math.PI * 2;
  const rng = s => (PB.rng ? PB.rng(s) : Math.random);

  /* warna hex → [r,g,b]; mix ke putih/hitam */
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const shade = (c, k) => { const [r, g, b] = hex(c), f = v => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)); return `rgb(${f(r)},${f(g)},${f(b)})`; };
  const rgba = (c, a) => { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; };

  function poly(ctx, pts, fill) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
  function grain(ctx, w, h, seed, a) { const r = rng(seed), n = Math.round(w * h / 420), k = Math.max(1, w / 900); for (let i = 0; i < n; i++) { ctx.fillStyle = r() > .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; ctx.fillRect(r() * w, r() * h, 1.3 * k, 1.3 * k); } }

  /* lantai: 'kayu' papan terang, 'karpet' polos lembut, 'sama' warna dinding lebih terang, 'kotak' ubin catur */
  function floor(ctx, w, h, q, wall, kind) {
    const [bl, br, fr, fl] = q; // kiri-belakang, kanan-belakang, kanan-depan, kiri-depan
    ctx.save(); poly(ctx, q, '#000'); ctx.clip();
    const base = { kayu: '#d9bf98', karpet: '#cdbba5', gelap: '#3a332e', kotak: '#d9bf98' }[kind];
    const g = ctx.createLinearGradient(0, bl[1], 0, h);
    if (base) { g.addColorStop(0, shade(base, -.12)); g.addColorStop(1, shade(base, .1)); }
    else { g.addColorStop(0, shade(wall, .05)); g.addColorStop(1, shade(wall, .35)); } // 'sama': lantai senada dinding
    ctx.fillStyle = g; ctx.fillRect(0, bl[1], w, h - bl[1]);
    const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    if (kind === 'kayu') { // papan memanjang ke belakang
      const n = 9, r = rng(7);
      for (let i = 0; i <= n; i++) { const a = lerp(bl, br, i / n), b = lerp(fl, fr, i / n); ctx.strokeStyle = 'rgba(120,85,50,.28)'; ctx.lineWidth = Math.max(1, w / 700); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const t = (i + .5) / n, d = .15 + r() * .75, a = lerp(lerp(bl, br, t - .5 / n), lerp(fl, fr, t - .5 / n), d), b = lerp(lerp(bl, br, t + .5 / n), lerp(fl, fr, t + .5 / n), d); ctx.strokeStyle = 'rgba(120,85,50,.2)'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    } else if (kind === 'kotak') { // ubin catur perspektif
      const n = 8, m = 6;
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
        const f = t => Math.pow(t, 1.5), p = (u, v) => lerp(lerp(bl, br, u), lerp(fl, fr, u), f(v));
        if ((i + j) % 2) poly(ctx, [p(i / n, j / m), p((i + 1) / n, j / m), p((i + 1) / n, (j + 1) / m), p(i / n, (j + 1) / m)], 'rgba(30,30,30,.78)');
        else poly(ctx, [p(i / n, j / m), p((i + 1) / n, j / m), p((i + 1) / n, (j + 1) / m), p(i / n, (j + 1) / m)], 'rgba(250,248,244,.92)');
      }
    }
    // bayangan kontak di dekat dinding belakang
    const s = ctx.createLinearGradient(0, bl[1], 0, bl[1] + (h - bl[1]) * .35); s.addColorStop(0, 'rgba(0,0,0,.28)'); s.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = s; ctx.fillRect(0, bl[1], w, h - bl[1]);
    ctx.restore();
  }

  function box(ctx, w, h, c) {
    const wall = c.wall, land = w > h;
    // dinding belakang: proporsi seperti bilik foto sungguhan (lebih lebar bila foto mendatar)
    const bw = w * (land ? .5 : .56), bh = h * (land ? .6 : .62), bx0 = (w - bw) / 2, by0 = h * (land ? .1 : .09), bx1 = bx0 + bw, by1 = by0 + bh;
    const BL = [bx0, by1], BR = [bx1, by1], TL = [bx0, by0], TR = [bx1, by0];
    const side = c.side || wall, ceil = c.ceil || wall;
    // langit-langit
    poly(ctx, [[0, 0], [w, 0], TR, TL], (() => { const g = ctx.createLinearGradient(0, 0, 0, by0); g.addColorStop(0, shade(ceil, -.5)); g.addColorStop(1, shade(ceil, -.18)); return g; })());
    // dinding samping (lebih gelap ke arah depan)
    const sideFill = (x0, x1) => { const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, shade(side, -.42)); g.addColorStop(1, shade(side, -.08)); return g; };
    poly(ctx, [[0, 0], TL, BL, [0, h]], sideFill(0, bx0));
    poly(ctx, [[w, 0], TR, BR, [w, h]], sideFill(w, bx1));
    // lantai
    floor(ctx, w, h, [BL, BR, [w, h], [0, h]], wall, c.floor || 'sama');
    // dinding belakang + cahaya lembut di tengah
    poly(ctx, [TL, TR, BR, BL], wall);
    ctx.save(); poly(ctx, [TL, TR, BR, BL], 'rgba(0,0,0,0)'); ctx.clip();
    const lg = ctx.createRadialGradient(w / 2, by0 + bh * .38, 0, w / 2, by0 + bh * .38, Math.max(bw, bh) * .75);
    lg.addColorStop(0, 'rgba(255,255,255,' + (c.glow == null ? .22 : c.glow) + ')'); lg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = lg; ctx.fillRect(bx0, by0, bw, bh);
    const bot = ctx.createLinearGradient(0, by1 - bh * .25, 0, by1); bot.addColorStop(0, 'rgba(0,0,0,0)'); bot.addColorStop(1, 'rgba(0,0,0,.16)'); ctx.fillStyle = bot; ctx.fillRect(bx0, by0, bw, bh);
    ctx.restore();
    // sudut ruangan: garis lembut (ambient occlusion)
    const k = Math.max(1, w / 260);
    const edge = (a, b, al) => { ctx.strokeStyle = `rgba(0,0,0,${al})`; ctx.lineWidth = k * 2.2; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.strokeStyle = `rgba(255,255,255,${al * .35})`; ctx.lineWidth = k * .6; ctx.stroke(); };
    edge(TL, TR, .22); edge(TL, BL, .16); edge(TR, BR, .16); edge(BL, BR, .2);
    edge([0, 0], TL, .1); edge([w, 0], TR, .1); edge(BL, [0, h], .12); edge(BR, [w, h], .12);
    // lampu sorot (softbox) dari depan → sedikit terang menyeluruh + vinyet tipis
    const fg = ctx.createRadialGradient(w / 2, h * .45, 0, w / 2, h * .45, Math.hypot(w, h) * .62); fg.addColorStop(0, 'rgba(255,255,255,0)'); fg.addColorStop(.65, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,.22)'); ctx.fillStyle = fg; ctx.fillRect(0, 0, w, h);
    if (c.deco) c.deco(ctx, w, h, { bx0, by0, bx1, by1, bw, bh });
    grain(ctx, w, h, wall.length * 13 + (c.floor || '').length, .018);
  }

  /* hiasan opsional di dinding belakang */
  const decoLogo = col => (ctx, w, h, b) => { // tulisan kecil ELS PHOTO BOX
    const fs = Math.max(10, b.bw * .055); ctx.save(); ctx.font = `700 ${fs}px Poppins, sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = col; ctx.globalAlpha = .55;
    ctx.fillText('ELS PHOTO BOX', w / 2, b.by0 + fs * 1.8); ctx.restore();
  };
  const decoStripe = col => (ctx, w, h, b) => { ctx.save(); ctx.beginPath(); ctx.rect(b.bx0, b.by0, b.bw, b.bh); ctx.clip(); ctx.fillStyle = col; const n = 9; for (let i = 0; i < n; i += 2) ctx.fillRect(b.bx0 + i * b.bw / n, b.by0, b.bw / n, b.bh); ctx.restore(); };
  const decoNeon = col => (ctx, w, h, b) => { // lingkaran neon di belakang kepala
    const cx = w / 2, cy = b.by0 + b.bh * .3, r = b.bw * .28; ctx.save();
    ctx.strokeStyle = rgba(col, .35); ctx.lineWidth = Math.max(4, w / 60); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = rgba(col, .95); ctx.lineWidth = Math.max(2, w / 200); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(1, w / 500); ctx.stroke(); ctx.restore();
  };
  const decoDots = col => (ctx, w, h, b) => { ctx.save(); ctx.beginPath(); ctx.rect(b.bx0, b.by0, b.bw, b.bh); ctx.clip(); ctx.fillStyle = col; const st = b.bw / 7; let row = 0; for (let y = b.by0 + st / 2; y < b.by1 + st; y += st, row++) for (let x = b.bx0 + (row % 2 ? st : st / 2); x < b.bx1 + st; x += st) { ctx.beginPath(); ctx.arc(x, y, st * .18, 0, TAU); ctx.fill(); } ctx.restore(); };

  const B = (id, name, opt) => ({ id, name, cat: 'box', draw(ctx, w, h) { box(ctx, w, h, opt); } });
  const list = [
    B('box-biru', 'Box Biru', { wall: '#2f4d93', floor: 'kayu' }),
    B('box-navy', 'Box Navy', { wall: '#1f2f5c', floor: 'kayu', glow: .16 }),
    B('box-merah', 'Box Merah', { wall: '#b3242e', floor: 'kayu' }),
    B('box-maroon', 'Box Maroon', { wall: '#6e1a2a', floor: 'karpet', glow: .18 }),
    B('box-cream', 'Box Cream', { wall: '#eadcc3', floor: 'kayu', glow: .3 }),
    B('box-putih', 'Box Putih', { wall: '#f1f0ed', floor: 'sama', glow: .35 }),
    B('box-coklat', 'Box Coklat', { wall: '#7a5236', floor: 'kayu' }),
    B('box-mocha', 'Box Mocha', { wall: '#a9836a', floor: 'karpet' }),
    B('box-pink', 'Box Pink', { wall: '#f3a7bf', floor: 'sama', glow: .28 }),
    B('box-sage', 'Box Sage', { wall: '#93a98a', floor: 'kayu' }),
    B('box-kuning', 'Box Kuning', { wall: '#f2c84b', floor: 'sama' }),
    B('box-ungu', 'Box Ungu', { wall: '#6d4fb0', floor: 'karpet' }),
    B('box-lilac', 'Box Lilac', { wall: '#c4b1e6', floor: 'sama', glow: .3 }),
    B('box-tosca', 'Box Tosca', { wall: '#2a9d8f', floor: 'kayu' }),
    B('box-oranye', 'Box Oranye ELS', { wall: '#f07a2a', floor: 'kayu', deco: decoLogo('#ffffff') }),
    B('box-abu', 'Box Abu', { wall: '#8b9099', floor: 'sama' }),
    B('box-hitam', 'Box Hitam', { wall: '#26262b', floor: 'gelap', glow: .1 }),
    B('box-hijau', 'Box Hijau Botol', { wall: '#1f5a44', floor: 'kayu', glow: .16 }),
    B('box-babyblue', 'Box Baby Blue', { wall: '#a9cdeb', floor: 'sama', glow: .3 }),
    B('box-retro', 'Box Retro Catur', { wall: '#e9c46a', floor: 'kotak' }),
    B('box-garis', 'Box Garis Candy', { wall: '#ffd6e3', floor: 'sama', deco: decoStripe('rgba(255,255,255,.55)') }),
    B('box-polka', 'Box Polkadot', { wall: '#2f4d93', floor: 'kayu', deco: decoDots('rgba(255,255,255,.55)') }),
    B('box-neon-pink', 'Box Neon Pink', { wall: '#1b1424', floor: 'gelap', glow: .06, deco: decoNeon('#ff4fa3') }),
    B('box-neon-biru', 'Box Neon Biru', { wall: '#111a2a', floor: 'gelap', glow: .06, deco: decoNeon('#3ad0ff') })
  ];
  list.forEach(b => PB.BACKGROUNDS.push(b));
})();
