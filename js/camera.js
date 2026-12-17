/* Kamera + pemisahan orang dari latar (MediaPipe Selfie Segmenter, berjalan di browser) */
(function () {
  const S = PB.settings;
  const video = document.getElementById('video');
  const MP_VER = '0.10.14';
  const MP_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}`;
  const MODEL = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite';

  const cam = { stream: null, demo: false, ready: false, source: video, srcW: 0, srcH: 0 };
  const seg = { status: 'idle', segmenter: null, maskCanvas: null, maskCtx: null, maskData: null, invert: false, lastTs: 0, input: null, inputCtx: null };
  const work = { person: document.createElement('canvas'), tmp: document.createElement('canvas') };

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

  /* ---------- Segmentasi ---------- */
  async function loadSegmenter() {
    if (seg.status === 'loading' || seg.status === 'ready') return seg.status;
    seg.status = 'loading';
    try {
      const mp = await import(`${MP_BASE}/vision_bundle.mjs`);
      const fileset = await mp.FilesetResolver.forVisionTasks(`${MP_BASE}/wasm`);
      const make = delegate => mp.ImageSegmenter.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL, delegate },
        runningMode: 'VIDEO', outputCategoryMask: false, outputConfidenceMasks: true
      });
      try { seg.segmenter = await make('GPU'); } catch (e) { console.warn('GPU gagal, pakai CPU', e); seg.segmenter = await make('CPU'); }
      seg.status = 'ready';
    } catch (e) {
      console.warn('Segmenter gagal dimuat', e);
      seg.status = 'error'; seg.error = e;
    }
    return seg.status;
  }

  /* Jalankan segmentasi pada frame sekarang -> perbarui seg.maskCanvas */
  function updateMask() {
    if (seg.status !== 'ready' || !cam.srcW) return false;
    const iw = 384, ih = Math.round(384 * cam.srcH / cam.srcW);
    if (!seg.input) { seg.input = document.createElement('canvas'); seg.inputCtx = seg.input.getContext('2d', { willReadFrequently: false }); }
    if (seg.input.width !== iw || seg.input.height !== ih) { seg.input.width = iw; seg.input.height = ih; }
    seg.inputCtx.drawImage(cam.source, 0, 0, iw, ih);
    let ts = performance.now(); if (ts <= seg.lastTs) ts = seg.lastTs + 1; seg.lastTs = ts;
    try {
      seg.segmenter.segmentForVideo(seg.input, ts, result => {
        const m = result.confidenceMasks && result.confidenceMasks[0];
        if (!m) return;
        const mw = m.width, mh = m.height, arr = m.getAsFloat32Array();
        if (!seg.maskCanvas) { seg.maskCanvas = document.createElement('canvas'); seg.maskCtx = seg.maskCanvas.getContext('2d'); }
        if (seg.maskCanvas.width !== mw || seg.maskCanvas.height !== mh) { seg.maskCanvas.width = mw; seg.maskCanvas.height = mh; seg.maskData = seg.maskCtx.createImageData(mw, mh); }
        decideInvert(arr, mw, mh);
        const d = seg.maskData.data, inv = seg.invert;
        for (let i = 0, n = arr.length; i < n; i++) {
          let v = inv ? 1 - arr[i] : arr[i];
          v = v < .35 ? 0 : v > .65 ? 1 : (v - .35) / .3; // tepi lebih tegas
          d[i * 4 + 3] = v * 255;
        }
        seg.maskCtx.putImageData(seg.maskData, 0, 0);
      });
      return true;
    } catch (e) { console.warn('segmentForVideo', e); return false; }
  }

  /* Model bisa mengeluarkan peluang "orang" atau "latar"; tentukan otomatis */
  function decideInvert(arr, w, h) {
    if (S.maskMode === 'normal') { seg.invert = false; return; }
    if (S.maskMode === 'invert') { seg.invert = true; return; }
    const at = (fx, fy) => arr[Math.floor(fy * (h - 1)) * w + Math.floor(fx * (w - 1))];
    const center = (at(.5, .75) + at(.45, .85) + at(.55, .85) + at(.5, .95)) / 4;
    const corners = (at(.03, .03) + at(.97, .03) + at(.03, .3) + at(.97, .3)) / 4;
    if (center > .6 && corners < .4) seg.invert = false;
    else if (center < .4 && corners > .6) seg.invert = true;
  }

  /* ---------- Render satu frame ke kanvas dengan rasio tertentu ---------- */
  function cropFor(aspect) {
    const sw0 = cam.srcW, sh0 = cam.srcH;
    let sw = sw0, sh = sw0 / aspect;
    if (sh > sh0) { sh = sh0; sw = sh0 * aspect; }
    return { sx: (sw0 - sw) / 2, sy: (sh0 - sh) / 2, sw, sh };
  }

  function drawSource(ctx, src, crop, scaleX, w, h, mirror) {
    ctx.save();
    if (mirror) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    ctx.drawImage(src, crop.sx * scaleX, crop.sy * scaleX, crop.sw * scaleX, crop.sh * scaleX, 0, 0, w, h);
    ctx.restore();
  }

  /**
   * @param ctx  konteks tujuan (ukuran w×h)
   * @param bg   objek latar dari PB.BACKGROUNDS / kustom
   */
  function render(ctx, w, h, bg, aspect) {
    if (!cam.srcW) return;
    const crop = cropFor(aspect), mirror = !!S.mirror;
    const useSeg = bg && bg.id !== 'none' && seg.status === 'ready' && seg.maskCanvas;
    if (!useSeg) { drawSource(ctx, cam.source, crop, 1, w, h, mirror); return; }

    const p = work.person;
    if (p.width !== w || p.height !== h) { p.width = w; p.height = h; }
    const pc = p.getContext('2d');
    pc.globalCompositeOperation = 'copy';
    pc.filter = `blur(${Math.max(1.5, w / 320).toFixed(1)}px)`;
    drawSource(pc, seg.maskCanvas, crop, seg.maskCanvas.width / cam.srcW, w, h, mirror);
    pc.filter = 'none';
    pc.globalCompositeOperation = 'source-in';
    drawSource(pc, cam.source, crop, 1, w, h, mirror);
    pc.globalCompositeOperation = 'source-over';

    if (bg.id === 'blur') {
      ctx.save(); ctx.filter = `blur(${Math.round(w / 60)}px)`;
      drawSource(ctx, cam.source, crop, 1, w, h, mirror);
      ctx.restore();
    } else {
      ctx.drawImage(PB.getBackgroundCanvas(bg, w, h), 0, 0, w, h);
    }
    ctx.drawImage(p, 0, 0);
  }

  /* Ambil foto resolusi penuh sesuai rasio slot */
  function capture(bg, aspect) {
    if (bg && bg.id !== 'none') updateMask();
    const crop = cropFor(aspect);
    const c = document.createElement('canvas');
    c.width = Math.round(crop.sw); c.height = Math.round(crop.sh);
    render(c.getContext('2d'), c.width, c.height, bg, aspect);
    return c;
  }

  Object.assign(window.PB, { cam, seg, camera: { start, stop, listCameras, loadSegmenter, updateMask, render, capture } });
})();
