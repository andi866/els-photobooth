/* Pembuat GIF animasi ringan (tanpa pustaka luar)
 * - Palet global 255 warna (median cut, histogram RGB565) + 1 indeks transparan
 * - Piksel yang sama dengan bingkai sebelumnya dibuat transparan → file jauh lebih kecil
 * - Encoder LZW standar GIF89a, berulang terus (NETSCAPE2.0)
 * PB.encodeGif(frames:Canvas[], { delay: ms, seq: [index bingkai], onProg }) → Promise<Blob image/gif> */
(function () {
  const TRANS = 255;

  function histogram(datas) {
    const h = new Uint32Array(65536);
    datas.forEach(d => {
      for (let i = 0; i < d.length; i += 4) h[((d[i] >> 3) << 11) | ((d[i + 1] >> 2) << 5) | (d[i + 2] >> 3)]++;
    });
    return h;
  }
  const r5 = k => ((k >> 11) & 31) * 8 + 4, g6 = k => ((k >> 5) & 63) * 4 + 2, b5 = k => (k & 31) * 8 + 4;

  /* median cut: bagi kotak warna terbesar (rentang × jumlah piksel) di median berbobot */
  function medianCut(h, n) {
    const keys = []; for (let k = 0; k < 65536; k++) if (h[k]) keys.push(k);
    const box = ks => {
      let rn = 255, rx = 0, gn = 255, gx = 0, bn = 255, bx = 0, cnt = 0;
      ks.forEach(k => { const r = r5(k), g = g6(k), b = b5(k); if (r < rn) rn = r; if (r > rx) rx = r; if (g < gn) gn = g; if (g > gx) gx = g; if (b < bn) bn = b; if (b > bx) bx = b; cnt += h[k]; });
      const rr = rx - rn, gr = (gx - gn) * 1.2, br = (bx - bn) * .8; // mata lebih peka pada hijau
      const ch = rr >= gr && rr >= br ? 0 : gr >= br ? 1 : 2;
      return { ks, cnt, ch, score: Math.max(rr, gr, br) * Math.sqrt(cnt) };
    };
    let boxes = [box(keys)];
    while (boxes.length < n) {
      let bi = -1, bs = 0;
      boxes.forEach((b, i) => { if (b.ks.length > 1 && b.score > bs) { bs = b.score; bi = i; } });
      if (bi < 0) break;
      const b = boxes[bi], f = b.ch === 0 ? r5 : b.ch === 1 ? g6 : b5;
      b.ks.sort((x, y) => f(x) - f(y));
      // titik potong = median berbobot; bila warna dominan ada di ujung, pisahkan warna itu sendiri
      let acc = 0, cut = b.ks.length - 1; const half = b.cnt / 2;
      for (let i = 0; i < b.ks.length - 1; i++) { acc += h[b.ks[i]]; if (acc >= half) { cut = i + 1; break; } }
      boxes.splice(bi, 1, box(b.ks.slice(0, cut)), box(b.ks.slice(cut)));
    }
    return boxes.map(b => {
      let r = 0, g = 0, bl = 0, c = 0;
      b.ks.forEach(k => { const w = h[k]; r += r5(k) * w; g += g6(k) * w; bl += b5(k) * w; c += w; });
      return [Math.round(r / c), Math.round(g / c), Math.round(bl / c)];
    });
  }

  function lzw(px, out) {
    const MIN = 8, CLEAR = 256, EOI = 257;
    const codes = new Int16Array(1 << 20), gen = new Uint16Array(1 << 20);
    let g = 1, next = EOI + 1, size = MIN + 1, cur = 0, bits = 0;
    const buf = [];
    const emit = c => {
      cur |= c << bits; bits += size;
      while (bits >= 8) { buf.push(cur & 255); cur >>>= 8; bits -= 8; }
      if (c === CLEAR) { size = MIN + 1; next = EOI + 1; g++; if (g > 65000) { gen.fill(0); g = 1; } }
      else if (next > (1 << size) - 1 && size < 12) size++;
    };
    emit(CLEAR);
    let prefix = px[0];
    for (let i = 1; i < px.length; i++) {
      const k = px[i], key = (prefix << 8) | k;
      if (gen[key] === g) { prefix = codes[key]; continue; }
      emit(prefix);
      if (next < 4096) { codes[key] = next++; gen[key] = g; } else emit(CLEAR);
      prefix = k;
    }
    emit(prefix); emit(EOI);
    if (bits > 0) buf.push(cur & 255);
    out.push(MIN);
    for (let i = 0; i < buf.length; i += 255) { const n = Math.min(255, buf.length - i); out.push(n); for (let j = 0; j < n; j++) out.push(buf[i + j]); }
    out.push(0);
  }

  async function encodeGif(frames, opt) {
    opt = opt || {};
    const w = frames[0].width, h = frames[0].height, prog = opt.onProg || (() => {});
    const seq = opt.seq || frames.map((_, i) => i), delay = Math.round((opt.delay || 125) / 10);
    const tick = () => new Promise(r => setTimeout(r, 0));
    const datas = frames.map(f => {
      let c = f;
      if (f.width !== w || f.height !== h || !f.getContext) { c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(f, 0, 0, w, h); }
      return c.getContext('2d').getImageData(0, 0, w, h).data;
    });
    await tick();
    const pal = medianCut(histogram(datas), 255);
    while (pal.length < 256) pal.push([0, 0, 0]);
    // tabel cepat RGB565 → indeks palet terdekat (dihitung saat dibutuhkan)
    const lut = new Int16Array(65536).fill(-1);
    const near = k => {
      const r = r5(k), g = g6(k), b = b5(k); let bi = 0, bd = Infinity;
      for (let i = 0; i < 255; i++) { const p = pal[i], d = (p[0] - r) * (p[0] - r) * 3 + (p[1] - g) * (p[1] - g) * 4 + (p[2] - b) * (p[2] - b) * 2; if (d < bd) { bd = d; bi = i; } }
      return (lut[k] = bi);
    };
    const idx = datas.map(d => {
      const a = new Uint8Array(w * h);
      for (let i = 0, j = 0; j < a.length; i += 4, j++) { const k = ((d[i] >> 3) << 11) | ((d[i + 1] >> 2) << 5) | (d[i + 2] >> 3); const v = lut[k]; a[j] = v < 0 ? near(k) : v; }
      return a;
    });
    await tick(); prog(.15);

    const out = [];
    const str = s => { for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i)); };
    const u16 = v => { out.push(v & 255, (v >> 8) & 255); };
    str('GIF89a'); u16(w); u16(h); out.push(0xF7, 0, 0);
    pal.forEach(p => out.push(p[0], p[1], p[2]));
    out.push(0x21, 0xFF, 11); str('NETSCAPE2.0'); out.push(3, 1, 0, 0, 0);
    // warna yang hampir sama (derau kamera) dianggap tidak berubah → file kecil & gambar tidak "berpasir"
    const close = new Uint8Array(256 * 256), TH = opt.tolerance == null ? 10 : opt.tolerance;
    for (let i = 0; i < 255; i++) for (let j = 0; j < 255; j++) { const p = pal[i], q = pal[j]; close[i * 256 + j] = Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) <= TH ? 1 : 0; }
    let prev = null;
    for (let s = 0; s < seq.length; s++) {
      const cur = idx[seq[s]];
      let px = cur;
      if (prev) {
        px = new Uint8Array(cur.length);
        for (let i = 0; i < cur.length; i++) { const c = cur[i], p = prev[i]; if (close[c * 256 + p]) px[i] = TRANS; else { px[i] = c; prev[i] = c; } }
      } else prev = cur.slice();
      const d = Array.isArray(opt.delays) && opt.delays[s] ? Math.round(opt.delays[s] / 10) : delay; // ms → 1/100 dtk
      out.push(0x21, 0xF9, 4, (1 << 2) | (prev ? 1 : 0)); u16(d); out.push(TRANS, 0);
      out.push(0x2C); u16(0); u16(0); u16(w); u16(h); out.push(0);
      lzw(px, out);
      prog(.15 + .85 * (s + 1) / seq.length);
      await tick();
    }
    out.push(0x3B);
    return new Blob([new Uint8Array(out)], { type: 'image/gif' });
  }

  window.PB = window.PB || {};
  PB.encodeGif = encodeGif;
})();
