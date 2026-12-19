/* Alur aplikasi photobooth: Home → Template → Kamera → Review → QR */
(function () {
  const S = PB.settings;
  const $ = id => document.getElementById(id);
  const state = { screen: 'home', layout: 'strip4', theme: 'korea', bg: 'none', filter: 'normal',
    raw: [], shots: [], shooting: false, finalCanvas: null, finalBlob: null, uploadId: 0 };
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
    if (name === 'home') {
      clearResultTimer(); state.shots = [];
      const sp = seasonal(); if (sp && state.theme !== sp.id) { state.theme = sp.id; buildTemplateGrid(); } // pelanggan berikutnya langsung melihat tema hari spesial
      startHomeRotation();
    } else stopHomeRotation();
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
      const sp = seasonal(), demo = sp ? [['single', sp.id]].concat(homeDemo) : homeDemo;
      const [l, t] = demo[homeIdx++ % demo.length];
      const c = PB.compose(document.createElement('canvas'), { layout: l, theme: t, texts: texts(), scale: .3 });
      c.style.opacity = 0; box.appendChild(c);
      requestAnimationFrame(() => requestAnimationFrame(() => { c.style.opacity = 1; }));
      while (box.children.length > 2) box.removeChild(box.firstChild);
    };
    step(); homeTimer = setInterval(step, 3500);
  }
  function stopHomeRotation() { clearInterval(homeTimer); }
  function refreshHomeBrand() {
    const src = S.logo || PB.DEFAULT_LOGO;
    $('homeEyebrow').textContent = src ? '' : (S.brand || '');
    $('homeLogo').innerHTML = src ? `<img src="${src}" alt="ELS.ID"${S.logo ? '' : ' class="logo-white"'}>` : '';
  }

  $('btnStart').addEventListener('click', async () => {
    beep(880, .08);
    show('template');
    if (!PB.cam.ready) {
      await PB.camera.start();
      if (PB.cam.demo) toast('Kamera tidak terdeteksi — mode demo. Cek izin kamera.', 5000);
      updateFlip();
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
  const TPL_CATS = [['all', 'Semua'], ['spesial', '🎉 Hari Spesial'], ['tren', 'Tren & Lucu'], ['tech', 'Teknologi / IT'], ['elegan', 'Elegan & Minimal'], ['seru', 'Seru & Warna']];
  const BG_CATS = [['all', 'Semua'], ['studio', 'Studio'], ['estetik', 'Estetik'], ['tech', 'Teknologi'], ['spesial', 'Hari Spesial'], ['kota', 'Kota & Alam'], ['custom', 'Kustom']];
  const catOf = c => (c === 'tahunbaru' ? 'spesial' : c);
  /* Template musiman (mis. Hari Ibu 10–24 Des) tampil paling depan & bertanda */
  function inSeason(t) {
    if (!t.season) return false;
    const d = new Date(), md = (d.getMonth() + 1) * 100 + d.getDate(), [a, b] = t.season;
    return a <= b ? md >= a && md <= b : md >= a || md <= b;
  }
  function themeList(cat) {
    const list = PB.THEMES.filter(t => cat === 'all' || catOf(t.cat) === cat);
    return list.filter(inSeason).concat(list.filter(t => !inSeason(t)));
  }
  const seasonal = () => PB.THEMES.find(inSeason);
  let tplCat = 'all', reviewCat = 'all', bgCat = 'all';

  function buildCats(boxId, cats, current, onPick) {
    const box = $(boxId); box.innerHTML = '';
    cats.forEach(([id, name]) => {
      const b = document.createElement('button'); b.className = 'cat' + (id === current ? ' active' : ''); b.textContent = name;
      b.onclick = () => onPick(id); box.appendChild(b);
    });
  }
  /* Gambar thumbnail bertahap agar layar tidak macet */
  const lazyJobs = {};
  function renderLazy(key, jobs) {
    const my = lazyJobs[key] = (lazyJobs[key] || 0) + 1; let i = 0;
    const step = () => {
      if (my !== lazyJobs[key]) return;
      const t0 = performance.now();
      while (i < jobs.length && performance.now() - t0 < 24) jobs[i++]();
      if (i < jobs.length) setTimeout(step, 0);
    };
    setTimeout(step, 0);
  }
  const thumbCache = new Map();
  function templateThumb(layoutId, themeId) {
    const k = layoutId + '|' + themeId;
    if (!thumbCache.has(k)) thumbCache.set(k, PB.compose(document.createElement('canvas'), { layout: layoutId, theme: themeId, texts: texts(), scale: .2 }));
    const src = thumbCache.get(k), c = document.createElement('canvas');
    c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); return c;
  }

  function buildTemplateGrid() {
    buildCats('tplCats', TPL_CATS, tplCat, id => { tplCat = id; buildTemplateGrid(); });
    const grid = $('templateGrid'); grid.innerHTML = '';
    const jobs = [];
    themeList(tplCat).forEach(t => {
      const card = document.createElement('button');
      card.className = 'tpl-card' + (t.id === state.theme ? ' active' : '') + (inSeason(t) ? ' season' : '');
      const holder = document.createElement('div'); holder.className = 'thumb-holder';
      holder.style.aspectRatio = (layout().cw || 1200) + '/' + (layout().ch || 1800);
      card.appendChild(holder);
      const sp = document.createElement('span'); sp.textContent = t.name; card.appendChild(sp);
      card.onclick = () => {
        state.theme = t.id;
        grid.querySelectorAll('.tpl-card').forEach(c => c.classList.remove('active')); card.classList.add('active');
      };
      card.ondblclick = () => goCamera();
      grid.appendChild(card);
      jobs.push(() => holder.appendChild(templateThumb(state.layout, t.id)));
    });
    renderLazy('tpl', jobs);
  }
  function goCamera() { state.raw = []; state.shots = []; state.bg = 'none'; state.filter = 'normal'; show('camera'); }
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
    const iw = Math.min(1280, Math.round(Math.max(200, w) * (window.devicePixelRatio > 1 ? 1.5 : 1)));
    pv.width = iw; pv.height = Math.round(iw / L.aspect);
  }
  window.addEventListener('resize', () => { if (state.screen === 'camera') sizePreview(); });

  function startPreview() {
    stopPreview();
    requestAnimationFrame(sizePreview);
    const th = PB.THEMES.find(t => t.id === state.theme);
    $('camTitle').textContent = `${layout().name} · ${th ? th.name : ''}`;
    $('shotCounter').textContent = '';
    $('countdown').textContent = '';
    renderThumbs();
    updateFlip();
    const loop = () => {
      if (PB.cam.ready) PB.camera.renderPreview(pvCtx, pv.width, pv.height, layout().aspect);
      $('demoNote').hidden = !PB.cam.demo;
      pvRaf = requestAnimationFrame(loop);
    };
    loop();
  }
  function stopPreview() { if (pvRaf) cancelAnimationFrame(pvRaf); pvRaf = null; }

  /* Tombol ganti kamera depan/belakang */
  function updateFlip() {
    const c = PB.cam, b = $('btnFlip');
    b.hidden = c.demo || !(c.isMobile || c.count > 1);
    $('flipLabel').textContent = c.isMobile ? (c.facing === 'user' ? 'Depan' : 'Belakang') : 'Ganti';
    b.title = c.isMobile ? (c.facing === 'user' ? 'Sedang kamera depan — ketuk untuk kamera belakang' : 'Sedang kamera belakang — ketuk untuk kamera depan') : 'Ganti kamera';
  }
  $('btnFlip').addEventListener('click', async () => {
    if (state.shooting) return;
    const b = $('btnFlip'); b.disabled = true;
    try {
      await PB.camera.flip();
      if (PB.cam.demo) toast('Kamera tidak bisa dibuka. Cek izin kamera.', 4000);
      else if (PB.cam.isMobile) toast(PB.cam.facing === 'user' ? 'Kamera depan 🤳' : 'Kamera belakang 📷', 1500);
    } finally { b.disabled = false; updateFlip(); requestAnimationFrame(sizePreview); }
  });

  function cloneCanvas(src) { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); return c; }
  function smallCopy(src, h) {
    const c = document.createElement('canvas'); c.height = h; c.width = Math.round(h * src.width / src.height);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c;
  }
  function renderThumbs() {
    const t = $('shotThumbs'); t.innerHTML = '';
    (state.raw || []).forEach(s => t.appendChild(smallCopy(s, 108)));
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
    state.shooting = true; $('btnShoot').disabled = true; $('btnCamBack').disabled = true; $('btnFlip').disabled = true;
    state.raw = []; renderThumbs();
    const L = layout();
    try {
      for (let i = 0; i < L.shots; i++) {
        $('shotCounter').textContent = L.shots > 1 ? `Foto ${i + 1} dari ${L.shots}` : '';
        await countdown(Math.max(1, +S.countdown || 3));
        const shot = PB.camera.capture(L.aspect);
        shutterSound();
        const f = $('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
        state.raw.push(shot); renderThumbs();
        if (i < L.shots - 1) await sleep(1300);
      }
      await sleep(400);
      state.bg = 'none'; state.filter = 'normal'; state.shots = state.raw.slice();
      // siapkan masker orang di belakang layar agar ganti latar terasa cepat
      state.raw.forEach(p => PB.camera.maskFor(p).catch(() => {}));
      await buildFinal();
      openEditor();
    } finally {
      state.shooting = false; $('btnShoot').disabled = false; $('btnCamBack').disabled = false; $('btnFlip').disabled = false;
    }
  });
  $('btnCamBack').addEventListener('click', () => show('template'));

  /* ---------- REVIEW / EDITOR ---------- */
  let editTab = 'bg';
  function openEditor() {
    show('review');
    setTab(editTab);
    buildBgGrid(); buildFilterGrid();
  }
  function setTab(tab) {
    editTab = tab;
    document.querySelectorAll('#editTabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.tab-pane').forEach(p => { p.hidden = p.dataset.pane !== tab; });
    if (tab === 'tpl') buildReviewTemplates();
  }
  document.querySelectorAll('#editTabs button').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
  function busy(on) { $('reviewBusy').hidden = !on; }

  function bgThumb(bg) {
    if (bg.id === 'none' || bg.id === 'blur') {
      const c = document.createElement('canvas'); c.width = c.height = 120; const x = c.getContext('2d');
      const gr = x.createLinearGradient(0, 0, 120, 120);
      gr.addColorStop(0, bg.id === 'none' ? '#cfc6be' : '#a5b4fc'); gr.addColorStop(1, bg.id === 'none' ? '#8f8379' : '#6366f1');
      x.fillStyle = gr; x.fillRect(0, 0, 120, 120);
      x.fillStyle = '#fff'; x.font = '44px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(bg.id === 'none' ? '📷' : '💧', 60, 52);
      return c;
    }
    return cloneCanvas(PB.getBackgroundCanvas(bg, 160, 160));
  }
  function bgCategory(bg) {
    if (bg.cat) return catOf(bg.cat);
    if (bg.img) return 'custom';
    return ({ 'studio-orange': 'studio', 'studio-white': 'studio', 'studio-dark': 'studio', bokeh: 'estetik', synth: 'estetik',
      sunset: 'kota', pastel: 'estetik', aurora: 'kota', tech: 'tech', snow: 'spesial' })[bg.id] || 'basic';
  }
  function buildBgGrid() {
    buildCats('bgCats', BG_CATS, bgCat, id => { bgCat = id; buildBgGrid(); });
    const g = $('bgGrid'); g.innerHTML = '';
    const jobs = [];
    backgrounds.filter(bg => { const c = bgCategory(bg); return c === 'basic' || bgCat === 'all' || c === bgCat; }).forEach(bg => {
      const b = document.createElement('button');
      b.className = 'bg-chip' + (bg.id === state.bg ? ' active' : '');
      const sp = document.createElement('span'); sp.textContent = bg.name; b.appendChild(sp);
      jobs.push(() => b.insertBefore(bgThumb(bg), sp));
      b.onclick = async () => {
        state.bg = bg.id; g.querySelectorAll('.bg-chip').forEach(c => c.classList.remove('active')); b.classList.add('active');
        await refresh();
      };
      g.appendChild(b);
    });
    renderLazy('bg', jobs);
  }
  function markBg() { $('bgGrid').querySelectorAll('.bg-chip').forEach(c => c.classList.toggle('active', c.textContent === bgObj().name)); }

  function buildFilterGrid() {
    const r = $('filterRow'); r.innerHTML = '';
    const sample = state.shots[0];
    PB.FILTERS.forEach(f => {
      const b = document.createElement('button'); b.className = 'filter-card' + (f.id === state.filter ? ' active' : '');
      if (sample) { const c = smallCopy(sample, 90); if (f.css !== 'none') c.style.filter = f.css; b.appendChild(c); }
      const sp = document.createElement('span'); sp.textContent = f.name; b.appendChild(sp);
      b.onclick = async () => {
        state.filter = f.id; r.querySelectorAll('.filter-card').forEach(c => c.classList.remove('active')); b.classList.add('active');
        await buildFinal();
      };
      r.appendChild(b);
    });
  }

  /* Terapkan latar ke foto asli */
  let refreshToken = 0;
  async function refresh() {
    const tk = ++refreshToken, bg = bgObj();
    if (bg.id === 'none') state.shots = state.raw.slice();
    else {
      busy(true);
      try {
        const masks = await Promise.all(state.raw.map(p => PB.camera.maskFor(p)));
        if (tk !== refreshToken) return;
        state.shots = state.raw.map((p, i) => PB.camera.composite(p, masks[i], bg));
      } catch (e) {
        toast(e.message || 'Latar gagal diterapkan');
        state.bg = 'none'; state.shots = state.raw.slice(); markBg();
      } finally { if (tk === refreshToken) busy(false); }
    }
    if (tk !== refreshToken) return;
    await buildFinal();
    buildFilterGrid();
  }

  async function buildFinal() {
    await PB.fontsReady();
    state.finalCanvas = PB.compose(document.createElement('canvas'), {
      layout: state.layout, theme: state.theme, photos: state.shots, filter: filterObj().css, texts: texts(), scale: 1
    });
    state.finalBlob = null;
    $('reviewImg').src = state.finalCanvas.toDataURL('image/jpeg', .9);
    if (editTab === 'tpl' && state.screen === 'review') buildReviewTemplates();
  }
  function buildReviewTemplates() {
    buildCats('reviewCats', TPL_CATS, reviewCat, id => { reviewCat = id; buildReviewTemplates(); });
    const box = $('reviewTemplates'); box.innerHTML = '';
    const jobs = [];
    themeList(reviewCat).forEach(t => {
      const b = document.createElement('button'); b.className = t.id === state.theme ? 'active' : '';
      const holder = document.createElement('div'); holder.className = 'thumb-holder';
      holder.style.aspectRatio = (layout().cw || 1200) + '/' + (layout().ch || 1800);
      b.appendChild(holder); b.appendChild(document.createTextNode(t.name));
      b.onclick = async () => {
        state.theme = t.id; box.querySelectorAll('button').forEach(x => x.classList.remove('active')); b.classList.add('active');
        await buildFinal();
      };
      box.appendChild(b);
      jobs.push(() => holder.appendChild(PB.compose(document.createElement('canvas'), { layout: state.layout, theme: t.id, photos: state.shots, filter: filterObj().css, texts: texts(), scale: .14 })));
    });
    renderLazy('review', jobs);
  }
  $('btnRetake').addEventListener('click', () => { state.raw = []; state.shots = []; show('camera'); });
  $('btnAccept').addEventListener('click', () => goResult());

  /* ---------- HASIL + QR ---------- */
  let resultTimer;
  function clearResultTimer() { clearInterval(resultTimer); resultTimer = null; }

  async function goResult() {
    show('result');
    // Di HP pelanggan sendiri: tombol utama "Simpan ke HP", QR jadi pilihan kedua
    const mob = PB.cam.isMobile;
    $('screen-result').classList.toggle('on-phone', mob);
    $('resultTitle').textContent = mob ? 'Foto kamu siap! 🎉' : 'Scan untuk download 📱';
    $('resultSub').textContent = mob ? 'Simpan langsung ke HP, atau scan QR dari HP lain.' : 'Arahkan kamera HP ke QR code di bawah.';
    $('btnDownloadLocal').textContent = mob ? '⬇ Simpan ke HP' : '⬇ Unduh di sini';
    $('btnDownloadLocal').className = 'btn ' + (mob ? 'btn-primary' : 'btn-ghost');
    $('btnFinish').className = 'btn ' + (mob ? 'btn-ghost' : 'btn-primary');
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
    if (!baseUrl()) {
      setQrState('error', '<b>QR belum aktif.</b><br>Admin: isi URL server di ⚙ Pengaturan.<br>Sementara, gunakan tombol Cetak / Unduh.');
      return;
    }
    setQrState('loading');
    try {
      const image = await blobToDataUrl(state.finalBlob);
      const j = await postServer({ action: 'upload', key: S.uploadKey, image, layout: state.layout, theme: state.theme });
      if (myId !== state.uploadId) return;
      const url = (S.downloadPage || PB.DEFAULTS.downloadPage) + '?id=' + encodeURIComponent(j.id);
      drawQr(url);
      setQrState('qr');
      $('qrNote').textContent = j.retentionDays ? `Foto tersedia selama ${j.retentionDays} hari.` : '';
    } catch (e) {
      if (myId !== state.uploadId) return;
      console.error(e);
      const msg = /fetch|network/i.test(e.message || '') ? 'Tidak ada koneksi internet.' : (e.message || String(e));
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
  $('btnDownloadLocal').addEventListener('click', async () => {
    if (!state.finalBlob) return;
    const name = `ELS-Photobooth-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.jpg`;
    // HP: pakai menu bagikan (Simpan Gambar / Story / WhatsApp) bila tersedia
    if (PB.cam.isMobile && navigator.canShare) {
      try {
        const f = new File([state.finalBlob], name, { type: 'image/jpeg' });
        if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'Foto Photobooth ELS.ID' }); return; }
      } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(state.finalBlob);
    a.download = name;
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
    const src = S.logo || PB.DEFAULT_LOGO; // bawaan: logo resmi ELS.ID
    if (src) try { logoImg = await PB.loadImage(src); } catch (e) { logoImg = null; }
    thumbCache.clear();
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
    if (PB.cam.isMobile) { // dibuka di HP pelanggan sendiri
      $('homeSub').innerHTML = 'Abadikan momenmu di ELS.ID.<br>Pilih template, pose, lalu <b>simpan ke HP</b> — gratis!';
      $('homeStep3').innerHTML = '<b>3</b>Simpan ke HP & share';
    }
    await loadLogo();
    refreshHomeBrand();
    await PB.fontsReady();
    buildLayoutTabs(); buildTemplateGrid();
    await loadCustomBackgrounds();
    show('home');
    keepAwake();
    if (PB.keyFromLink) toast('Kunci server tersimpan ✓', 5000);
    PB.camera.loadSegmenter(); // muat AI latar di belakang layar (dipakai setelah foto)
  }
  window.PBApp = { state, show, compose: () => buildFinal() };
  init();
})();
