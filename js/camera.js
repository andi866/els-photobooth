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

  async function start() {
    stop();
    const [w, h] = (S.resolution || '1920x1080').split('x').map(Number);
    const constraints = { audio: false, video: { width: { ideal: w }, height: { ideal: h }, frameRate: { ideal: 30 } } };
    if (S.cameraId) constraints.video.deviceId = { exact: S.cameraId };
    else constraints.video.facingMode = 'user';
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('getUserMedia tidak didukung');
      let stream;
      try { stream = await navigator.mediaDevices.getUserMedia(constraints); }
      catch (e) {
        if (S.cameraId && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError')) {
          delete constraints.video.deviceId; stream = await navigator.mediaDevices.getUserMedia(constraints);
        } else throw e;
      }
      cam.stream = stream; cam.demo = false;
      video.srcObject = stream;
      await video.play().catch(() => {});
      await waitVideo();
      cam.source = video; cam.srcW = video.videoWidth; cam.srcH = video.videoHeight;
    } catch (e) {
      console.warn('Kamera gagal, pakai mode demo:', e);
      startDemo();
      cam.error = e;
    }
    cam.ready = true;
    return cam;
  }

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
    const sw0 = cam.srcW, sh0 = cam.srcH;
    let sw = sw0, sh = sw0 / aspect;
    if (sh > sh0) { sh = sh0; sw = sh0 * aspect; }
    return { sx: (sw0 - sw) / 2, sy: (sh0 - sh) / 2, sw, sh };
  }
  function drawCrop(ctx, crop, w, h) {
    ctx.save();
    if (S.mirror) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    ctx.drawImage(cam.source, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, w, h);
    ctx.restore();
  }

  /* Preview langsung (gambar asli, tanpa AI) */
  function renderPreview(ctx, w, h, aspect) {
    if (!cam.srcW) return;
    drawCrop(ctx, cropFor(aspect), w, h);
  }

  /* Jepret resolusi penuh (gambar asli) */
  function capture(aspect) {
    const crop = cropFor(aspect), c = document.createElement('canvas');
    c.width = Math.round(crop.sw); c.height = Math.round(crop.sh);
    drawCrop(c.getContext('2d'), crop, c.width, c.height);
    return c;
  }

  /* ---------- Segmentasi foto diam ---------- */
  async function loadSegmenter() {
    if (seg.status === 'ready') return 'ready';
    if (seg.loading) return seg.loading;
    seg.status = 'loading';
    seg.loading = (async () => {
      try {
        const mp = await import(`${MP_BASE}/vision_bundle.mjs`);
        const fileset = await mp.FilesetResolver.forVisionTasks(`${MP_BASE}/wasm`);
        const make = delegate => mp.ImageSegmenter.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL, delegate },
          runningMode: 'IMAGE', outputCategoryMask: false, outputConfidenceMasks: true
        });
        try { seg.segmenter = await make('GPU'); } catch (e) { console.warn('GPU gagal, pakai CPU', e); seg.segmenter = await make('CPU'); }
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

  /* Masker orang (kanvas, alpha = orang) untuk satu foto. Hasil di-cache di foto. */
  async function maskFor(photo) {
    if (photo._mask) return photo._mask;
    if ((await loadSegmenter()) !== 'ready') throw new Error('AI latar belum tersedia (cek internet)');
    const maxSide = 640, sc = Math.min(1, maxSide / Math.max(photo.width, photo.height));
    const inp = document.createElement('canvas');
    inp.width = Math.round(photo.width * sc); inp.height = Math.round(photo.height * sc);
    inp.getContext('2d').drawImage(photo, 0, 0, inp.width, inp.height);
    let out = null;
    seg.segmenter.segment(inp, result => {
      const m = result.confidenceMasks && result.confidenceMasks[0];
      if (!m) return;
      const mw = m.width, mh = m.height, arr = m.getAsFloat32Array();
      const inv = decideInvert(arr, mw, mh);
      const c = document.createElement('canvas'); c.width = mw; c.height = mh;
      const cx = c.getContext('2d'), id = cx.createImageData(mw, mh), d = id.data;
      for (let i = 0, n = arr.length; i < n; i++) {
        let v = inv ? 1 - arr[i] : arr[i];
        v = v < .3 ? 0 : v > .7 ? 1 : (v - .3) / .4;
        d[i * 4 + 3] = v * 255;
      }
      cx.putImageData(id, 0, 0);
      out = c;
    });
    if (!out) throw new Error('Gagal memproses foto');
    photo._mask = out;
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

  /* Gabungkan foto asli + masker + latar → kanvas baru */
  function composite(photo, mask, bg) {
    if (!bg || bg.id === 'none' || !mask) return photo;
    const w = photo.width, h = photo.height;
    const person = document.createElement('canvas'); person.width = w; person.height = h;
    const pc = person.getContext('2d');
    pc.filter = `blur(${Math.max(1.5, w / 380).toFixed(1)}px)`; // tepi halus
    pc.drawImage(mask, 0, 0, w, h);
    pc.filter = 'none';
    // Kencangkan tepi sedikit ke dalam agar warna latar asli (halo) tidak ikut
    const id = pc.getImageData(0, 0, w, h), d = id.data, lut = new Uint8ClampedArray(256);
    for (let i = 0; i < 256; i++) { const t = Math.min(1, Math.max(0, (i / 255 - .42) / .46)); lut[i] = Math.round(t * t * (3 - 2 * t) * 255); }
    for (let i = 3; i < d.length; i += 4) d[i] = lut[d[i]];
    pc.putImageData(id, 0, 0);
    pc.globalCompositeOperation = 'source-in';
    pc.drawImage(photo, 0, 0);
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    const ctx = out.getContext('2d');
    if (bg.id === 'blur') {
      ctx.filter = `blur(${Math.round(w / 55)}px)`;
      ctx.drawImage(photo, -w * .04, -h * .04, w * 1.08, h * 1.08);
      ctx.filter = 'none';
    } else ctx.drawImage(PB.getBackgroundCanvas(bg, w, h), 0, 0, w, h);
    ctx.drawImage(person, 0, 0);
    return out;
  }

  Object.assign(window.PB, { cam, seg, camera: { start, stop, listCameras, loadSegmenter, renderPreview, capture, maskFor, composite } });
})();
