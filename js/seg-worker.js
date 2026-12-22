/* Worker masker latar (MediaPipe Image Segmenter) — berjalan di thread terpisah agar editor tidak macet.
 * Masuk : { type:'init', base, model, helper } | { type:'mask', id, bitmap(gw×gh), maskMode }
 * Keluar: { type:'ready' } | { type:'error', msg } | { type:'mask', id, w, h, alpha:Uint8Array } | { type:'fail', id, msg } */
let seg = null, helper = null, multi = false;

async function init(d) {
  try {
    const mp = await import(`${d.base}/vision_bundle.mjs`);
    const fileset = await mp.FilesetResolver.forVisionTasks(`${d.base}/wasm`);
    const make = (model, delegate) => mp.ImageSegmenter.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: model, delegate }, runningMode: 'IMAGE', outputCategoryMask: false, outputConfidenceMasks: true
    });
    const tryBoth = async model => { try { return await make(model, 'GPU'); } catch (e) { return make(model, 'CPU'); } };
    try { seg = await tryBoth(d.multi); multi = true; } catch (e) { seg = await tryBoth(d.model); multi = false; }
    if (multi) { try { helper = await tryBoth(d.model); } catch (e) { helper = null; } }
    const warm = new ImageData(64, 64); try { seg.segment(warm, () => {}); if (helper) helper.segment(warm, () => {}); } catch (e) { /* */ }
    postMessage({ type: 'ready', multi });
  } catch (e) { postMessage({ type: 'error', msg: String(e && e.message || e) }); }
}

function boxFilter(src, w, h, r) {
  const W1 = w + 1, I = new Float64Array(W1 * (h + 1));
  for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += src[y * w + x]; I[(y + 1) * W1 + x + 1] = I[y * W1 + x + 1] + row; } }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
      out[y * w + x] = (I[y1 * W1 + x1] - I[y0 * W1 + x1] - I[y1 * W1 + x0] + I[y0 * W1 + x0]) / ((y1 - y0) * (x1 - x0));
    }
  }
  return out;
}
/* Guided filter berwarna (He et al.): tepi masker mengikuti tepi asli foto walau warna latar & baju mirip terangnya */
function guidedColor(R, G, B, p, w, h, r, eps) {
  const n = w * h, bf = a => boxFilter(a, w, h, r), mul = (a, b) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = a[i] * b[i]; return o; };
  const mR = bf(R), mG = bf(G), mB = bf(B), mp = bf(p);
  const mRp = bf(mul(R, p)), mGp = bf(mul(G, p)), mBp = bf(mul(B, p));
  const vRR = bf(mul(R, R)), vRG = bf(mul(R, G)), vRB = bf(mul(R, B)), vGG = bf(mul(G, G)), vGB = bf(mul(G, B)), vBB = bf(mul(B, B));
  const aR = new Float32Array(n), aG = new Float32Array(n), aB = new Float32Array(n), b = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const cR = mRp[i] - mR[i] * mp[i], cG = mGp[i] - mG[i] * mp[i], cB = mBp[i] - mB[i] * mp[i];
    const rr = vRR[i] - mR[i] * mR[i] + eps, rg = vRG[i] - mR[i] * mG[i], rb = vRB[i] - mR[i] * mB[i];
    const gg = vGG[i] - mG[i] * mG[i] + eps, gb = vGB[i] - mG[i] * mB[i], bb = vBB[i] - mB[i] * mB[i] + eps;
    // invers matriks 3×3 simetris
    const i00 = gg * bb - gb * gb, i01 = gb * rb - rg * bb, i02 = rg * gb - gg * rb;
    const i11 = rr * bb - rb * rb, i12 = rb * rg - rr * gb, i22 = rr * gg - rg * rg;
    const det = rr * i00 + rg * i01 + rb * i02 || 1e-9;
    aR[i] = (cR * i00 + cG * i01 + cB * i02) / det;
    aG[i] = (cR * i01 + cG * i11 + cB * i12) / det;
    aB[i] = (cR * i02 + cG * i12 + cB * i22) / det;
    b[i] = mp[i] - aR[i] * mR[i] - aG[i] * mG[i] - aB[i] * mB[i];
  }
  const maR = bf(aR), maG = bf(aG), maB = bf(aB), mb = bf(b), q = new Float32Array(n);
  for (let i = 0; i < n; i++) q[i] = maR[i] * R[i] + maG[i] * G[i] + maB[i] * B[i] + mb[i];
  return q;
}
function dilate(src, w, h, r) {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let k = Math.max(0, x - r), e = Math.min(w - 1, x + r); k <= e; k++) { const v = src[y * w + k]; if (v > m) m = v; } tmp[y * w + x] = m; }
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { let m = 0; for (let k = Math.max(0, y - r), e = Math.min(h - 1, y + r); k <= e; k++) { const v = tmp[k * w + x]; if (v > m) m = v; } out[y * w + x] = m; }
  return out;
}
/* k-means kecil untuk model warna (RGB 0..255) */
function kmeans(pts, k, it) {
  const n = pts.length / 3; if (n < k) return null;
  const c = new Float32Array(k * 3);
  for (let j = 0; j < k; j++) { const i = Math.floor((j + .5) * n / k) * 3; c[j * 3] = pts[i]; c[j * 3 + 1] = pts[i + 1]; c[j * 3 + 2] = pts[i + 2]; }
  const sum = new Float64Array(k * 4);
  for (let t = 0; t < it; t++) {
    sum.fill(0);
    for (let i = 0; i < n; i++) { const r = pts[i * 3], g = pts[i * 3 + 1], b = pts[i * 3 + 2]; let bj = 0, bd = 1e9; for (let j = 0; j < k; j++) { const dr = r - c[j * 3], dg = g - c[j * 3 + 1], db = b - c[j * 3 + 2], dd = dr * dr + dg * dg + db * db; if (dd < bd) { bd = dd; bj = j; } } sum[bj * 4] += r; sum[bj * 4 + 1] += g; sum[bj * 4 + 2] += b; sum[bj * 4 + 3]++; }
    for (let j = 0; j < k; j++) if (sum[j * 4 + 3]) { c[j * 3] = sum[j * 4] / sum[j * 4 + 3]; c[j * 3 + 1] = sum[j * 4 + 1] / sum[j * 4 + 3]; c[j * 3 + 2] = sum[j * 4 + 2] / sum[j * 4 + 3]; }
  }
  return c;
}
function nearest(c, r, g, b) { let bd = 1e9; for (let j = 0; j < c.length; j += 3) { const dr = r - c[j], dg = g - c[j + 1], db = b - c[j + 2], dd = dr * dr + dg * dg + db * db; if (dd < bd) bd = dd; } return bd; }
/* Celah di antara tangan & badan sering "tertutup" karena model hanya 256 px.
   Jalankan model lagi per petak (2×2) di sekitar orang → resolusi efektif 2×; bagian yang menurut petak adalah latar
   hanya dibuka bila warnanya memang mirip latar di sekitarnya (baju/hijab yang mirip dinding tidak ikut terpotong). */
function refineGaps(A, oc, small, o) {
  const w = A.w, h = A.h, a = A.a;
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[y * w + x] > .5) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (y1 < 0) return;
  const mx = (x1 - x0) * .06, my = (y1 - y0) * .06;
  x0 = Math.max(0, Math.floor(x0 - mx)); x1 = Math.min(w - 1, Math.ceil(x1 + mx)); y0 = Math.max(0, Math.floor(y0 - my)); y1 = Math.min(h - 1, Math.ceil(y1 + my));
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1; if (bw < 24 || bh < 24) return;
  const T = new Float32Array(w * h), Wt = new Float32Array(w * h), sx = oc.width / w, sy = oc.height / h;
  const nx = 2, ny = 2, ov = .22, tw = bw / (nx - (nx - 1) * ov), th = bh / (ny - (ny - 1) * ov);
  for (let ty = 0; ty < ny; ty++) for (let tx = 0; tx < nx; tx++) {
    const cx0 = Math.round(x0 + tx * tw * (1 - ov)), cy0 = Math.round(y0 + ty * th * (1 - ov)), cw = Math.min(w - cx0, Math.round(tw)), ch = Math.min(h - cy0, Math.round(th));
    if (cw < 8 || ch < 8) continue;
    const k = Math.min(1, 512 / Math.max(cw * sx, ch * sy)), TW = Math.max(16, Math.round(cw * sx * k)), TH = Math.max(16, Math.round(ch * sy * k));
    const tc = new OffscreenCanvas(TW, TH), tcx = tc.getContext('2d', { willReadFrequently: true });
    tcx.imageSmoothingQuality = 'high'; tcx.drawImage(oc, cx0 * sx, cy0 * sy, cw * sx, ch * sy, 0, 0, TW, TH);
    let R = null; try { R = run(seg, tcx.getImageData(0, 0, TW, TH), false, 'normal'); } catch (e) { R = null; }
    if (!R) continue;
    const Rs = resize(R.a, R.w, R.h, cw, ch);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const ex = Math.min(x + 1, cw - x) / (cw * .12), ey = Math.min(y + 1, ch - y) / (ch * .12), wt = Math.max(.02, Math.min(1, ex) * Math.min(1, ey)); // tepi petak ditipiskan
      const i = (cy0 + y) * w + cx0 + x; T[i] += Rs[y * cw + x] * wt; Wt[i] += wt;
    }
  }
  // model warna latar (cincin di luar orang) & orang (yakin di kedua model)
  const px = small.data, bgS = [], fgS = [], near = dilate(a, w, h, Math.max(4, Math.round(Math.max(w, h) * .1)));
  const step = Math.max(1, Math.round(Math.sqrt(w * h / 6000)));
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
    const i = y * w + x, t = Wt[i] ? T[i] / Wt[i] : a[i];
    if (a[i] < .15 && near[i] > .5) bgS.push(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]);
    else if (a[i] > (o.fgMin || .7) && t > (o.fgMin || .7)) fgS.push(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]);
  }
  const cb = kmeans(Float32Array.from(bgS), 5, 7), cf = kmeans(Float32Array.from(fgS), o.fgK || 10, 7);
  if (!cb || !cf) return;
  const a0 = Float32Array.from(a), gT = o.gapT == null ? .3 : o.gapT, gL = o.gapLike || .58;
  const footY = y0 + (y1 - y0) * (o.footZone == null ? .8 : o.footZone), fL = o.footLike || .6;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * w + x, t = Wt[i] ? T[i] / Wt[i] : a[i], foot = o.foot !== false && y >= footY;
    if (!foot && (!Wt[i] || t >= a[i] - .15 || t > gT)) continue; // petak harus YAKIN ini latar
    const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2], db = nearest(cb, r, g, b), df = nearest(cf, r, g, b);
    const like = df / (df + db + 1e-6);
    if (Wt[i] && t < a[i] - .15 && t <= gT) { // celah tangan–badan
      const thr = gL - (gT - t) * (o.gapRelax == null ? .4 : o.gapRelax); // makin yakin latar → syarat warna makin longgar
      const sgate = (like - thr) / .17; if (sgate > 0) { a[i] = a0[i] - (a0[i] - t) * Math.min(1, sgate); continue; }
    }
    if (foot) { const sg = (like - fL) / .15; if (sg > 0) a[i] = Math.min(a[i], a0[i] * (1 - Math.min(1, sg))); } // bayangan & lantai di sekitar kaki
  }
  // bukaan kecil & terpencar (bintik di baju) dibatalkan; celah sungguhan berupa satu area utuh
  const minA = Math.max(6, w * h * (o.gapMin == null ? .0012 : o.gapMin)), lab = new Uint8Array(w * h), q = new Int32Array(w * h);
  let opened = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const s0 = y * w + x; if (lab[s0] || !(a0[s0] > .5 && a[s0] < .5)) continue;
    let qh = 0, qt = 0; q[qt++] = s0; lab[s0] = 1;
    while (qh < qt) { const i = q[qh++], cx = i % w, cy = (i / w) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const j = ny * w + nx; if (!lab[j] && a0[j] > .5 && a[j] < .5) { lab[j] = 1; q[qt++] = j; } } }
    // kontras tepi: celah sungguhan dibatasi tepi tegas (kain ↔ dinding); bercak di dalam baju tepinya menyatu halus
    let es = 0, en = 0;
    for (let k = 0; k < qt; k++) { const i = q[k], cx = i % w, cy = (i / w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx * 2, ny = cy + dy * 2, mx = cx + dx, my = cy + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || lab[my * w + mx]) continue; const j = ny * w + nx; if (a[j] < .5) continue;
        const dr = px[i * 4] - px[j * 4], dg = px[i * 4 + 1] - px[j * 4 + 1], db2 = px[i * 4 + 2] - px[j * 4 + 2]; es += Math.sqrt(dr * dr + dg * dg + db2 * db2); en++; } }
    const edge = en ? es / en : 99;
    if (qt < minA || edge < (o.gapEdge == null ? 18 : o.gapEdge)) { for (let k = 0; k < qt; k++) a[q[k]] = a0[q[k]]; } else opened += qt;
  }
  // sisa tepi bukaan yang dibatalkan juga dikembalikan (cegah bayang samar di baju)
  for (let i = 0; i < w * h; i++) if (a[i] < a0[i] && a[i] >= .5 && !lab[i]) { let keep = false; const cx = i % w, cy = (i / w) | 0; for (let dy = -2; dy <= 2 && !keep; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = cx + dx, ny = cy + dy; if (nx >= 0 && ny >= 0 && nx < w && ny < h && lab[ny * w + nx] && a[ny * w + nx] < .5) { keep = true; break; } } if (!keep) a[i] = a0[i]; }
  A.opened = opened;
}
function decideInvert(arr, w, h, mode) {
  if (mode === 'normal') return false;
  if (mode === 'invert') return true;
  const at = (fx, fy) => arr[Math.floor(fy * (h - 1)) * w + Math.floor(fx * (w - 1))];
  return (at(.5, .75) + at(.45, .85) + at(.55, .85) + at(.5, .95)) / 4 < (at(.03, .03) + at(.97, .03) + at(.03, .3) + at(.97, .3)) / 4;
}
function run(sg, img, auto, mode) {
  let out = null;
  sg.segment(img, result => {
    const ms = result.confidenceMasks; if (!ms || !ms[0]) return;
    const m = ms[0], arr = m.getAsFloat32Array(), inv = auto ? decideInvert(arr, m.width, m.height, mode) : true;
    out = { w: m.width, h: m.height, a: Float32Array.from(arr, v => inv ? 1 - v : v) };
    if (!auto && ms.length >= 6 && ms[5]) out.acc = Float32Array.from(ms[5].getAsFloat32Array()); // multiclass: 5 = aksesori/benda lain
  });
  return out;
}
/* ubah ukuran peta peluang (bilinear) */
function resize(a, w, h, W, H) {
  const o = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const fy = Math.min(h - 1, Math.max(0, (y + .5) * h / H - .5)), y0 = Math.floor(fy), y1 = Math.min(h - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < W; x++) {
      const fx = Math.min(w - 1, Math.max(0, (x + .5) * w / W - .5)), x0 = Math.floor(fx), x1 = Math.min(w - 1, x0 + 1), tx = fx - x0;
      o[y * W + x] = (a[y0 * w + x0] * (1 - tx) + a[y0 * w + x1] * tx) * (1 - ty) + (a[y1 * w + x0] * (1 - tx) + a[y1 * w + x1] * tx) * ty;
    }
  }
  return o;
}

function mask(d) {
  const gw = d.bitmap.width, gh = d.bitmap.height, n = gw * gh;
  const oc = new OffscreenCanvas(gw, gh), ox = oc.getContext('2d', { willReadFrequently: true });
  ox.drawImage(d.bitmap, 0, 0); d.bitmap.close && d.bitmap.close();
  const full = ox.getImageData(0, 0, gw, gh).data;
  // 1) model pada salinan kecil (≤512)
  const sc = Math.min(1, 512 / Math.max(gw, gh)), sw = Math.round(gw * sc), sh = Math.round(gh * sc);
  const sm = new OffscreenCanvas(sw, sh), sx = sm.getContext('2d', { willReadFrequently: true });
  sx.imageSmoothingQuality = 'high'; sx.drawImage(oc, 0, 0, sw, sh);
  const small = sx.getImageData(0, 0, sw, sh);
  const A = run(seg, small, !multi, d.maskMode);
  if (!A) throw new Error('Gagal memproses foto');
  const A0 = d.debug ? Float32Array.from(A.a) : null;
  if (helper && !d.noHelper && !d.fast) { // lengkapi tepi tubuh yang terlewat, hanya di dekat tubuh
    let Bm = null; try { Bm = run(helper, small, true, d.maskMode); } catch (e) { /* */ }
    if (Bm && Bm.w === A.w && Bm.h === A.h) {
      // "aksesori" versi model multiclass sering menyambar benda di belakang kepala (hiasan dinding, lampu, sandaran).
      // Pertahankan hanya bila model orang (selfie) juga setuju → hijab/topi/kacamata tetap, benda latar dibuang.
      if (A.acc && (d.opts || {}).acc !== false) for (let i = 0; i < A.a.length; i++) { const v = A.a[i] - A.acc[i] * (1 - Bm.a[i]); A.a[i] = v < 0 ? 0 : v; }
      // hanya bagian yang SANGAT yakin & menempel tubuh (cegah "sayap" latar di samping kepala)
      const o = d.opts || {}, hmin = o.hmin == null ? .8 : o.hmin;
      const near = dilate(A.a, A.w, A.h, Math.max(2, Math.round(Math.max(A.w, A.h) * (o.hdil || .03))));
      for (let i = 0; i < A.a.length; i++) { const b = Bm.a[i] < hmin ? 0 : (Bm.a[i] - hmin) / (1 - hmin), v = Math.min(b, near[i]); if (v > A.a[i]) A.a[i] = v; }
    }
  }
  if (multi && !d.fast && (d.opts || {}).gaps !== false) { try { refineGaps(A, oc, small, d.opts || {}); } catch (e) { A.gapErr = String(e && e.message || e); } }
  // 2) besarkan ke resolusi kerja lalu cocokkan ke tepi foto (guided filter berwarna)
  const P = resize(A.a, A.w, A.h, gw, gh);
  const R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n);
  for (let i = 0; i < n; i++) { R[i] = full[i * 4] / 255; G[i] = full[i * 4 + 1] / 255; B[i] = full[i * 4 + 2] / 255; }
  const r = Math.max(4, Math.round(Math.max(gw, gh) / 120));
  const Q = guidedColor(R, G, B, P, gw, gh, r, .0012);
  // 3) kontras tepi: sisa latar tipis dibuang, TAPI bagian yang diyakini model sebagai orang tidak boleh terkikis
  //    oleh pencocokan warna (hijab/rambut/baju yang warnanya mirip dinding dulu ikut terpotong)
  //    Sebaliknya, di area yang menurut model jelas latar (P rendah), pencocokan warna tidak boleh "menumbuhkan" orang
  //    (dinding abu-abu di atas hijab abu-abu dulu lolos tidak terganti).
  const o3 = d.opts || {}, lo = o3.lo != null ? o3.lo : .3, keep = o3.keep == null ? .45 : o3.keep, capK = o3.cap == null ? 1.6 : o3.cap, alpha = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    let v = Q[i] * .75 + P[i] * .25;
    if (capK) { const cap = P[i] * capK + .15; if (v > cap) v = cap; }       // P < ~.1 → pasti latar
    const k = (P[i] - keep) / .3; if (k > 0) v = Math.max(v, lo + .45 * (k > 1 ? 1 : k)); // P ≥ .75 → pasti penuh
    let t = (v - lo) / .45; t = t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
    alpha[i] = Math.round(t * 255);
  }
  if (d.debug) { const dbg = new Uint8Array(n * 3); const P0 = resize(A0, A.w, A.h, gw, gh); for (let i = 0; i < n; i++) { dbg[i * 3] = P0[i] * 255; dbg[i * 3 + 1] = P[i] * 255; dbg[i * 3 + 2] = Math.min(1, Math.max(0, Q[i])) * 255; } return { w: gw, h: gh, alpha, dbg }; }
  return { w: gw, h: gh, alpha, gap: d.opts && d.opts.dbg ? { err: A.gapErr, opened: A.opened } : undefined };
}

onmessage = e => {
  const d = e.data;
  if (d.type === 'init') { init(d); return; }
  if (d.type === 'mask') {
    try { const m = mask(d); postMessage({ type: 'mask', id: d.id, w: m.w, h: m.h, alpha: m.alpha, dbg: m.dbg, gap: m.gap }, [m.alpha.buffer]); }
    catch (err) { postMessage({ type: 'fail', id: d.id, msg: String(err && err.message || err) }); }
  }
};
