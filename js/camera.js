/* Kamera + pemisahan orang dari latar (MediaPipe Selfie Segmenter, berjalan di browser).
 * Alur: preview & jepret memakai gambar ASLI (tajam), latar virtual diterapkan SETELAH foto. */
(function () {
  const S = PB.settings;
  const video = document.getElementById('video');
  const MP_VER = '0.10.14';
  const MP_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}`;
  const MODEL = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite';

  const cam = { stream: null, demo: false, ready: false, source: video, srcW: 0, srcH: 0 };
  const seg = { status: 'idle', segmenter: null, error: null };

  /* ---------- Kamera ---------- */
  async function listCameras() {
    try { return (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'); }
    catch (e) { return []; }
  }

  /* HP/tablet: bawaan kamera belakang. Laptop/PC: kamera depan (webcam). */
  const IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 1 && window.matchMedia && matchMedia('(pointer: coarse)').matches);
  cam.isMobile = IS_MOBILE;
  cam.facing = IS_MOBILE ? 'environment' : 'user';
  cam.deviceId = '';      // pilihan sesi (tombol ganti kamera di PC)
  cam.count = 0;          // jumlah kamera terdeteksi

  async function start() {
    stop();
    // 'max' = minta resolusi setinggi mungkin; browser memilih yang paling mendekati spek kamera
    // HP: 1920×1440 sudah setajam kamera depan/belakang via browser & jauh lebih ringan (iPhone bisa memberi 12 MP yang memberatkan)
    const [w, h] = (!S.resolution || S.resolution === 'max') ? (IS_MOBILE ? [1920, 1440] : [4096, 3072]) : S.resolution.split('x').map(Number);
    const constraints = { audio: false, video: { width: { ideal: w }, height: { ideal: h }, frameRate: { ideal: 30 } } };
    const devId = cam.deviceId || (!IS_MOBILE && S.cameraId) || '';
    if (devId) constraints.video.deviceId = { exact: devId };
    else constraints.video.facingMode = { ideal: cam.facing };
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('getUserMedia tidak didukung');
      let stream;
      try { stream = await navigator.mediaDevices.getUserMedia(constraints); }
      catch (e) {
        if (e.name === 'OverconstrainedError' || e.name === 'NotFoundError' || e.name === 'NotReadableError') {
          delete constraints.video.deviceId; delete constraints.video.facingMode;
          stream = await navigator.mediaDevices.getUserMedia(constraints);
        } else throw e;
      }
      cam.stream = stream; cam.demo = false;
      const st = stream.getVideoTracks()[0].getSettings ? stream.getVideoTracks()[0].getSettings() : {};
      if (st.facingMode === 'user' || st.facingMode === 'environment') cam.facing = st.facingMode;
      cam.activeId = st.deviceId || '';
      video.srcObject = stream;
      await video.play().catch(() => {});
      await waitVideo();
      cam.source = video; cam.srcW = video.videoWidth; cam.srcH = video.videoHeight;
      cam.count = (await listCameras()).length;
    } catch (e) {
      console.warn('Kamera gagal, pakai mode demo:', e);
      startDemo();
      cam.error = e;
    }
    cam.ready = true;
    return cam;
  }

  /* Ganti kamera: HP → depan/belakang; PC dengan >1 kamera → kamera berikutnya */
  async function flip() {
    if (IS_MOBILE) { cam.facing = cam.facing === 'user' ? 'environment' : 'user'; cam.deviceId = ''; }
    else {
      const list = await listCameras();
      if (list.length < 2) return cam;
      const i = list.findIndex(d => d.deviceId === cam.activeId);
      cam.deviceId = list[(i + 1) % list.length].deviceId;
    }
    return start();
  }
  /* Cermin hanya untuk kamera depan (selfie), tidak untuk kamera belakang */
  const mirrored = () => !!S.mirror && !(cam.facing === 'environment' && !cam.demo);

  function waitVideo() {
    return new Promise(res => {
      if (video.readyState >= 2 && video.videoWidth) return res();
      const t = setTimeout(res, 4000);
      video.onloadeddata = () => { clearTimeout(t); res(); };
    });
  }

  function stop() {
    if (cam.stream) cam.stream.getTracks().forEach(t => t.stop());
    cam.stream = null; cam.ready = false;
    if (cam.demoTimer) { cancelAnimationFrame(cam.demoTimer); cam.demoTimer = null; }
  }

  /* Sumber gambar animasi bila tidak ada kamera (untuk uji coba) */
  function startDemo() {
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720;
    const x = c.getContext('2d');
    const loop = t => {
      const g = x.createLinearGradient(0, 0, 1280, 720);
      g.addColorStop(0, `hsl(${(t / 60) % 360},45%,55%)`); g.addColorStop(1, `hsl(${(t / 60 + 60) % 360},45%,35%)`);
      x.fillStyle = g; x.fillRect(0, 0, 1280, 720);
      x.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 12; i++) x.fillRect(i * 110, 0, 50, 720);
      const cx = 640 + Math.sin(t / 900) * 60;
      x.fillStyle = '#f2c9a8'; x.beginPath(); x.arc(cx, 300, 95, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#2d2a32'; x.beginPath(); x.ellipse(cx, 720, 260, 260, 0, Math.PI, 0); x.fill();
      x.fillStyle = '#2d2a32'; x.beginPath(); x.arc(cx - 32, 290, 9, 0, 7); x.arc(cx + 32, 290, 9, 0, 7); x.fill();
      x.strokeStyle = '#2d2a32'; x.lineWidth = 6; x.beginPath(); x.arc(cx, 320, 38, .2, Math.PI - .2); x.stroke();
      cam.demoTimer = requestAnimationFrame(loop);
    };
    loop(0);
    cam.demo = true; cam.source = c; cam.srcW = 1280; cam.srcH = 720;
  }

  /* ---------- Potong sesuai rasio slot ---------- */
  function cropFor(aspect) {
    if (cam.source === video && video.videoWidth) { cam.srcW = video.videoWidth; cam.srcH = video.videoHeight; }
    const sw0 = cam.srcW, sh0 = cam.srcH;
    let sw = sw0, sh = sw0 / aspect;
    if (sh > sh0) { sh = sh0; sw = sh0 * aspect; }
    return { sx: (sw0 - sw) / 2, sy: (sh0 - sh) / 2, sw, sh };
  }
  function drawCrop(ctx, crop, w, h) {
    ctx.save();
    if (mirrored()) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    ctx.drawImage(cam.source, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, w, h);
    ctx.restore();
  }

  /* Preview langsung (gambar asli, tanpa AI) */
  function renderPreview(ctx, w, h, aspect) {
    if (!cam.srcW) return;
    drawCrop(ctx, cropFor(aspect), w, h);
  }

  /* Jepret resolusi penuh (gambar asli) */
  function capture(aspect, maxW) {
    const crop = cropFor(aspect), c = document.createElement('canvas');
    const k = maxW ? Math.min(1, maxW / crop.sw) : 1;
    c.width = Math.round(crop.sw * k); c.height = Math.round(crop.sh * k);
    drawCrop(c.getContext('2d'), crop, c.width, c.height);
    return c;
  }

  /* ---------- Segmentasi foto diam ---------- */
  // Model utama: multiclass (lebih akurat di rambut & bahu). Cadangan: selfie segmenter biasa.
  const MODEL_MULTI = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite';
  async function loadSegmenter() {
    if (seg.status === 'ready') return 'ready';
    if (seg.loading) return seg.loading;
    seg.status = 'loading';
    seg.loading = (async () => {
      try {
        const mp = await import(`${MP_BASE}/vision_bundle.mjs`);
        const fileset = await mp.FilesetResolver.forVisionTasks(`${MP_BASE}/wasm`);
        const make = (model, delegate) => mp.ImageSegmenter.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: model, delegate },
          runningMode: 'IMAGE', outputCategoryMask: false, outputConfidenceMasks: true
        });
        const tryBoth = async model => { try { return await make(model, 'GPU'); } catch (e) { return make(model, 'CPU'); } };
        try { seg.segmenter = await tryBoth(MODEL_MULTI); seg.multi = true; }
        catch (e) { console.warn('Model multiclass gagal, pakai model biasa', e); seg.segmenter = await tryBoth(MODEL); seg.multi = false; }
        // model kedua (selfie) dipakai untuk melengkapi tepi tubuh yang terlewat → orang tidak "terpotong"
        if (seg.multi) { try { seg.helper = await tryBoth(MODEL); } catch (e) { seg.helper = null; } }
        // pemanasan: panggilan pertama (inisialisasi GPU) lambat, lakukan sekarang
        try { const wc = document.createElement('canvas'); wc.width = wc.height = 256; wc.getContext('2d').fillRect(0, 0, 256, 256); seg.segmenter.segment(wc, () => {}); if (seg.helper) seg.helper.segment(wc, () => {}); } catch (e) { /* abaikan */ }
        seg.status = 'ready';
      } catch (e) {
        console.warn('Segmenter gagal dimuat', e);
        seg.status = 'error'; seg.error = e;
      }
      seg.loading = null;
      return seg.status;
    })();
    return seg.loading;
  }

  /* Box filter cepat (integral image), radius r */
  function boxFilter(src, w, h, r) {
    const W1 = w + 1, I = new Float64Array(W1 * (h + 1));
    for (let y = 0; y < h; y++) {
      let row = 0;
      for (let x = 0; x < w; x++) { row += src[y * w + x]; I[(y + 1) * W1 + x + 1] = I[y * W1 + x + 1] + row; }
    }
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
  /* Guided filter (He et al.): tepi masker mengikuti tepi asli foto (rambut, bahu) */
  function guidedFilter(I, p, w, h, r, eps) {
    const n = w * h, Ip = new Float32Array(n), II = new Float32Array(n);
    for (let i = 0; i < n; i++) { Ip[i] = I[i] * p[i]; II[i] = I[i] * I[i]; }
    const mI = boxFilter(I, w, h, r), mp = boxFilter(p, w, h, r), mIp = boxFilter(Ip, w, h, r), mII = boxFilter(II, w, h, r);
    const A = new Float32Array(n), B = new Float32Array(n);
    for (let i = 0; i < n; i++) { const v = mII[i] - mI[i] * mI[i]; A[i] = (mIp[i] - mI[i] * mp[i]) / (v + eps); B[i] = mp[i] - A[i] * mI[i]; }
    const mA = boxFilter(A, w, h, r), mB = boxFilter(B, w, h, r), q = new Float32Array(n);
    for (let i = 0; i < n; i++) q[i] = mA[i] * I[i] + mB[i];
    return q;
  }

  /* Masker orang (kanvas, alpha = orang) untuk satu foto. Hasil di-cache di foto. */
  async function maskFor(photo) {
    if (photo._mask) return photo._mask;
    if ((await loadSegmenter()) !== 'ready') throw new Error('AI latar belum tersedia (cek internet)');
    // 1) Jalankan model pada salinan kecil
    const sc = Math.min(1, 512 / Math.max(photo.width, photo.height));
    const inp = document.createElement('canvas');
    inp.width = Math.round(photo.width * sc); inp.height = Math.round(photo.height * sc);
    inp.getContext('2d').drawImage(photo, 0, 0, inp.width, inp.height);
    const run = (sg, auto) => {
      let out = null;
      sg.segment(inp, result => {
        const ms = result.confidenceMasks; if (!ms || !ms[0]) return;
        const m = ms[0], arr = m.getAsFloat32Array(), inv = auto ? decideInvert(arr, m.width, m.height) : true; // multiclass: kanal 0 = latar
        out = { w: m.width, h: m.height, a: Float32Array.from(arr, v => inv ? 1 - v : v) };
      });
      return out;
    };
    let A;
    try { A = run(seg.segmenter, !seg.multi); }
    catch (e) { // model macet setelah galat → muat ulang sekali lalu coba lagi
      console.warn('Segmenter dimuat ulang:', e);
      try { seg.segmenter.close(); } catch (x) { /* abaikan */ }
      try { if (seg.helper) seg.helper.close(); } catch (x) { /* abaikan */ }
      seg.segmenter = seg.helper = null; seg.status = 'idle';
      if ((await loadSegmenter()) !== 'ready') throw new Error('AI latar belum tersedia (cek internet)');
      A = run(seg.segmenter, !seg.multi);
    }
    if (!A) throw new Error('Gagal memproses foto');
    // Lengkapi dengan model kedua, tapi hanya di sekitar tubuh yang sudah terdeteksi (latar jauh tidak ikut)
    if (seg.helper) {
      let B = null; try { B = run(seg.helper, true); } catch (e) { console.warn(e); }
      if (B && B.w === A.w && B.h === A.h) {
        const near = dilate(A.a, A.w, A.h, Math.max(3, Math.round(Math.max(A.w, A.h) * .06)));
        for (let i = 0; i < A.a.length; i++) { const v = Math.min(B.a[i], near[i]); if (v > A.a[i]) A.a[i] = v; }
      }
    }
    const lc = document.createElement('canvas'); lc.width = A.w; lc.height = A.h;
    const lx = lc.getContext('2d'), lid = lx.createImageData(A.w, A.h), ld = lid.data;
    for (let i = 0, n = A.a.length; i < n; i++) { ld[i * 4] = ld[i * 4 + 1] = ld[i * 4 + 2] = 255; ld[i * 4 + 3] = A.a[i] * 255; }
    lx.putImageData(lid, 0, 0);
    const low = lc;
    if (!low) throw new Error('Gagal memproses foto');

    // 2) Haluskan & cocokkan ke tepi foto pada resolusi kerja (sisi terpanjang ±900 px)
    const gs = Math.min(1, 900 / Math.max(photo.width, photo.height));
    const gw = Math.round(photo.width * gs), gh = Math.round(photo.height * gs), n = gw * gh;
    const tmp = document.createElement('canvas'); tmp.width = gw; tmp.height = gh;
    const tx = tmp.getContext('2d', { willReadFrequently: true });
    tx.imageSmoothingQuality = 'high';
    tx.drawImage(low, 0, 0, gw, gh);
    const pd = tx.getImageData(0, 0, gw, gh).data, P = new Float32Array(n);
    for (let i = 0; i < n; i++) P[i] = pd[i * 4 + 3] / 255;
    tx.clearRect(0, 0, gw, gh); tx.drawImage(photo, 0, 0, gw, gh);
    const gd = tx.getImageData(0, 0, gw, gh).data, G = new Float32Array(n);
    for (let i = 0; i < n; i++) G[i] = (gd[i * 4] * .299 + gd[i * 4 + 1] * .587 + gd[i * 4 + 2] * .114) / 255;
    const r = Math.max(4, Math.round(Math.max(gw, gh) / 110));
    const Q = guidedFilter(G, P, gw, gh, r, .0025);

    // 3) Kontras tepi: buang sisa latar tipis, isi lubang kecil di badan
    const out = document.createElement('canvas'); out.width = gw; out.height = gh;
    const ox = out.getContext('2d'), od = ox.createImageData(gw, gh), dd = od.data;
    for (let i = 0; i < n; i++) {
      let t = (Math.min(1, Math.max(0, Q[i] * .7 + P[i] * .3)) - .24) / .42;
      t = t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
      dd[i * 4] = dd[i * 4 + 1] = dd[i * 4 + 2] = 255; dd[i * 4 + 3] = t * 255;
    }
    ox.putImageData(od, 0, 0);
    photo._mask = out;
    return out;
  }

  /* Dilasi (nilai maksimum di sekitar radius r), terpisah horizontal lalu vertikal */
  function dilate(src, w, h, r) {
    const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let m = 0; const x0 = Math.max(0, x - r), x1 = Math.min(w - 1, x + r);
      for (let k = x0; k <= x1; k++) { const v = src[y * w + k]; if (v > m) m = v; }
      tmp[y * w + x] = m;
    }
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
      let m = 0; const y0 = Math.max(0, y - r), y1 = Math.min(h - 1, y + r);
      for (let k = y0; k <= y1; k++) { const v = tmp[k * w + x]; if (v > m) m = v; }
      out[y * w + x] = m;
    }
    return out;
  }

  /* Model bisa mengeluarkan peluang "orang" atau "latar"; tentukan otomatis */
  function decideInvert(arr, w, h) {
    if (S.maskMode === 'normal') return false;
    if (S.maskMode === 'invert') return true;
    const at = (fx, fy) => arr[Math.floor(fy * (h - 1)) * w + Math.floor(fx * (w - 1))];
    const center = (at(.5, .75) + at(.45, .85) + at(.55, .85) + at(.5, .95)) / 4;
    const corners = (at(.03, .03) + at(.97, .03) + at(.03, .3) + at(.97, .3)) / 4;
    return center < corners;
  }

  function canvasOf(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  /* Gabungkan foto asli + masker + latar → kanvas baru */
  function composite(photo, mask, bg) {
    if (!bg || bg.id === 'none' || !mask) return photo;
    const w = photo.width, h = photo.height;
    // Bentuk orang resolusi penuh (sedikit dihaluskan saat diperbesar)
    const shape = canvasOf(w, h), sx = shape.getContext('2d');
    sx.imageSmoothingQuality = 'high';
    sx.filter = `blur(${Math.max(.6, w / 1400).toFixed(2)}px)`;
    sx.drawImage(mask, 0, 0, w, h); sx.filter = 'none';

    // Latar
    const back = canvasOf(w, h), bx = back.getContext('2d');
    if (bg.id === 'blur') {
      // latar asli diburamkan; area orang diisi warna sekitarnya agar tidak ada bayangan ganda
      bx.drawImage(photo, 0, 0);
      bx.globalCompositeOperation = 'destination-out'; bx.filter = `blur(${Math.round(w / 90)}px)`; bx.drawImage(shape, 0, 0); bx.filter = 'none';
      bx.globalCompositeOperation = 'destination-over'; bx.filter = `blur(${Math.round(w / 25)}px)`; bx.drawImage(photo, 0, 0); bx.filter = 'none';
      bx.globalCompositeOperation = 'source-over';
      const b2 = canvasOf(w, h), b2x = b2.getContext('2d');
      b2x.filter = `blur(${Math.round(w / 60)}px)`; b2x.drawImage(back, -w * .03, -h * .03, w * 1.06, h * 1.06); b2x.filter = 'none';
      bx.clearRect(0, 0, w, h); bx.drawImage(b2, 0, 0);
    } else bx.drawImage(PB.getBackgroundCanvas(bg, w, h), 0, 0, w, h);

    // Orang
    const person = canvasOf(w, h), px = person.getContext('2d');
    px.drawImage(shape, 0, 0);
    px.globalCompositeOperation = 'source-in'; px.drawImage(photo, 0, 0);

    // Light wrap: cahaya latar sedikit "membungkus" tepi orang → menyatu, sisa warna latar lama tertutup
    const wrap = canvasOf(w, h), wx = wrap.getContext('2d');
    wx.drawImage(shape, 0, 0);
    wx.globalCompositeOperation = 'destination-out'; wx.filter = `blur(${Math.max(2, w / 160).toFixed(1)}px)`; wx.drawImage(shape, 0, 0); wx.filter = 'none';
    wx.globalCompositeOperation = 'source-in'; wx.filter = `blur(${Math.max(3, w / 90).toFixed(1)}px)`; wx.drawImage(back, 0, 0); wx.filter = 'none';

    const out = canvasOf(w, h), ctx = out.getContext('2d');
    ctx.drawImage(back, 0, 0);
    // bayangan lembut di belakang orang agar tidak terlihat "tempelan"
    const shadow = canvasOf(w, h), shx = shadow.getContext('2d');
    shx.drawImage(shape, 0, 0); shx.globalCompositeOperation = 'source-in'; shx.fillStyle = '#000'; shx.fillRect(0, 0, w, h);
    ctx.save(); ctx.globalAlpha = .22; ctx.filter = `blur(${Math.round(w / 45)}px)`;
    ctx.drawImage(shadow, w * .012, h * .018); ctx.restore();
    ctx.drawImage(person, 0, 0);
    ctx.globalAlpha = .45; ctx.drawImage(wrap, 0, 0); ctx.globalAlpha = 1;
    return out;
  }

  cam.mirrored = mirrored;
  Object.assign(window.PB, { cam, seg, camera: { start, stop, flip, listCameras, loadSegmenter, renderPreview, capture, maskFor, composite } });
})();
