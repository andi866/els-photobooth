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
  /* Utama: masker di Web Worker (editor tetap lancar). Cadangan: thread utama. */
  let segW = null, segJobs = {}, segJobId = 0;
  function loadSegWorker() {
    return new Promise((resolve, reject) => {
      let w;
      try { w = new Worker(new URL('js/seg-worker.js?v=20261231e', location.href)); } catch (e) { reject(e); return; }
      const to = setTimeout(() => { try { w.terminate(); } catch (x) { /* */ } reject(new Error('seg worker timeout')); }, 60000);
      w.onerror = e => { clearTimeout(to); try { w.terminate(); } catch (x) { /* */ } reject(new Error(e.message || 'seg worker error')); };
      w.onmessage = e => {
        const d = e.data;
        if (d.type === 'ready') {
          clearTimeout(to); segW = w; seg.multi = d.multi;
          w.onerror = ev => { console.warn('seg worker', ev.message); segW = null; seg.status = 'idle'; Object.values(segJobs).forEach(j => j.rej(new Error('worker mati'))); segJobs = {}; };
          w.onmessage = ev => { const m = ev.data, j = segJobs[m.id]; if (!j) return; delete segJobs[m.id]; m.type === 'mask' ? j.res(m) : j.rej(new Error(m.msg)); };
          resolve();
        } else if (d.type === 'error') { clearTimeout(to); try { w.terminate(); } catch (x) { /* */ } reject(new Error(d.msg)); }
      };
      w.postMessage({ type: 'init', base: MP_BASE, model: MODEL, multi: MODEL_MULTI });
    });
  }
  async function loadSegmenter() {
    if (seg.status === 'ready') return 'ready';
    if (seg.loading) return seg.loading;
    seg.status = 'loading';
    seg.loading = (async () => {
      if (typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function' && !/[?&]noworker/.test(location.search)) {
        try { await loadSegWorker(); seg.status = 'ready'; seg.loading = null; return seg.status; }
        catch (e) { console.warn('Worker latar gagal, pakai thread utama', e); }
      }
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
  async function maskFor(photo, opt) {
    const fast = !!(opt && opt.fast);
    if (photo._mask) return photo._mask;
    if (photo._maskP) return photo._maskP;
    if ((await loadSegmenter()) !== 'ready') throw new Error('AI latar belum tersedia (cek internet)');
    if (segW) {
      photo._maskP = (async () => {
        const gs = Math.min(1, (fast ? 400 : 900) / Math.max(photo.width, photo.height)); // bingkai video: cukup kecil
        const gw = Math.round(photo.width * gs), gh = Math.round(photo.height * gs);
        const bitmap = await createImageBitmap(photo, { resizeWidth: gw, resizeHeight: gh, resizeQuality: 'high' });
        const id = ++segJobId;
        const m = await new Promise((res, rej) => { segJobs[id] = { res, rej }; segW.postMessage({ type: 'mask', id, bitmap, fast, maskMode: S.maskMode || 'auto' }, [bitmap]); });
        const out = document.createElement('canvas'); out.width = m.w; out.height = m.h;
        const ox = out.getContext('2d'), od = ox.createImageData(m.w, m.h), dd = od.data;
        for (let i = 0, n = m.w * m.h; i < n; i++) { dd[i * 4] = dd[i * 4 + 1] = dd[i * 4 + 2] = 255; dd[i * 4 + 3] = m.alpha[i]; }
        ox.putImageData(od, 0, 0);
        photo._mask = out; return out;
      })();
      try { return await photo._maskP; } finally { photo._maskP = null; }
    }
    return maskMain(photo);
  }
  async function maskMain(photo) {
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
        const near = dilate(A.a, A.w, A.h, Math.max(2, Math.round(Math.max(A.w, A.h) * .03)));
        for (let i = 0; i < A.a.length; i++) { const b = B.a[i] < .8 ? 0 : (B.a[i] - .8) / .2, v = Math.min(b, near[i]); if (v > A.a[i]) A.a[i] = v; }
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
      let v = Math.min(1, Math.max(0, Q[i] * .75 + P[i] * .25)); v = Math.min(v, P[i] * 1.6 + .15); /* latar jelas tak ikut */ const k = (P[i] - .45) / .3; if (k > 0) v = Math.max(v, .3 + .45 * Math.min(1, k)); // orang yakin tak terkikis
      let t = (v - .3) / .45;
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
    PB.blurDraw(sx, mask, Math.max(.6, w / 1400), 0, 0, w, h);

    // Latar
    const back = canvasOf(w, h), bx = back.getContext('2d');
    if (bg.id === 'blur') {
      // latar asli diburamkan; area orang diisi warna sekitarnya agar tidak ada bayangan ganda
      bx.drawImage(photo, 0, 0);
      bx.globalCompositeOperation = 'destination-out'; PB.blurDraw(bx, shape, Math.round(w / 90));
      bx.globalCompositeOperation = 'destination-over'; PB.blurDraw(bx, photo, Math.round(w / 25));
      bx.globalCompositeOperation = 'source-over';
      const b2 = canvasOf(w, h), b2x = b2.getContext('2d');
      PB.blurDraw(b2x, back, Math.round(w / 60), -w * .03, -h * .03, w * 1.06, h * 1.06);
      bx.clearRect(0, 0, w, h); bx.drawImage(b2, 0, 0);
    } else bx.drawImage(PB.getBackgroundCanvas(bg, w, h), 0, 0, w, h);

    // Orang (warna tepi dibersihkan dari sisa latar lama)
    let person;
    try { person = decontaminate(photo, shape, w, h); }
    catch (e) {
      console.warn('dekontaminasi', e);
      person = canvasOf(w, h); const px = person.getContext('2d');
      px.drawImage(shape, 0, 0); px.globalCompositeOperation = 'source-in'; px.drawImage(photo, 0, 0);
    }

    // Light wrap: cahaya latar sedikit "membungkus" tepi orang → menyatu, sisa warna latar lama tertutup
    const wrap = canvasOf(w, h), wx = wrap.getContext('2d');
    wx.drawImage(shape, 0, 0);
    wx.globalCompositeOperation = 'destination-out'; PB.blurDraw(wx, shape, Math.max(2, w / 160));
    wx.globalCompositeOperation = 'source-in'; PB.blurDraw(wx, back, Math.max(3, w / 90));

    const out = canvasOf(w, h), ctx = out.getContext('2d');
    ctx.drawImage(back, 0, 0);
    // bayangan lembut di belakang orang agar tidak terlihat "tempelan"
    const shadow = canvasOf(w, h), shx = shadow.getContext('2d');
    shx.drawImage(shape, 0, 0); shx.globalCompositeOperation = 'source-in'; shx.fillStyle = '#000'; shx.fillRect(0, 0, w, h);
    ctx.save(); ctx.globalAlpha = .22; PB.blurDraw(ctx, shadow, Math.round(w / 45), w * .012, h * .018, w, h); ctx.restore();
    ctx.drawImage(person, 0, 0);
    ctx.globalAlpha = .3; ctx.drawImage(wrap, 0, 0); ctx.globalAlpha = 1;
    return out;
  }

  /* Pemisahan warna tepi: piksel tepi = a·orang + (1−a)·latar lama.
     Latar lama & warna orang di sekitar diperkirakan dengan blur berbobot, lalu warna orang dipulihkan
     → rambut/bahu tetap utuh, tapi tidak ada "bayangan" latar lama di sekeliling orang. */
  function decontaminate(photo, shape, w, h) {
    const k = Math.min(1, 420 / Math.max(w, h)), lw = Math.max(8, Math.round(w * k)), lh = Math.max(8, Math.round(h * k));
    const est = (op, rad, times) => {
      const c = canvasOf(lw, lh), x = c.getContext('2d');
      x.drawImage(photo, 0, 0, lw, lh); x.globalCompositeOperation = op;
      for (let t = 0; t < (times || 1); t++) x.drawImage(shape, 0, 0, lw, lh); // 3× destination-in = bobot a³ → warna orang dari bagian yang yakin
      const b = canvasOf(lw, lh), bx = b.getContext('2d'); PB.blurDraw(bx, c, rad, 0, 0, lw, lh);
      bx.globalCompositeOperation = 'destination-over'; PB.blurDraw(bx, c, rad * 3, 0, 0, lw, lh); // isi celah jauh
      const f = canvasOf(w, h), fx = f.getContext('2d', { willReadFrequently: true }); fx.imageSmoothingQuality = 'high'; fx.drawImage(b, 0, 0, w, h);
      return fx.getImageData(0, 0, w, h).data;
    };
    const rad = Math.max(2, Math.round(Math.max(lw, lh) / 60));
    const Bk = est('destination-out', rad), Fk = est('destination-in', rad, 3);
    const pc = canvasOf(w, h), pctx = pc.getContext('2d', { willReadFrequently: true });
    pctx.drawImage(photo, 0, 0); const id = pctx.getImageData(0, 0, w, h), I = id.data;
    const sc = canvasOf(w, h), scx = sc.getContext('2d', { willReadFrequently: true }); scx.drawImage(shape, 0, 0);
    const Ad = scx.getImageData(0, 0, w, h).data;
    for (let i = 0, n = w * h * 4; i < n; i += 4) {
      let a = Ad[i + 3] / 255;
      I[i + 3] = Ad[i + 3];
      if (a <= .004 || a >= .985) continue;
      const bw = Bk[i + 3] / 255; // ada latar lama di dekat sini?
      // Transparansi dari warna: proyeksikan piksel ke garis latar→orang. Hanya boleh MENGURANGI (sisa latar lama
      // yang ikut masuk masker dibuang), dan hanya bila warna orang & latar jelas beda (tepi baju putih di dinding putih aman).
      if (bw > .05 && Fk[i + 3] > 8) {
        const d0 = Fk[i] - Bk[i], d1 = Fk[i + 1] - Bk[i + 1], d2 = Fk[i + 2] - Bk[i + 2], L2 = d0 * d0 + d1 * d1 + d2 * d2;
        if (L2 > 1225) {
          let ap = ((I[i] - Bk[i]) * d0 + (I[i + 1] - Bk[i + 1]) * d1 + (I[i + 2] - Bk[i + 2]) * d2) / L2; ap = ap < 0 ? 0 : ap > 1 ? 1 : ap;
          if (ap < a) { const L = Math.sqrt(L2), wt = Math.min(1, (L - 35) / 60) * .9; a -= (a - ap) * wt; I[i + 3] = Math.round(a * 255); }
          if (a <= .004) continue;
        }
      }
      const m = a < .1 ? 0 : a > .55 ? 1 : (a - .1) / .45, mm = m * m * (3 - 2 * m);
      const hasF = Fk[i + 3] > 8;
      // Fs = warna orang setelah warna latar lama dikurangi. Perkiraan latar bisa meleset (mis. jendela terang
      // di balik kepala padahal sekitarnya tirai merah) → koreksi kebablasan jadi warna aneh (toska).
      // Maka: Fs dijepit di rentang [warna asli .. warna orang] ±18, dan dibuang bila malah menjauhi warna orang.
      let d0 = 0, d1 = 0; const Fs = [0, 0, 0], Fe = [0, 0, 0];
      for (let c = 0; c < 3; c++) {
        const Ic = I[i + c], fe = hasF ? Fk[i + c] : Ic;
        let fs = bw > .05 ? (Ic - (1 - a) * Bk[i + c]) / a : Ic;
        const lo = Math.min(Ic, fe) - 18, hi = Math.max(Ic, fe) + 18;
        fs = fs < lo ? lo : fs > hi ? hi : fs; fs = fs < 0 ? 0 : fs > 255 ? 255 : fs;
        Fs[c] = fs; Fe[c] = fe; d0 += (Ic - fe) * (Ic - fe); d1 += (fs - fe) * (fs - fe);
      }
      const useS = d1 <= d0 + 300;
      for (let c = 0; c < 3; c++) { const X = useS ? Fs[c] : I[i + c]; I[i + c] = Fe[c] + (X - Fe[c]) * mm; }
    }
    pctx.putImageData(id, 0, 0);
    return pc;
  }

  cam.mirrored = mirrored;
  Object.assign(window.PB, { cam, seg, camera: { start, stop, flip, listCameras, loadSegmenter, renderPreview, capture, cropFor, maskFor, composite } });
})();
