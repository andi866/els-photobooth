/* Worker deteksi wajah (MediaPipe Face Landmarker) — berjalan di thread terpisah
 * agar tampilan kamera tidak pernah tertahan oleh deteksi (sebelumnya 30–80 ms per deteksi di thread utama).
 * Pesan masuk : { type:'init', base, model, faces } | { type:'detect', bitmap, ts }
 * Pesan keluar: { type:'ready', delegate } | { type:'error', msg } | { type:'result', faces:Float32Array[], ms, ts } */
let landmarker = null;

async function init(d) {
  try {
    const mp = await import(`${d.base}/vision_bundle.mjs`);
    const fileset = await mp.FilesetResolver.forVisionTasks(`${d.base}/wasm`);
    const make = delegate => mp.FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: d.model, delegate },
      runningMode: 'VIDEO', numFaces: d.faces,
      minFaceDetectionConfidence: .5, minFacePresenceConfidence: .5, minTrackingConfidence: .5
    });
    let delegate = 'GPU';
    try { landmarker = await make('GPU'); } catch (e) { delegate = 'CPU'; landmarker = await make('CPU'); }
    postMessage({ type: 'ready', delegate });
  } catch (e) {
    postMessage({ type: 'error', msg: String(e && e.message || e) });
  }
}

onmessage = e => {
  const d = e.data;
  if (d.type === 'init') { init(d); return; }
  if (d.type === 'detect') {
    const t0 = performance.now();
    let faces = [];
    try {
      const res = landmarker ? landmarker.detectForVideo(d.bitmap, d.ts) : null;
      faces = ((res && res.faceLandmarks) || []).map(lm => {
        const a = new Float32Array(lm.length * 2);
        for (let i = 0; i < lm.length; i++) { a[i * 2] = lm[i].x; a[i * 2 + 1] = lm[i].y; }
        return a;
      });
    } catch (err) { /* lewati bingkai ini */ }
    if (d.bitmap && d.bitmap.close) d.bitmap.close();
    postMessage({ type: 'result', faces, ms: performance.now() - t0, ts: d.ts, dw: d.dw, dh: d.dh }, faces.map(f => f.buffer));
  }
};
