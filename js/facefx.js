/* Filter wajah live (ala TikTok): pelacakan wajah MediaPipe Face Landmarker (di browser, maks. 4 wajah)
 * + aksesori yang menempel di wajah (js/face-items.js) + filter kecantikan WebGL (putih, halus, tirus, mata besar).
 * - Pratinjau: kanvas overlay transparan di atas <video> (ringan). Bila filter kecantikan aktif, video ditampilkan lewat WebGL.
 * - Foto: capture() menghasilkan foto yang sudah dipercantik (WebGL, resolusi penuh); aksesori disimpan terpisah di foto._fx
 *   (kanvas transparan) supaya tetap tampil di atas latar virtual yang dipasang di editor.
 * - Tidak memakai ctx.filter (tidak didukung iOS Safari). */
(function () {
  const S = PB.settings;
  const MP_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  const FACE_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
  const MOBILE = PB.cam.isMobile;
  const MAX_FACES = 4, MAX_WARP_FACES = 3;

  /* indeks titik wajah MediaPipe (478 titik) yang dipakai */
  const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
  const EYE_A = [33, 133, 159, 145], EYE_B = [263, 362, 386, 374];
  const JAW_A = [132, 58, 172, 136], JAW_B = [361, 288, 397, 365];
  const USED = Array.from(new Set(OVAL.concat(EYE_A, EYE_B, JAW_A, JAW_B, [105, 334, 1, 2, 4, 0, 13, 14, 61, 291, 50, 280, 168],
    (PB.MAKEUP && PB.MAKEUP.LANDMARKS) || [])));

  const fx = {
    status: 'idle', // idle | loading | ready | error
    active: [],     // id aksesori aktif
    beauty: Object.assign({ white: 0, smooth: 0, slim: 0, eyes: 0 }, S.beauty || {}),
    makeup: {},     // { lip:{id,k}, liner, shadow, blush, brow, lens }
    look: 'none',
    tracks: [],
    lastSeen: 0
  };
  let landmarker = null, loading = null, lastTs = 0, lastVidTime = -1, lastDet = 0, detMs = 12;
  let lastGlTime = -1, glShown = false;

  /* ---------- muat model ----------
   * Utama: deteksi di Web Worker (thread terpisah) → tampilan kamera tidak pernah tertahan.
   * Cadangan: deteksi di thread utama bila worker tidak didukung / gagal. */
  let worker = null, wBusy = false, wSent = 0;
  const canWorker = () => typeof Worker !== 'undefined' && typeof createImageBitmap === 'function' && !/[?&]noworker/.test(location.search);
  function loadWorker() {
    return new Promise((resolve, reject) => {
      let w;
      try { w = new Worker(new URL('js/face-worker.js?v=20261230b', location.href)); } catch (e) { reject(e); return; }
      const fail = e => { try { w.terminate(); } catch (x) { /* */ } reject(e); };
      const to = setTimeout(() => fail(new Error('worker timeout')), 45000);
      w.onerror = e => { clearTimeout(to); fail(new Error(e.message || 'worker error')); };
      w.onmessage = e => {
        const d = e.data;
        if (d.type === 'ready') {
          clearTimeout(to); worker = w;
          w.onerror = ev => { console.warn('face worker', ev.message); worker = null; wBusy = false; fx.status = 'idle'; };
          w.onmessage = onWorker; resolve();
        } else if (d.type === 'error') { clearTimeout(to); fail(new Error(d.msg)); }
      };
      w.postMessage({ type: 'init', base: MP_BASE, model: FACE_MODEL, faces: MAX_FACES });
    });
  }
  function onWorker(e) {
    const d = e.data; if (d.type !== 'result') return;
    wBusy = false;
    detMs = detMs * .8 + d.ms * .2;
    if (!ui.running) return;
    const now = performance.now(), dt = Math.max(.008, (now - lastDet) / 1000 || .033); lastDet = now;
    const faces = d.faces.map(a => { const lm = new Array(a.length / 2); for (let i = 0; i < lm.length; i++) lm[i] = { x: a[i * 2], y: a[i * 2 + 1] }; return lm; });
    update(faces, d.dw, d.dh, dt, now);
  }
  function load() {
    if (fx.status === 'ready') return Promise.resolve('ready');
    if (loading) return loading;
    fx.status = 'loading'; emit();
    loading = (async () => {
      if (canWorker()) {
        try { await loadWorker(); fx.status = 'ready'; loading = null; emit(); return fx.status; }
        catch (e) { console.warn('Face worker gagal, pakai thread utama', e); }
      }
      try {
        const mp = await import(`${MP_BASE}/vision_bundle.mjs`);
        const fileset = await mp.FilesetResolver.forVisionTasks(`${MP_BASE}/wasm`);
        const make = delegate => mp.FaceLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: FACE_MODEL, delegate },
          runningMode: 'VIDEO', numFaces: MAX_FACES,
          minFaceDetectionConfidence: .5, minFacePresenceConfidence: .5, minTrackingConfidence: .5
        });
        try { landmarker = await make('GPU'); } catch (e) { console.warn('Face GPU gagal, pakai CPU', e); landmarker = await make('CPU'); }
        fx.status = 'ready';
      } catch (e) {
        console.warn('Face landmarker gagal dimuat', e);
        fx.status = 'error'; fx.error = e;
      }
      loading = null; emit();
      return fx.status;
    })();
    return loading;
  }

  /* ---------- One Euro filter: halus saat diam, responsif saat bergerak ---------- */
  function OneEuro(minCut, beta) { this.minCut = minCut; this.beta = beta; this.x = null; this.dx = 0; }
  const alpha = (cut, dt) => { const r = 2 * Math.PI * cut * dt; return r / (r + 1); };
  OneEuro.prototype.f = function (v, dt) {
    if (this.x === null) { this.x = v; return v; }
    const dv = (v - this.x) / dt;
    this.dx += alpha(1, dt) * (dv - this.dx);
    const cut = this.minCut + this.beta * Math.abs(this.dx);
    this.x += alpha(cut, dt) * (v - this.x);
    return this.x;
  };

  /* ---------- deteksi per bingkai ---------- */
  const det = document.createElement('canvas'), detX = det.getContext('2d', { willReadFrequently: false });
  function detect(now) {
    const src = PB.cam.source;
    if ((!landmarker && !worker) || !src || !PB.cam.srcW) return;
    if (worker && wBusy) return;
    if (src.tagName === 'VIDEO') {
      if (src.readyState < 2 || !src.videoWidth) return;
      if (src.currentTime === lastVidTime) return;
      lastVidTime = src.currentTime;
    }
    const sw = src.videoWidth || src.width, sh = src.videoHeight || src.height;
    const k = Math.min(1, (MOBILE ? 384 : 512) / Math.max(sw, sh));
    const dw = Math.round(sw * k), dh = Math.round(sh * k);
    if (det.width !== dw || det.height !== dh) { det.width = dw; det.height = dh; }
    detX.drawImage(src, 0, 0, dw, dh);
    let ts = Math.max(lastTs + 1, Math.round(now)); lastTs = ts;
    if (worker) {
      wBusy = true; wSent = now;
      createImageBitmap(det).then(bitmap => {
        if (!worker) { bitmap.close && bitmap.close(); wBusy = false; return; }
        worker.postMessage({ type: 'detect', bitmap, ts, dw, dh }, [bitmap]);
      }, () => { wBusy = false; });
      return;
    }
    let res; const td = performance.now();
    try { res = landmarker.detectForVideo(det, ts); } catch (e) { console.warn('detectForVideo', e); return; }
    detMs = detMs * .8 + (performance.now() - td) * .2; // rata-rata lama deteksi → atur jeda otomatis
    const dt = Math.max(.008, (now - lastDet) / 1000 || .033); lastDet = now;
    update(res && res.faceLandmarks || [], dw, dh, dt, now);
  }

  /* cocokkan wajah baru dengan jejak lama (titik tengah terdekat) lalu haluskan */
  function update(faces, dw, dh, dt, now) {
    const cand = faces.map(lm => {
      const cx = (lm[1].x) * dw, cy = (lm[1].y) * dh;
      const w = Math.hypot((lm[234].x - lm[454].x) * dw, (lm[234].y - lm[454].y) * dh);
      return { lm, cx, cy, w };
    });
    const used = new Set();
    cand.forEach(c => {
      let best = null, bd = Infinity;
      fx.tracks.forEach(t => { if (used.has(t)) return; const d = Math.hypot(t.cx - c.cx, t.cy - c.cy); if (d < bd) { bd = d; best = t; } });
      if (!best || bd > Math.max(40, c.w * .7)) {
        best = { id: Math.random(), f: {}, pts: {}, born: now };
        fx.tracks.push(best);
      }
      used.add(best);
      best.cx = c.cx; best.cy = c.cy; best.seen = now;
      // ukuran wajah menentukan kepekaan filter (wajah kecil → lebih banyak penghalusan)
      // kecepatan dinilai relatif terhadap lebar wajah: 1 lebar wajah/detik → +6 Hz
      const beta = 6 / Math.max(40, c.w), minCut = 1.2;
      USED.forEach(i => {
        const p = c.lm[i]; let fl = best.f[i];
        if (!fl) fl = best.f[i] = [new OneEuro(minCut, beta), new OneEuro(minCut, beta)];
        fl[0].beta = fl[1].beta = beta;
        best.pts[i] = { x: fl[0].f(p.x * dw, dt) / dw, y: fl[1].f(p.y * dh, dt) / dh };
      });
    });
    // jejak yang hilang ditahan sebentar agar tidak berkedip
    fx.tracks = fx.tracks.filter(t => now - t.seen < 260);
    if (cand.length) fx.lastSeen = now;
  }
  const liveTracks = () => fx.tracks.filter(t => t.pts[1]).sort((a, b) => a.born - b.born);

  /* ---------- geometri wajah di ruang keluaran ---------- */
  // pemetaan titik ternormalisasi (sumber) → piksel keluaran (sesudah potong rasio & cermin)
  function mapper(crop, w, h, mir) {
    const sw = PB.cam.srcW, sh = PB.cam.srcH;
    return p => { let x = (p.x * sw - crop.sx) / crop.sw * w; if (mir) x = w - x; return { x, y: (p.y * sh - crop.sy) / crop.sh * h }; };
  }
  const avg = ps => ({ x: ps.reduce((s, p) => s + p.x, 0) / ps.length, y: ps.reduce((s, p) => s + p.y, 0) / ps.length });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function geom(track, map) {
    const P = i => map(track.pts[i]);
    P.raw = i => !!track.pts[i];
    let eA = avg(EYE_A.map(P)), eB = avg(EYE_B.map(P));
    if (eA.x > eB.x) { const t = eA; eA = eB; eB = t; } // eyeL = mata di kiri layar
    const O = { x: (eA.x + eB.x) / 2, y: (eA.y + eB.y) / 2 };
    const ang = Math.atan2(eB.y - eA.y, eB.x - eA.x), co = Math.cos(-ang), si = Math.sin(-ang);
    const L = p => { const dx = p.x - O.x, dy = p.y - O.y; return { x: dx * co - dy * si, y: dx * si + dy * co }; };
    const Li = i => L(P(i));
    const pair = (a, b) => { const A = Li(a), B = Li(b); return A.x <= B.x ? [A, B] : [B, A]; };
    const [earL, earR] = pair(234, 454), [cheekL, cheekR] = pair(50, 280), [mouthL, mouthR] = pair(61, 291);
    const top = Li(10), chin = Li(152);
    const W = dist(earL, earR), H = Math.max(1, chin.y - top.y);
    const lipUp = Li(13), lipLow = Li(14), nose = Li(1);
    const F = {
      W, H, E: dist(eA, eB), eyeL: L(eA), eyeR: L(eB),
      browY: (Li(105).y + Li(334).y) / 2, top, chin, headTop: { x: top.x, y: top.y - H * .26 },
      nose, noseBase: Li(2), lipTop: Li(0), lipUp, lipLow, mouthL, mouthR, cheekL, cheekR, earL, earR,
      oval: OVAL.map(Li), mouthOpen: Math.max(0, lipLow.y - lipUp.y) / H,
      yaw: (nose.x - (earL.x + earR.x) / 2) / (W / 2 || 1)
    };
    return { O, ang, F, P };
  }

  /* titik kendali warp (tirus & mata besar) di piksel keluaran */
  function warpCtrl(gs) {
    const b = fx.beauty, warps = [], eyes = [];
    gs.slice(0, MAX_WARP_FACES).forEach(g => {
      const W = g.F.W, P = g.P;
      if (b.slim > 0) {
        const M = { x: (P(1).x * .55 + P(152).x * .45), y: (P(1).y * .55 + P(152).y * .45) };
        JAW_A.concat(JAW_B).forEach((i, k) => {
          const j = P(i), dx = M.x - j.x, dy = M.y - j.y, d = Math.hypot(dx, dy) || 1;
          // maksimal dibuat halus (dulu .065 → terlalu tirus); kurva lembut agar 0–60% tetap natural
          const amt = W * .034 * (b.slim * (.6 + .4 * b.slim)) * (k % 4 === 0 ? .6 : 1);
          warps.push([j.x, j.y, dx / d * amt, dy / d * amt, W * .24]);
        });
      }
      if (b.eyes > 0) {
        [EYE_A, EYE_B].forEach(ids => { const c = avg(ids.map(P)); eyes.push([c.x, c.y, g.F.E * .42, .3 * b.eyes]); });
      }
    });
    return { warps, eyes };
  }

  /* posisi titik setelah warp kecantikan (kebalikan pemetaan shader, iterasi titik tetap) → makeup tetap pas di mata/rahang */
  function warpFn(ctrl) {
    if (!ctrl || (!ctrl.warps.length && !ctrl.eyes.length)) return p => p;
    const f = o => {
      let x = o.x, y = o.y;
      for (const e of ctrl.eyes.slice(0, 6)) { const dx = x - e[0], dy = y - e[1], l = (dx * dx + dy * dy) / (e[2] * e[2]); if (l < 1) { const s = 1 - e[3] * (1 - l) * (1 - l); x = e[0] + dx * s; y = e[1] + dy * s; } }
      const qx = x, qy = y;
      ctrl.warps.slice(0, 24).forEach(w => { const dx = qx - w[0], dy = qy - w[1], l = (dx * dx + dy * dy) / (w[4] * w[4]); if (l < 1) { const k = (1 - l) * (1 - l); x -= w[2] * k; y -= w[3] * k; } });
      return { x, y };
    };
    return s => { let o = { x: s.x, y: s.y }; for (let i = 0; i < 4; i++) { const q = f(o); o = { x: o.x + (s.x - q.x), y: o.y + (s.y - q.y) }; } return o; };
  }
  const makeupOn = () => !!(PB.MAKEUP && PB.MAKEUP.isOn(fx.makeup));
  /* gambar makeup semua wajah ke lapisan multiply (mul) & biasa (nor) */
  function drawMakeup(mul, nor, gs, ctrl, sc) {
    if (!makeupOn() || !gs.length) return;
    const wf = warpFn(ctrl);
    gs.forEach(g => {
      const cache = {};
      const P = i => cache[i] || (cache[i] = g.P.raw(i) ? wf(g.P(i)) : null);
      try { PB.MAKEUP.draw(mul, nor, P, fx.makeup, sc); } catch (e) { console.warn('makeup', e); }
    });
  }

  /* titik kendali warp dalam skala lain (kanvas GL lebih kecil dari overlay) */
  function scaleCtrl(c, k) {
    if (k === 1) return c;
    return { warps: c.warps.map(w => [w[0] * k, w[1] * k, w[2] * k, w[3] * k, w[4] * k]), eyes: c.eyes.map(e => [e[0] * k, e[1] * k, e[2] * k, e[3]]) };
  }

  /* ---------- WebGL kecantikan ---------- */
  const VS = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
  const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;
uniform sampler2D u_tex;
uniform vec4 u_crop;
uniform float u_mir;
uniform vec2 u_res;
uniform float u_white, u_smooth, u_rad;
uniform int u_nw, u_ne;
uniform vec4 u_w[24];
uniform float u_wr[3];
uniform vec4 u_e[6];
vec2 src(vec2 p){ vec2 u=p/u_res; if(u_mir>.5) u.x=1.-u.x; return u_crop.xy+u*u_crop.zw; }
float skin(vec3 c){
  float y=dot(c,vec3(.299,.587,.114));
  float cb=.5-.168736*c.r-.331264*c.g+.5*c.b;
  float cr=.5+.5*c.r-.418688*c.g-.081312*c.b;
  return smoothstep(.26,.31,cb)*(1.-smoothstep(.5,.54,cb))*smoothstep(.505,.545,cr)*(1.-smoothstep(.67,.71,cr))*smoothstep(.1,.22,y);
}
void main(){
  vec2 p=v*u_res;
  for(int i=0;i<6;i++){ if(i>=u_ne) break; vec2 d=p-u_e[i].xy; float l=dot(d,d)/(u_e[i].z*u_e[i].z); if(l<1.){ p=u_e[i].xy+d*(1.-u_e[i].w*(1.-l)*(1.-l)); } }
  vec2 q=p;
  for(int i=0;i<24;i++){ if(i>=u_nw) break; float r=u_wr[i/8]; vec2 d=q-u_w[i].xy; float l=dot(d,d)/(r*r); if(l<1.){ float k=(1.-l); p-=u_w[i].zw*k*k; } }
  vec3 c0=texture2D(u_tex,src(p)).rgb;
  float sk=skin(c0);
  vec3 col=c0;
  if(u_smooth>0.){
    vec3 acc=c0; float ws=1.;
    for(int i=0;i<24;i++){
      float ring=floor(float(i)/8.);
      float a=float(i)*.785398+ring*.3927;
      float rr=u_rad*(1.-ring*.3);
      vec3 c=texture2D(u_tex,src(p+vec2(cos(a),sin(a))*rr)).rgb;
      vec3 df=c-c0; float w=exp(-dot(df,df)*55.);
      acc+=c*w; ws+=w;
    }
    vec3 sm=acc/ws;
    col=mix(c0,sm,clamp(u_smooth*sk*1.15,0.,1.));
  }
  if(u_white>0.){
    float b=1.+u_white*3.2;
    vec3 wc=log(col*(b-1.)+1.)/log(b);
    col=mix(col,wc,mix(.3,1.,sk)*min(1.,u_white*1.1));
    col=mix(col,col*vec3(1.,.985,1.)+vec3(.012,0.,.018),sk*u_white*.8);
  }
  gl_FragColor=vec4(clamp(col,0.,1.),1.);
}`;
  function makeGL(canvas, keep) {
    let gl;
    try { gl = canvas.getContext('webgl', { premultipliedAlpha: false, preserveDrawingBuffer: !!keep, antialias: false, alpha: false }) || canvas.getContext('experimental-webgl'); }
    catch (e) { gl = null; }
    if (!gl) return null;
    const sh = (type, s) => { const o = gl.createShader(type); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const prog = gl.createProgram();
    try { gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); }
    catch (e) { console.warn('Shader kecantikan gagal', e); return null; }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return null; }
    gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    const U = {}; ['u_tex', 'u_crop', 'u_mir', 'u_res', 'u_white', 'u_smooth', 'u_rad', 'u_nw', 'u_ne', 'u_w', 'u_wr', 'u_e'].forEach(n => { U[n] = gl.getUniformLocation(prog, n); });
    const maxDim = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_VIEWPORT_DIMS)[0], gl.getParameter(gl.MAX_VIEWPORT_DIMS)[1]);
    const R = { canvas, gl, maxDim, lost: false };
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); R.lost = true; }, false);
    R.render = (source, crop, mir, w, h, ctrl, rad) => {
      if (R.lost) return false;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); } catch (e) { console.warn('tekstur', e); return false; }
      const sw = PB.cam.srcW, sh = PB.cam.srcH, b = fx.beauty;
      gl.uniform1i(U.u_tex, 0);
      gl.uniform4f(U.u_crop, crop.sx / sw, crop.sy / sh, crop.sw / sw, crop.sh / sh);
      gl.uniform1f(U.u_mir, mir ? 1 : 0);
      gl.uniform2f(U.u_res, w, h);
      gl.uniform1f(U.u_white, b.white); gl.uniform1f(U.u_smooth, b.smooth); gl.uniform1f(U.u_rad, rad);
      const W = new Float32Array(24 * 4), WR = new Float32Array(3), E = new Float32Array(6 * 4);
      const nw = Math.min(24, ctrl.warps.length), ne = Math.min(6, ctrl.eyes.length);
      for (let i = 0; i < nw; i++) { const c = ctrl.warps[i]; W.set([c[0], c[1], c[2], c[3]], i * 4); WR[Math.floor(i / 8)] = c[4]; }
      for (let i = 0; i < ne; i++) E.set(ctrl.eyes[i], i * 4);
      gl.uniform1i(U.u_nw, nw); gl.uniform1i(U.u_ne, ne);
      gl.uniform4fv(U.u_w, W); gl.uniform1fv(U.u_wr, WR); gl.uniform4fv(U.u_e, E);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return true;
    };
    return R;
  }
  let glView = null, glCap = null, glFailed = false;
  const beautyOn = () => { const b = fx.beauty; return b.white > 0 || b.smooth > 0 || b.slim > 0 || b.eyes > 0; };
  const anyOn = () => fx.active.length > 0 || beautyOn() || makeupOn();
  /* titik wajah hanya perlu bila ada aksesori, makeup, tirus atau mata besar (cerah/halus saja tidak butuh) */
  const needsFace = () => fx.active.length > 0 || makeupOn() || fx.beauty.slim > 0 || fx.beauty.eyes > 0;

  /* ---------- gambar aksesori ---------- */
  function drawItems(ctx, gs, t) {
    if (!fx.active.length || !gs.length) return;
    const items = (PB.FACE_ITEMS || []).filter(i => fx.active.includes(i.id)).sort((a, b) => a.z - b.z);
    gs.forEach(g => items.forEach(it => {
      ctx.save(); ctx.translate(g.O.x, g.O.y); ctx.rotate(g.ang);
      try { it.draw(ctx, g.F, t); } catch (e) { console.warn('item', it.id, e); }
      ctx.restore();
    }));
  }
  function geomsFor(crop, w, h) {
    const map = mapper(crop, w, h, PB.cam.mirrored());
    return liveTracks().map(t => geom(t, map)).filter(g => g.F.W > 4);
  }
  const smoothRadius = (gs, w, h) => gs.length ? Math.max(1.5, Math.max(...gs.map(g => g.F.W)) * .028) : Math.max(1.5, h * .005);

  /* ---------- pratinjau ---------- */
  const ui = { box: null, overlay: null, oc: null, glc: null, note: null, aspect: () => 1, running: false };
  let raf = null;
  function attach(opts) {
    ui.box = opts.box; ui.aspect = opts.aspect; ui.size = opts.size; ui.note = opts.note;
    ui.glc = document.createElement('canvas'); ui.glc.className = 'fx-gl'; ui.glc.hidden = true;
    ui.overlay = document.createElement('canvas'); ui.overlay.className = 'fx-layer';
    ui.oc = ui.overlay.getContext('2d');
    ui.mk = document.createElement('canvas'); ui.mk.className = 'fx-layer fx-makeup'; // dicampur multiply lewat CSS
    ui.mkc = ui.mk.getContext('2d');
    const ref = opts.before || null;
    ui.box.insertBefore(ui.glc, ref); ui.box.insertBefore(ui.mk, ref); ui.box.insertBefore(ui.overlay, ref);
  }
  let loadTimer = 0;
  function start() {
    ui.running = true; ui.since = performance.now(); lastGlTime = -1;
    // model wajah dimuat SETELAH kamera tampil mulus (tidak membuat layar tersendat saat masuk)
    clearTimeout(loadTimer);
    if (needsFace()) loadTimer = setTimeout(() => { const go = () => { if (ui.running) load(); }; window.requestIdleCallback ? requestIdleCallback(go, { timeout: 1500 }) : go(); }, MOBILE ? 900 : 500);
    if (!raf) raf = requestAnimationFrame(loop);
  }
  function stop() {
    ui.running = false; clearTimeout(loadTimer);
    if (raf) cancelAnimationFrame(raf); raf = null;
    if (ui.box) ui.box.classList.remove('beauty-on');
    if (ui.oc) ui.oc.clearRect(0, 0, ui.overlay.width, ui.overlay.height);
    if (ui.mkc) ui.mkc.clearRect(0, 0, ui.mk.width, ui.mk.height);
  }
  function loop(now) {
    raf = ui.running ? requestAnimationFrame(loop) : null;
    if (!ui.box || !PB.cam.ready) return;
    const on = anyOn(), face = needsFace();
    if (face && fx.status === 'idle' && now - (ui.since || 0) > (MOBILE ? 900 : 500)) load();
    // jeda deteksi menyesuaikan kemampuan perangkat: deteksi maks. ±30% waktu (HP lambat tetap mulus)
    const gap = worker ? (MOBILE ? 45 : 30) : Math.max(MOBILE ? 50 : 33, detMs * (MOBILE ? 3.5 : 3));
    if (worker && wBusy && now - wSent > 1500) wBusy = false; // jaga-jaga bila balasan worker hilang
    if (face && fx.status === 'ready' && now - lastDet >= gap) detect(now);
    render(now, on);
  }
  function render(now, on) {
    const [w, h] = ui.size(), ov = ui.overlay;
    if (ov.width !== w || ov.height !== h) { ov.width = w; ov.height = h; }
    if (ui.mk.width !== w || ui.mk.height !== h) { ui.mk.width = w; ui.mk.height = h; }
    ui.oc.clearRect(0, 0, w, h); ui.mkc.clearRect(0, 0, w, h);
    if (!on) { ui.box.classList.remove('beauty-on'); ui.glc.hidden = true; note(''); return; }
    const crop = PB.camera.cropFor(ui.aspect());
    const gs = (fx.status === 'ready' && now - fx.lastSeen < 400) ? geomsFor(crop, w, h) : [];
    // kecantikan via WebGL
    let gl = false;
    const ctrl = warpCtrl(gs);
    if (beautyOn() && !glFailed) {
      if (!glView || glView.lost) { glView = makeGL(ui.glc, false); if (!glView) glFailed = true; lastGlTime = -1; }
      if (glView) {
        // gambar ulang hanya saat ada bingkai video baru (video 30 fps ≠ layar 60 Hz → hemat setengah kerja GPU)
        const src = PB.cam.source, vt = src && src.tagName === 'VIDEO' ? src.currentTime : now;
        if (vt !== lastGlTime || !glShown) {
          lastGlTime = vt;
          const k = Math.min(1, glView.maxDim / Math.max(w, h), (MOBILE ? 900 : 1600) / Math.max(w, h));
          glShown = glView.render(src, crop, PB.cam.mirrored(), Math.round(w * k), Math.round(h * k), scaleCtrl(ctrl, k), smoothRadius(gs, w, h) * k);
        }
        gl = glShown;
      }
    } else glShown = false;
    ui.glc.hidden = !gl; ui.box.classList.toggle('beauty-on', gl);
    drawMakeup(ui.mkc, ui.oc, gs, gl ? ctrl : null, 1);
    drawItems(ui.oc, gs, now / 1000);
    // petunjuk
    if (fx.status === 'loading') note('⏳ Memuat filter wajah…');
    else if (fx.status === 'error') note('Filter wajah butuh internet — coba lagi nanti');
    else if ((fx.active.length || makeupOn()) && !gs.length && performance.now() - (fx.startedAt || 0) > 1500) note('🙂 Arahkan wajah ke kamera');
    else note('');
  }
  function note(t) { if (ui.note && ui.note.textContent !== t) { ui.note.textContent = t; ui.note.hidden = !t; } }

  /* ---------- jepret dengan efek ---------- */
  function capture(aspect, maxW) {
    if (!anyOn()) return PB.camera.capture(aspect, maxW);
    const crop = PB.camera.cropFor(aspect), k = maxW ? Math.min(1, maxW / crop.sw) : 1;
    let w = Math.round(crop.sw * k), h = Math.round(crop.sh * k), out = null;
    // deteksi ulang tepat pada bingkai yang dijepret (posisi aksesori pasti pas walau pratinjau sempat tersendat)
    if (fx.status === 'ready' && !worker && performance.now() - lastDet > 20) detect(performance.now());
    const live = fx.status === 'ready' && performance.now() - fx.lastSeen < 400;
    if (beautyOn() && !glFailed) {
      try {
        if (!glCap || glCap.lost) glCap = makeGL(document.createElement('canvas'), true);
        if (glCap) {
          const lim = Math.min(1, glCap.maxDim / Math.max(w, h)), W = Math.round(w * lim), H = Math.round(h * lim);
          const gs = live ? geomsFor(crop, W, H) : [];
          if (glCap.render(PB.cam.source, crop, PB.cam.mirrored(), W, H, warpCtrl(gs), smoothRadius(gs, W, H))) {
            out = document.createElement('canvas'); out.width = W; out.height = H;
            out.getContext('2d').drawImage(glCap.canvas, 0, 0);
          }
        }
      } catch (e) { console.warn('Jepret kecantikan gagal', e); out = null; }
    }
    const warped = !!out; // foto lewat WebGL (tirus/mata) → makeup ikut warp
    if (!out) out = PB.camera.capture(aspect, maxW);
    if (makeupOn() && live) { // makeup menyatu di foto (sebelum latar virtual)
      const gs = geomsFor(crop, out.width, out.height);
      if (gs.length) {
        const mul = document.createElement('canvas'); mul.width = out.width; mul.height = out.height;
        const nor = document.createElement('canvas'); nor.width = out.width; nor.height = out.height;
        drawMakeup(mul.getContext('2d'), nor.getContext('2d'), gs, warped ? warpCtrl(gs) : null, 1);
        const x = out.getContext('2d');
        x.save(); x.globalCompositeOperation = 'multiply'; x.drawImage(mul, 0, 0); x.restore();
        x.drawImage(nor, 0, 0);
      }
    }
    if (fx.active.length && live) {
      const gs = geomsFor(crop, out.width, out.height);
      if (gs.length) {
        const o = document.createElement('canvas'); o.width = out.width; o.height = out.height;
        drawItems(o.getContext('2d'), gs, performance.now() / 1000);
        out._fx = o;
      }
    }
    return out;
  }
  /* tempel lapisan aksesori ke salinan kanvas (foto asli tidak diubah) */
  function withOverlay(c, src) {
    const o = (src || c)._fx;
    if (!o) return c;
    const n = document.createElement('canvas'); n.width = c.width; n.height = c.height;
    const x = n.getContext('2d'); x.drawImage(c, 0, 0); x.drawImage(o, 0, 0, c.width, c.height);
    return n;
  }

  /* ---------- pilihan ---------- */
  const listeners = [];
  function emit() { listeners.forEach(f => { try { f(fx); } catch (e) { /* abaikan */ } }); }
  function toggle(id) {
    const it = (PB.FACE_ITEMS || []).find(i => i.id === id); if (!it) return;
    if (fx.active.includes(id)) fx.active = fx.active.filter(x => x !== id);
    else {
      fx.active = fx.active.filter(x => { const o = PB.FACE_ITEMS.find(i => i.id === x); return o && o.slot !== it.slot; });
      fx.active.push(id);
      fx.startedAt = performance.now();
      load();
    }
    emit();
  }
  function clearItems() { fx.active = []; emit(); }
  /* makeup: set satu bagian, pakai look siap pakai, atau hapus semua */
  function setMakeup(part, id, k) {
    const cur = fx.makeup[part] || {};
    fx.makeup[part] = { id: id === undefined ? cur.id : id, k: k === undefined ? (cur.k || .7) : Math.max(0, Math.min(1, k)) };
    if (!fx.makeup[part].id) delete fx.makeup[part];
    fx.look = 'custom';
    if (makeupOn()) { fx.startedAt = performance.now(); load(); }
    emit();
  }
  function setLook(id) {
    const pr = PB.MAKEUP && PB.MAKEUP.PRESETS.find(p => p.id === id); if (!pr) return;
    fx.makeup = {}; Object.keys(pr.set).forEach(part => { fx.makeup[part] = { id: pr.set[part][0], k: pr.set[part][1] }; });
    fx.look = id;
    if (makeupOn()) { fx.startedAt = performance.now(); load(); }
    emit();
  }
  function clearMakeup() { fx.makeup = {}; fx.look = 'none'; emit(); }
  function setBeauty(k, v) {
    fx.beauty[k] = Math.max(0, Math.min(1, v));
    S.beauty = Object.assign({}, fx.beauty); PB.saveSettings();
    if (needsFace()) load();
    emit();
  }

  PB.faceFx = { state: fx, load, attach, start, stop, capture, withOverlay, toggle, clearItems, setBeauty, beautyOn, anyOn, setMakeup, setLook, clearMakeup, makeupOn, needsFace, on: f => listeners.push(f) };
})();
