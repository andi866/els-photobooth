/* Alur aplikasi photobooth: Home → Template → Kamera → Review → QR */
(function () {
  const S = PB.settings;
  const $ = id => document.getElementById(id);
  const state = { screen: 'home', layout: 'strip4', theme: 'korea', bg: 'none', filter: 'normal',
    shots: [], shooting: false, finalCanvas: null, finalBlob: null, uploadId: 0 };
  let backgrounds = PB.BACKGROUNDS.slice();
  let logoImg = null;

  const layout = () => PB.LAYOUTS.find(l => l.id === state.layout);
  const bgObj = () => backgrounds.find(b => b.id === state.bg) || backgrounds[0];
  const filterObj = () => PB.FILTERS.find(f => f.id === state.filter) || PB.FILTERS[0];
  const texts = () => ({ brand: S.brand, title: S.title, footer: S.footer, hashtag: S.hashtag, logo: logoImg });

  /* ---------- util ---------- */
  let toastT;
  function toast(msg, ms) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms || 3000);
  }
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  let audioCtx;
  function beep(freq, dur, type) {
    if (!S.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq; g.gain.setValueAtTime(.25, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(.001, audioCtx.currentTime + dur);
      o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur);
    } catch (e) { /* abaikan */ }
  }
  function shutterSound() {
    if (!S.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const len = audioCtx.sampleRate * .12, buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const s = audioCtx.createBufferSource(), g = audioCtx.createGain(); g.gain.value = .5;
      s.buffer = buf; s.connect(g).connect(audioCtx.destination); s.start();
    } catch (e) { /* abaikan */ }
  }

  /* ---------- navigasi ---------- */
  function show(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === 'screen-' + name));
    state.screen = name;
    if (name === 'camera') startPreview(); else stopPreview();
    if (name === 'home') { clearResultTimer(); state.shots = []; startHomeRotation(); } else stopHomeRotation();
    resetIdle();
  }
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => show(b.dataset.go)));

  /* ---------- idle: kembali ke home ---------- */
  let idleT;
  function resetIdle() {
    clearTimeout(idleT);
    if (['template', 'camera', 'review'].includes(state.screen)) {
      idleT = setTimeout(() => { if (!state.shooting) { show('home'); } }, 150000);
    }
  }
  document.addEventListener('pointerdown', resetIdle, true);

  /* ---------- HOME ---------- */
  let homeTimer, homeIdx = 0;
  const homeDemo = [['strip4', 'korea'], ['story4', 'doodle'], ['heart', 'coquette'], ['strip4', 'y2k'], ['grid', 'scrapbook'], ['story', 'noir'], ['heart', 'love'], ['strip', 'neon'], ['single', 'els-orange']];
  function startHomeRotation() {
    stopHomeRotation();
    const box = $('homePreview');
    const step = () => {
      const [l, t] = homeDemo[homeIdx++ % homeDemo.length];
      const c = PB.compose(document.createElement('canvas'), { layout: l, theme: t, texts: texts(), scale: .3 });
      c.style.opacity = 0; box.appendChild(c);
      requestAnimationFrame(() => requestAnimationFrame(() => { c.style.opacity = 1; }));
      while (box.children.length > 2) box.removeChild(box.firstChild);
    };
    step(); homeTimer = setInterval(step, 3500);
  }
  function stopHomeRotation() { clearInterval(homeTimer); }
  function refreshHomeBrand() {
    $('homeEyebrow').textContent = S.brand || '';
    $('homeLogo').innerHTML = S.logo ? `<img src="${S.logo}" alt="">` : '';
  }

  $('btnStart').addEventListener('click', async () => {
    beep(880, .08);
    show('template');
    if (!PB.cam.ready) {
      await PB.camera.start();
      if (PB.cam.demo) toast('Kamera tidak terdeteksi — mode demo. Cek izin kamera.', 5000);
    }
  });
  $('btnFullscreen').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {});
  });

  /* ---------- TEMPLATE ---------- */
  function buildLayoutTabs() {
    $('layoutTabs').innerHTML = '';
    PB.LAYOUTS.forEach(l => {
      const b = document.createElement('button');
      b.className = 'layout-tab' + (l.id === state.layout ? ' active' : '');
      const [cols, rows] = l.icon;
      b.innerHTML = `<span class="ico" style="grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},1fr)">${'<i></i>'.repeat(cols * rows)}</span><span>${l.name}<small>${l.desc}</small></span>`;
      b.onclick = () => { state.layout = l.id; buildLayoutTabs(); buildTemplateGrid(); };
      $('layoutTabs').appendChild(b);
    });
  }
  function buildTemplateGrid() {
    const grid = $('templateGrid'); grid.innerHTML = '';
    PB.THEMES.forEach(t => {
      const card = document.createElement('button');
      card.className = 'tpl-card' + (t.id === state.theme ? ' active' : '');
      card.appendChild(PB.compose(document.createElement('canvas'), { layout: state.layout, theme: t.id, texts: texts(), scale: .2 }));
      const sp = document.createElement('span'); sp.textContent = t.name; card.appendChild(sp);
      card.onclick = () => {
        state.theme = t.id;
        grid.querySelectorAll('.tpl-card').forEach(c => c.classList.remove('active')); card.classList.add('active');
      };
      card.ondblclick = () => goCamera();
      grid.appendChild(card);
    });
  }
  function goCamera() { state.shots = []; show('camera'); }
  $('btnToCamera').addEventListener('click', goCamera);

  /* ---------- KAMERA ---------- */
  const pv = $('previewCanvas'), pvCtx = pv.getContext('2d');
  let pvRaf = null;

  function sizePreview() {
    const L = layout(), box = $('previewBox'), stage = box.parentElement;
    const availW = stage.clientWidth - 32, availH = stage.clientHeight - 170;
    let w = availW, h = w / L.aspect;
    if (h > availH) { h = availH; w = h * L.aspect; }
    box.style.width = Math.max(200, w) + 'px'; box.style.height = Math.max(200 / L.aspect, h) + 'px';
    const iw = Math.min(960, Math.round(Math.max(200, w) * (window.devicePixelRatio > 1 ? 1.5 : 1)));
    pv.width = iw; pv.height = Math.round(iw / L.aspect);
  }
  window.addEventListener('resize', () => { if (state.screen === 'camera') sizePreview(); });

  function startPreview() {
    stopPreview();
    requestAnimationFrame(sizePreview);
    $('camTitle').textContent = `${layout().name} · ${PB.THEMES.find(t => t.id === state.theme).name}`;
    $('shotCounter').textContent = '';
    $('countdown').textContent = '';
    renderThumbs();
    updateSegBadge();
    const loop = () => {
      if (PB.cam.ready) {
        if (bgObj().id !== 'none') PB.camera.updateMask();
        PB.camera.render(pvCtx, pv.width, pv.height, bgObj(), layout().aspect);
      }
      $('demoNote').hidden = !PB.cam.demo;
      pvRaf = requestAnimationFrame(loop);
    };
    loop();
  }
  function stopPreview() { if (pvRaf) cancelAnimationFrame(pvRaf); pvRaf = null; }

  function updateSegBadge() {
    const b = $('segBadge'), st = PB.seg.status;
    if (bgObj().id === 'none' || st === 'ready') { b.hidden = true; return; }
    b.hidden = false;
    b.textContent = st === 'error' ? 'Latar virtual tidak tersedia (cek internet)' : 'Memuat AI latar…';
  }

  function buildBgGrid() {
    const g = $('bgGrid'); g.innerHTML = '';
    backgrounds.forEach(bg => {
      const b = document.createElement('button');
      b.className = 'bg-chip' + (bg.id === state.bg ? ' active' : '');
      if (bg.id === 'none' || bg.id === 'blur') {
        const c = document.createElement('canvas'); c.width = c.height = 120; const x = c.getContext('2d');
        const gr = x.createLinearGradient(0, 0, 120, 120);
        gr.addColorStop(0, bg.id === 'none' ? '#cfc6be' : '#a5b4fc'); gr.addColorStop(1, bg.id === 'none' ? '#8f8379' : '#6366f1');
        x.fillStyle = gr; x.fillRect(0, 0, 120, 120);
        x.fillStyle = '#fff'; x.font = '44px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(bg.id === 'none' ? '📷' : '💧', 60, 52);
        b.appendChild(c);
      } else b.appendChild(cloneCanvas(PB.getBackgroundCanvas(bg, 160, 160)));
      const sp = document.createElement('span'); sp.textContent = bg.name; b.appendChild(sp);
      b.onclick = () => {
        state.bg = bg.id; g.querySelectorAll('.bg-chip').forEach(c => c.classList.remove('active')); b.classList.add('active');
        if (bg.id !== 'none' && PB.seg.status === 'idle') PB.camera.loadSegmenter().then(updateSegBadge);
        updateSegBadge();
      };
      g.appendChild(b);
    });
  }
  function cloneCanvas(src) { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); return c; }

  function buildFilterRow() {
    const r = $('filterRow'); r.innerHTML = '';
    PB.FILTERS.forEach(f => {
      const b = document.createElement('button'); b.className = 'chip' + (f.id === state.filter ? ' active' : ''); b.textContent = f.name;
      b.onclick = () => { state.filter = f.id; r.querySelectorAll('.chip').forEach(c => c.classList.remove('active')); b.classList.add('active'); applyPreviewFilter(); };
      r.appendChild(b);
    });
    applyPreviewFilter();
  }
  function applyPreviewFilter() { pv.style.filter = filterObj().css === 'none' ? '' : filterObj().css; }

  function renderThumbs() {
    const t = $('shotThumbs'); t.innerHTML = '';
    state.shots.forEach(s => { const c = cloneCanvasSmall(s); t.appendChild(c); });
  }
  function cloneCanvasSmall(src) {
    const c = document.createElement('canvas'); c.height = 108; c.width = Math.round(108 * src.width / src.height);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); c.style.filter = pv.style.filter; return c;
  }

  async function countdown(n) {
    const el = $('countdown');
    for (let i = n; i > 0; i--) {
      el.textContent = i; el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick');
      beep(i === 1 ? 990 : 660, .12);
      await sleep(1000);
    }
    el.textContent = ''; el.classList.remove('tick');
  }

  $('btnShoot').addEventListener('click', async () => {
    if (state.shooting || !PB.cam.ready) return;
    state.shooting = true; $('btnShoot').disabled = true; $('btnCamBack').disabled = true;
    state.shots = []; renderThumbs();
    const L = layout();
    try {
      for (let i = 0; i < L.shots; i++) {
        $('shotCounter').textContent = L.shots > 1 ? `Foto ${i + 1} dari ${L.shots}` : '';
        await countdown(Math.max(1, +S.countdown || 3));
        const shot = PB.camera.capture(bgObj(), L.aspect);
        shutterSound();
        const f = $('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
        state.shots.push(shot); renderThumbs();
        if (i < L.shots - 1) await sleep(1300);
      }
      await sleep(500);
      await buildFinal();
      show('review');
    } finally {
      state.shooting = false; $('btnShoot').disabled = false; $('btnCamBack').disabled = false;
    }
  });
  $('btnCamBack').addEventListener('click', () => show('template'));

  /* ---------- REVIEW ---------- */
  async function buildFinal() {
    await PB.fontsReady();
    state.finalCanvas = PB.compose(document.createElement('canvas'), {
      layout: state.layout, theme: state.theme, photos: state.shots, filter: filterObj().css, texts: texts(), scale: 1
    });
    state.finalBlob = null;
    $('reviewImg').src = state.finalCanvas.toDataURL('image/jpeg', .9);
    buildReviewTemplates();
  }
  function buildReviewTemplates() {
    const box = $('reviewTemplates'); box.innerHTML = '';
    PB.THEMES.forEach(t => {
      const b = document.createElement('button'); b.className = t.id === state.theme ? 'active' : '';
      b.appendChild(PB.compose(document.createElement('canvas'), { layout: state.layout, theme: t.id, photos: state.shots, filter: filterObj().css, texts: texts(), scale: .14 }));
      b.appendChild(document.createTextNode(t.name));
      b.onclick = async () => { state.theme = t.id; await buildFinal(); };
      box.appendChild(b);
    });
  }
  $('btnRetake').addEventListener('click', () => { state.shots = []; show('camera'); });
  $('btnAccept').addEventListener('click', () => goResult());

  /* ---------- HASIL + QR ---------- */
  let resultTimer;
  function clearResultTimer() { clearInterval(resultTimer); resultTimer = null; }

  async function goResult() {
    show('result');
    $('resultImg').src = $('reviewImg').src;
    $('printImg').src = $('reviewImg').src;
    state.finalBlob = await new Promise(r => state.finalCanvas.toBlob(r, 'image/jpeg', .93));
    startResultTimer();
    doUpload();
  }

  function startResultTimer() {
    clearResultTimer();
    let left = Math.max(20, +S.resetSeconds || 90);
    const tick = () => {
      $('autoReset').textContent = `Kembali ke awal dalam ${left} detik`;
      if (left-- <= 0) { clearResultTimer(); show('home'); }
    };
    tick(); resultTimer = setInterval(tick, 1000);
  }
  $('screen-result').addEventListener('pointerdown', () => { if (resultTimer) startResultTimer(); });

  function setQrState(kind, msg) {
    $('qrLoading').hidden = kind !== 'loading';
    $('qrCanvas').hidden = kind !== 'qr';
    $('qrError').hidden = kind !== 'error';
    if (kind === 'error') $('qrError').innerHTML = msg;
  }

  function blobToDataUrl(blob) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
  }
  function baseUrl() { return (S.gasUrl || '').trim().split('?')[0]; }

  async function postServer(payload) {
    const res = await fetch(baseUrl(), { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) });
    const txt = await res.text();
    let j; try { j = JSON.parse(txt); } catch (e) { throw new Error('Respons server tidak valid (cek akses Web App: "Siapa saja").'); }
    if (!j.ok) throw new Error(j.error || 'Server menolak');
    return j;
  }

  async function doUpload() {
    const myId = ++state.uploadId;
    $('qrNote').textContent = '';
    if (!baseUrl() || !S.uploadKey) {
      setQrState('error', '<b>QR belum aktif di perangkat ini.</b><br>Admin: buka <b>link setup kiosk</b> sekali di browser ini, atau isi <b>Kunci upload</b> di ⚙ Pengaturan.<br>Sementara, gunakan tombol Cetak / Unduh.');
      return;
    }
    setQrState('loading');
    try {
      const image = await blobToDataUrl(state.finalBlob);
      const j = await postServer({ action: 'upload', key: S.uploadKey, image, layout: state.layout, theme: state.theme });
      if (myId !== state.uploadId) return;
      const url = baseUrl() + '?id=' + encodeURIComponent(j.id);
      drawQr(url);
      setQrState('qr');
      $('qrNote').textContent = j.retentionDays ? `Foto tersedia selama ${j.retentionDays} hari.` : '';
    } catch (e) {
      if (myId !== state.uploadId) return;
      console.error(e);
      const msg = /kunci/i.test(e.message || '') ? 'Kunci upload di perangkat ini salah — buka lagi link setup kiosk.' : (e.message || String(e));
      setQrState('error', 'Gagal membuat QR: ' + escapeHtml(msg) + '<br><button class="btn btn-ghost sm" id="btnRetryUpload">Coba lagi</button>');
      const rb = $('btnRetryUpload'); if (rb) rb.onclick = doUpload;
    }
  }
  function escapeHtml(s) { return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  function drawQr(url) {
    if (typeof qrcode !== 'function') throw new Error('Pustaka QR tidak termuat (cek internet)');
    const qr = qrcode(0, 'M'); qr.addData(url); qr.make();
    const n = qr.getModuleCount(), margin = 3, px = Math.floor(520 / (n + margin * 2));
    const c = $('qrCanvas'); c.width = c.height = px * (n + margin * 2);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#1d1a24';
    for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) if (qr.isDark(r, col)) x.fillRect((col + margin) * px, (r + margin) * px, px, px);
  }

  $('btnPrint').addEventListener('click', () => window.print());
  $('btnDownloadLocal').addEventListener('click', () => {
    if (!state.finalBlob) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(state.finalBlob);
    a.download = `ELS-Photobooth-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.jpg`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
  $('btnFinish').addEventListener('click', () => { state.uploadId++; show('home'); toast('Terima kasih! 🧡'); });

  /* ---------- ADMIN ---------- */
  const modal = $('adminModal');
  $('btnAdmin').addEventListener('click', () => {
    modal.hidden = false; $('pinView').hidden = false; $('settingsView').hidden = true;
    $('pinInput').value = ''; setTimeout(() => $('pinInput').focus(), 50);
  });
  modal.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => { modal.hidden = true; }));
  function checkPin() {
    if ($('pinInput').value === String(S.pin || '1234')) { $('pinView').hidden = true; $('settingsView').hidden = false; fillSettings(); }
    else { toast('PIN salah'); $('pinInput').value = ''; }
  }
  $('btnPinOk').addEventListener('click', checkPin);
  $('pinInput').addEventListener('keydown', e => { if (e.key === 'Enter') checkPin(); });

  async function fillSettings() {
    $('sGasUrl').value = S.gasUrl; $('sKey').value = S.uploadKey;
    $('sBrand').value = S.brand; $('sTitle').value = S.title; $('sFooter').value = S.footer; $('sHashtag').value = S.hashtag;
    $('sLogoPreview').src = S.logo || '';
    $('sRes').value = S.resolution; $('sCountdown').value = S.countdown; $('sReset').value = S.resetSeconds;
    $('sMirror').checked = !!S.mirror; $('sSound').checked = !!S.sound; $('sMask').value = S.maskMode; $('sPin').value = '';
    const cams = await PB.camera.listCameras();
    $('sCamera').innerHTML = '<option value="">Otomatis (kamera depan)</option>' +
      cams.map((c, i) => `<option value="${c.deviceId}">${escapeHtml(c.label || 'Kamera ' + (i + 1))}</option>`).join('');
    $('sCamera').value = S.cameraId || '';
    renderCustomBgList();
  }

  $('sLogo').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try { $('sLogoPreview').src = await PB.fileToDataUrl(f, 600, 'image/png'); } catch (err) { toast(err.message); }
  });
  $('btnLogoRemove').addEventListener('click', () => { $('sLogoPreview').removeAttribute('src'); });

  $('sBgUpload').addEventListener('change', async e => {
    for (const f of e.target.files) {
      try {
        const data = await PB.fileToDataUrl(f, 1920, 'image/jpeg', .9);
        await PB.bgStore.put({ id: 'custom-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), name: f.name.replace(/\.[^.]+$/, '').slice(0, 18), data });
      } catch (err) { toast('Gagal: ' + err.message); }
    }
    e.target.value = '';
    await loadCustomBackgrounds(); renderCustomBgList();
  });
  async function renderCustomBgList() {
    const list = await PB.bgStore.all(), box = $('customBgList'); box.innerHTML = '';
    if (!list.length) box.innerHTML = '<span class="small muted">Belum ada.</span>';
    list.forEach(item => {
      const d = document.createElement('div');
      d.innerHTML = `<img src="${item.data}" alt=""><button title="Hapus">✕</button>`;
      d.querySelector('button').onclick = async () => { await PB.bgStore.remove(item.id); PB.clearBgCache(item.id); await loadCustomBackgrounds(); renderCustomBgList(); };
      box.appendChild(d);
    });
  }

  $('btnTestServer').addEventListener('click', async () => {
    const out = $('testResult'); out.textContent = 'Menghubungi…';
    const prev = { url: S.gasUrl, key: S.uploadKey };
    S.gasUrl = $('sGasUrl').value.trim(); S.uploadKey = $('sKey').value.trim();
    try { const j = await postServer({ action: 'ping', key: S.uploadKey }); out.textContent = '✅ Terhubung' + (j.folder ? ' — folder: ' + j.folder : ''); }
    catch (e) { out.textContent = '❌ ' + e.message; }
    finally { S.gasUrl = prev.url; S.uploadKey = prev.key; }
  });

  $('btnSaveSettings').addEventListener('click', async () => {
    const camChanged = S.cameraId !== $('sCamera').value || S.resolution !== $('sRes').value;
    Object.assign(S, {
      gasUrl: $('sGasUrl').value.trim(), uploadKey: $('sKey').value.trim(),
      brand: $('sBrand').value.trim(), title: $('sTitle').value.trim(), footer: $('sFooter').value.trim(), hashtag: $('sHashtag').value.trim(),
      logo: $('sLogoPreview').getAttribute('src') || '',
      cameraId: $('sCamera').value, resolution: $('sRes').value,
      countdown: Math.min(10, Math.max(1, +$('sCountdown').value || 3)), resetSeconds: Math.min(600, Math.max(20, +$('sReset').value || 90)),
      mirror: $('sMirror').checked, sound: $('sSound').checked, maskMode: $('sMask').value
    });
    if ($('sPin').value.trim()) S.pin = $('sPin').value.trim();
    if (!PB.saveSettings()) toast('Penyimpanan penuh — coba logo lebih kecil');
    await loadLogo(); refreshHomeBrand();
    if (camChanged && PB.cam.ready) await PB.camera.start();
    modal.hidden = true; toast('Pengaturan disimpan ✓');
    if (state.screen === 'home') startHomeRotation();
  });

  /* ---------- init ---------- */
  async function loadLogo() {
    logoImg = null;
    if (S.logo) try { logoImg = await PB.loadImage(S.logo); } catch (e) { logoImg = null; }
  }
  async function loadCustomBackgrounds() {
    const list = await PB.bgStore.all();
    const customs = [];
    for (const item of list) { try { customs.push({ id: item.id, name: item.name, img: await PB.loadImage(item.data) }); } catch (e) { /* lewati */ } }
    backgrounds = PB.BACKGROUNDS.concat(customs);
    if (!backgrounds.find(b => b.id === state.bg)) state.bg = 'none';
    buildBgGrid();
  }
  async function keepAwake() {
    try { if ('wakeLock' in navigator) await navigator.wakeLock.request('screen'); } catch (e) { /* abaikan */ }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });

  async function init() {
    await loadLogo();
    refreshHomeBrand();
    await PB.fontsReady();
    buildLayoutTabs(); buildTemplateGrid(); buildFilterRow();
    await loadCustomBackgrounds();
    show('home');
    keepAwake();
    if (PB.keyFromLink) toast('Kunci server tersimpan ✓ QR aktif di perangkat ini', 5000);
    PB.camera.loadSegmenter(); // muat AI latar di belakang layar
  }
  window.PBApp = { state, show, compose: () => buildFinal() };
  init();
})();
