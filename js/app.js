/* Alur aplikasi photobooth v6: Home → Frame → Kamera (Foto/Boomerang) → Editor (Frame/Latar/Efek/Stiker/Filter) → QR */
(function () {
  const S = PB.settings;
  const $ = id => document.getElementById(id);
  const state = { screen: 'home', layout: 'strip4', theme: 'korea', bg: 'none', filter: 'normal', filterK: 1, effect: 'none',
    mode: S.mode === 'boomerang' ? 'boomerang' : 'photo', clipMode: 'photo', lives: [],
    raw: [], comp: [], shots: [], clips: [], stickers: [], shooting: false, media: {},
    finalCanvas: null, finalBlob: null, videoBlob: null, uploadId: 0 };
  let backgrounds = PB.BACKGROUNDS.slice();
  let logoImg = null;

  const layout = () => PB.LAYOUTS.find(l => l.id === state.layout);
  const bgObj = () => backgrounds.find(b => b.id === state.bg) || backgrounds[0];
  const filterObj = () => PB.FILTERS.find(f => f.id === state.filter) || PB.FILTERS[0];
  const filterSpec = () => ({ id: filterObj().id, k: state.filterK });
  const EFFECTS = () => (PB.EFFECTS && PB.EFFECTS.length ? PB.EFFECTS : [{ id: 'none', name: 'Tanpa Efek', apply: c => c }]);
  const effectObj = () => EFFECTS().find(e => e.id === state.effect) || EFFECTS()[0];
  const texts = () => ({ brand: S.brand, title: S.title, footer: S.footer, hashtag: S.hashtag, logo: logoImg, promoTitle: S.promoTitle || '', promoSub: S.promoSub || '' });
  const MOBILE = PB.cam.isMobile;
  const canvasSize = () => { const L = layout(); return [L.cw || 1200, L.ch || 1800]; };

  /* ---------- util ---------- */
  let toastT;
  function toast(msg, ms) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms || 3000);
  }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const frame = () => new Promise(r => requestAnimationFrame(() => r()));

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
  function cloneCanvas(src) { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); return c; }
  function smallCopy(src, h) {
    const c = document.createElement('canvas'); c.height = h; c.width = Math.max(1, Math.round(h * src.width / src.height));
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); return c;
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  /* ---------- navigasi ---------- */
  function show(name) {
    if (!auth && name !== 'login') name = 'login'; // wajib login
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === 'screen-' + name));
    state.screen = name;
    if (name === 'camera') startPreview(); else stopPreview();
    if (PB.faceFx) { if (name === 'camera') PB.faceFx.start(); else PB.faceFx.stop(); }
    // siapkan model wajah selagi pelanggan memilih frame (layar diam) → masuk kamera tanpa tersendat
    if (name === 'template' && PB.faceFx && PB.faceFx.needsFace()) {
      setTimeout(() => { if (state.screen !== 'template') return; const go = () => PB.faceFx.load(); window.requestIdleCallback ? requestIdleCallback(go, { timeout: 2000 }) : go(); }, 1200);
    }
    if (name === 'review') startBoomMini(); else stopBoomMini();
    if (name === 'home') setTimeout(() => { if (state.screen !== 'home') return; applyUpdate(); checkUpdate(); }, 500);
    if (name === 'home') {
      clearResultTimer(); state.shots = []; state.clips = []; state.lives = []; state.media = {}; state.stickers = [];
      if (PB.faceFx) { PB.faceFx.clearItems(); PB.faceFx.clearMakeup(); $('facePanel').hidden = true; } // pelanggan berikutnya mulai tanpa aksesori (kecantikan tetap)
      const v = $('resultVideo'); v.pause(); v.removeAttribute('src');
      const sp = seasonal(); if (sp && state.theme !== sp.id) { state.theme = sp.id; buildTemplateGrid(); } // pelanggan berikutnya langsung melihat tema hari spesial
    }
    resetIdle();
  }
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => show(b.dataset.go)));

  /* ---------- idle: kembali ke home ---------- */
  let idleT;
  function resetIdle() {
    clearTimeout(idleT);
    if (['template', 'camera', 'review'].includes(state.screen)) {
      idleT = setTimeout(() => { if (!state.shooting) show('home'); }, 180000);
    }
  }
  document.addEventListener('pointerdown', resetIdle, true);

  /* ---------- HOME: dinding frame ---------- */
  /* Kolom contoh frame yang bergulir pelan (desain khas ELS). Supaya ringan & tak mengganggu kamera:
     tiap frame digambar SEKALI saat browser senggang → disimpan sebagai gambar JPEG kecil → dipakai ulang;
     gerakannya murni CSS transform (GPU), dan berhenti sendiri saat layar awal tidak tampil. */
  let wallUrls = [], wallJob = 0;
  function buildMarquee() {
    const box = $('hxWall'); if (!box) return;
    const job = ++wallJob;
    wallUrls.forEach(u => URL.revokeObjectURL(u)); wallUrls = [];
    const sp = seasonal(), pick = [];
    const add = (l, t) => { if (PB.THEMES.find(x => x.id === t) && !pick.some(p => p[1] === t)) pick.push([l, t]); };
    if (sp) add('single', sp.id);
    [['single', 'els-orange'], ['strip4', 'koran-klasik'], ['story', 'est-film'], ['grid', 'anime-manga'], ['single', 'lucu-dicari'],
      ['strip4', 'korea'], ['story4', 'est-pita'], ['single', 'koran-majalah'], ['strip4', 'anime-ninja'], ['polaroid', 'est-polaroid'],
      ['story', 'lucu-tiket'], ['grid', 'est-gingham'], ['single', 'anime-kawaii'], ['strip4', 'koran-gosip'], ['story', 'anime-sakura'],
      ['single', 'est-awan'], ['grid', 'lucu-struk'], ['polaroid', 'est-matcha']].forEach(([l, t]) => add(l, t));
    const ncol = MOBILE ? 3 : 4, per = MOBILE ? 3 : 4;
    const list = pick.slice(0, ncol * per);
    box.innerHTML = '';
    const cols = Array.from({ length: ncol }, (_, i) => {
      const col = document.createElement('div'); col.className = 'hx-col';
      const tr = document.createElement('div'); tr.className = 'hx-track'; tr.style.setProperty('--d', (MOBILE ? 46 : 58) + i * 9 + 's');
      tr.style.animationDelay = -(i * 7) + 's'; col.appendChild(tr); box.appendChild(col); return tr;
    });
    const jobs = [];
    list.forEach(([l, t], i) => {
      const L = PB.LAYOUTS.find(x => x.id === l) || PB.LAYOUTS[0], tr = cols[i % ncol];
      const mk = () => { const d = document.createElement('div'); d.className = 'hx-thumb'; d.style.aspectRatio = (L.cw || 1200) + ' / ' + (L.ch || 1800); d.appendChild(new Image()); return d; };
      const a = mk(); tr.appendChild(a); jobs.push({ l, t, L, imgs: [a.firstChild] });
    });
    // gandakan isi tiap kolom agar putarannya mulus tanpa sambungan
    cols.forEach(tr => [...tr.children].forEach(c => { const d = c.cloneNode(true); tr.appendChild(d); const j = jobs.find(x => x.imgs[0] === c.firstChild); if (j) j.imgs.push(d.firstChild); }));
    const colW = Math.max(90, (box.clientWidth || innerWidth / 2) / ncol), dpr = Math.min(2, devicePixelRatio || 1);
    const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 220 }) : f => setTimeout(f, 40);
    const next = () => {
      if (job !== wallJob || !jobs.length) return;
      if (state.screen !== 'home' && state.screen !== 'login') return setTimeout(next, 1500); // jangan bebani kamera/hasil
      const { l, t, L, imgs } = jobs.shift();
      try {
        const c = PB.compose(document.createElement('canvas'), { layout: l, theme: t, texts: texts(), scale: Math.min(.34, Math.max(.12, colW * dpr / (L.cw || 1200))) });
        c.toBlob(b => {
          if (job !== wallJob || !b) return;
          const u = URL.createObjectURL(b); wallUrls.push(u);
          imgs.forEach(im => { im.onload = () => im.classList.add('on'); im.src = u; });
          idle(next);
        }, 'image/jpeg', .86);
      } catch (e) { console.warn('wall', t, e); idle(next); }
    };
    idle(next);
  }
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

  /* ---------- PASANG APLIKASI (PWA) ---------- */
  const standalone = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let installEvt = null;
  /* Update otomatis (aplikasi terpasang sering tidak pernah benar-benar ditutup): cek versi baru berkala & saat
     aplikasi dibuka lagi; begitu versi baru aktif, muat ulang otomatis saat layar awal (tidak di tengah sesi foto). */
  let swReg = null, lastCheck = 0;
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    const hadCtrl = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { swReg = r; }).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!hadCtrl) return; state.updReady = true; applyUpdate(); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkUpdate(true); });
    window.addEventListener('online', () => checkUpdate(true));
    setInterval(() => checkUpdate(), 15 * 60 * 1000);
  }
  function checkUpdate(force) {
    if (!swReg || (!force && Date.now() - lastCheck < 10 * 60 * 1000) || Date.now() - lastCheck < 20000) return;
    lastCheck = Date.now(); swReg.update().catch(() => {});
  }
  function applyUpdate() {
    if (!state.updReady) return;
    const idle = (state.screen === 'home' || state.screen === 'login') && !state.exporting && $('adminModal').hidden;
    if (!idle) return; // dicoba lagi saat kembali ke layar awal
    try { sessionStorage.setItem('pb-updated', '1'); } catch (e) { /* abaikan */ }
    location.reload();
  }
  try { if (sessionStorage.getItem('pb-updated')) { sessionStorage.removeItem('pb-updated'); setTimeout(() => toast('Aplikasi sudah diperbarui ke versi terbaru ✓', 4000), 1200); } } catch (e) { /* abaikan */ }
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (!standalone()) $('btnInstall').hidden = false; });
  window.addEventListener('appinstalled', () => { $('btnInstall').hidden = true; toast('Aplikasi terpasang ✓ Buka dari layar utama / desktop', 5000); });
  if (isIOS && !standalone()) $('btnInstall').hidden = false;
  $('btnInstall').addEventListener('click', async () => {
    if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice.catch(() => null); if (r && r.outcome === 'accepted') $('btnInstall').hidden = true; installEvt = null; return; }
    $('installSteps').innerHTML = isIOS
      ? '<ol><li>Ketuk tombol <b>Bagikan</b> <span style="font-size:18px">⬆︎</span> di Safari.</li><li>Pilih <b>Tambahkan ke Layar Utama</b>.</li><li>Buka <b>ELS Booth</b> dari layar utama — tampil penuh tanpa browser.</li></ol>'
      : '<ol><li>Buka menu browser <b>⋮</b> (Chrome/Edge).</li><li>Pilih <b>Instal aplikasi</b> / <b>Tambahkan ke layar utama</b>.</li><li>Buka <b>ELS Booth</b> dari layar utama / desktop — tampil penuh tanpa bilah browser.</li></ol>';
    $('installModal').hidden = false;
  });

  /* ---------- PILIH FRAME ---------- */
  function buildLayoutTabs() {
    $('layoutTabs').innerHTML = '';
    PB.LAYOUTS.filter(l => !l.hidden).forEach(l => {
      const b = document.createElement('button');
      b.className = 'layout-tab' + (l.id === state.layout ? ' active' : '');
      const [cols, rows] = l.icon;
      b.innerHTML = `<span class="ico" style="grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},1fr)">${'<i></i>'.repeat(cols * rows)}</span><span>${l.name}<small>${l.desc}</small></span>`;
      b.onclick = () => { state.layout = l.id; buildLayoutTabs(); buildTemplateGrid(); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); };
      $('layoutTabs').appendChild(b);
    });
  }
  const TPL_CATS = [['all', 'Semua'], ['els', '🧡 ELS.ID'], ['spesial', '🎉 Hari Spesial'], ['koran', '📰 Koran & Majalah'], ['estetik', '🤍 Estetik'], ['lucu', '😂 Lucu'], ['anime', '🍥 Anime'], ['judul', '✍️ Judul Kekinian'], ['tren', 'Tren & Lucu'], ['tech', 'Teknologi / IT'], ['elegan', 'Elegan & Minimal'], ['seru', 'Seru & Warna']];
  const BG_CATS = [['all', 'Semua'], ['box', '📦 Photo Box'], ['gradasi', '🌈 Gradasi'], ['soft', '🌸 Soft'], ['pola', '🎀 Pola Lucu'], ['tirai', '🎭 Tirai'], ['studio', '📷 Studio'], ['estetik', '🤍 Estetik'], ['tech', '💻 Teknologi'], ['spesial', '🎉 Hari Spesial'], ['kota', '🏞️ Kota & Alam'], ['custom', '🖼️ Kustom']];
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
  const themeName = id => (PB.THEMES.find(t => t.id === id) || {}).name || '';
  let tplCat = 'all', reviewCat = 'all', bgCat = 'all', stkCat = 'lucu', fltCat = 'all', fxCat = 'all';

  function buildCats(box, cats, current, onPick) {
    box.innerHTML = '';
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
      while (i < jobs.length && performance.now() - t0 < 24) { try { jobs[i++](); } catch (e) { console.warn(e); } }
      if (i < jobs.length) setTimeout(step, 0);
    };
    setTimeout(step, 0);
  }
  /* Gambar thumbnail hanya saat terlihat di layar (hemat CPU, penting di iOS) */
  function lazyVisible(el, job, root) {
    if (!window.IntersectionObserver) { renderLazy('v' + Math.random(), [job]); return; }
    const io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { io.disconnect(); setTimeout(() => { try { job(); } catch (e) { console.warn(e); } }, 0); }
    }, { root: root || null, rootMargin: '300px' });
    io.observe(el);
  }
  const thumbCache = new Map();
  function templateThumb(layoutId, themeId) {
    const k = layoutId + '|' + themeId;
    if (!thumbCache.has(k)) thumbCache.set(k, PB.compose(document.createElement('canvas'), { layout: layoutId, theme: themeId, texts: texts(), scale: .2 }));
    return cloneCanvas(thumbCache.get(k));
  }

  function buildTemplateGrid() {
    buildCats($('tplCats'), TPL_CATS, tplCat, id => { tplCat = id; buildTemplateGrid(); });
    const grid = $('templateGrid'); grid.innerHTML = '';
    const jobs = [], [cw, ch] = canvasSize();
    themeList(tplCat).forEach(t => {
      const card = document.createElement('button');
      card.className = 'tpl-card' + (t.id === state.theme ? ' active' : '') + (inSeason(t) ? ' season' : '');
      const holder = document.createElement('div'); holder.className = 'thumb-holder'; holder.style.aspectRatio = cw + '/' + ch;
      card.appendChild(holder);
      const sp = document.createElement('span'); sp.textContent = t.name; card.appendChild(sp);
      card.onclick = () => {
        state.theme = t.id; $('tplPicked').textContent = t.name;
        grid.querySelectorAll('.tpl-card').forEach(c => c.classList.remove('active')); card.classList.add('active');
      };
      card.ondblclick = () => goCamera();
      grid.appendChild(card);
      const lay = state.layout; lazyVisible(card, () => { if (lay === state.layout && !holder.firstChild) holder.appendChild(templateThumb(lay, t.id)); });
    });
    $('tplPicked').textContent = `${themeName(state.theme)} · ${layout().name}`;
  }
  function goCamera() { setTimeout(() => { if (state.screen === 'camera' || state.screen === 'review') PB.camera.loadSegmenter(); }, MOBILE ? 4000 : 2500); state.raw = []; state.shots = []; state.clips = []; state.lives = []; state.bg = 'none'; state.filter = 'normal'; state.filterK = 1; state.effect = 'none'; state.stickers = []; show('camera'); }
  $('btnToCamera').addEventListener('click', goCamera);

  /* ---------- KAMERA ---------- */
  const pv = $('previewCanvas'), pvCtx = pv.getContext('2d');
  let pvRaf = null;
  // jepret lewat filter wajah (kecantikan + aksesori) bila tersedia
  const grab = (aspect, maxW) => PB.faceFx ? PB.faceFx.capture(aspect, maxW) : PB.camera.capture(aspect, maxW);
  // tempel aksesori wajah (disimpan terpisah di foto._fx) ke atas hasil olahan
  const withFx = (c, src) => PB.faceFx ? PB.faceFx.withOverlay(c, src) : c;
  if (PB.faceFx) PB.faceFx.attach({ box: $('previewBox'), aspect: () => layout().aspect, size: () => [pv.width, pv.height], note: $('faceNote'), before: $('shotCounter') });

  function sizePreview() {
    const L = layout(), box = $('previewBox'), stage = $('camStage'), cs = getComputedStyle(stage);
    const availW = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const availH = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    let w = availW, h = w / L.aspect;
    if (h > availH) { h = availH; w = h * L.aspect; }
    w = Math.max(160, w); h = Math.max(160 / L.aspect, h);
    box.style.width = w + 'px'; box.style.height = h + 'px';
    const iw = Math.min(1280, Math.round(w * Math.min(MOBILE ? 1.5 : 2, window.devicePixelRatio || 1)));
    pv.width = iw; pv.height = Math.round(iw / L.aspect);
  }
  window.addEventListener('resize', () => { if (state.screen === 'camera') sizePreview(); });
  // ukuran area editor berubah (isi baki menu bawah, rotasi HP) → sesuaikan ukuran foto
  if (window.ResizeObserver) new ResizeObserver(() => { if (state.screen === 'review') sizeEditFrame(); }).observe($('editStage'));
  else window.addEventListener('resize', () => { if (state.screen === 'review') sizeEditFrame(); });

  function startPreview() {
    stopPreview();
    requestAnimationFrame(sizePreview);
    $('camTitle').textContent = `${layout().name} · ${themeName(state.theme)}`;
    $('shotCounter').textContent = ''; $('countdown').textContent = ''; $('recBadge').hidden = true;
    renderThumbs(); updateFlip(); updateMode(); updateTimer();
    attachPreview();
  }
  /* Kamera asli: tampilkan <video> langsung (GPU, ringan di iOS/Android). Mode demo: gambar ke kanvas. */
  function attachPreview() {
    if (pvRaf) cancelAnimationFrame(pvRaf); pvRaf = null;
    const v = $('pvVideo'), live = PB.cam.ready && !PB.cam.demo && PB.cam.stream;
    $('demoNote').hidden = !PB.cam.demo;
    v.hidden = !live; pv.hidden = !!live;
    if (live) {
      if (v.srcObject !== PB.cam.stream) v.srcObject = PB.cam.stream;
      v.classList.toggle('mirror', PB.cam.mirrored());
      v.play().catch(() => {});
      return;
    }
    const loop = () => {
      if (PB.cam.ready) PB.camera.renderPreview(pvCtx, pv.width, pv.height, layout().aspect);
      pvRaf = requestAnimationFrame(loop);
      if (PB.cam.ready && !PB.cam.demo && PB.cam.stream) attachPreview();
    };
    loop();
  }
  function stopPreview() { if (pvRaf) cancelAnimationFrame(pvRaf); pvRaf = null; const v = $('pvVideo'); if (v.srcObject) { v.pause(); v.srcObject = null; } }

  /* Mode Foto / Boomerang / Live Foto / GIF */
  const MODES = {
    photo: { label: 'Foto', hint: 'Latar, efek & stiker bisa ditambah setelah foto ✨' },
    boomerang: { label: 'Boomerang', icon: '🔁', n: 14, fps: 12.5, file: 'Boomerang', hint: '🔁 Boomerang: tiap foto merekam ±1 detik gerakan — goyang, lompat, lempar rambut!' },
  };
  // hasil gerak yang dibuat otomatis setelah foto (dipilih di halaman download)
  const OUT = { boomerang: { label: 'Boomerang', file: 'Boomerang' }, live: { label: 'Live Foto', file: 'LiveFoto' }, gif: { label: 'GIF', file: 'GIF' } };
  const LIVE_FPS = 10, LIVE_MAX = 20; // Live: 2 detik terakhir hitung mundur
  const isClip = m => m !== 'photo' && !!MODES[m];
  function updateMode() {
    document.querySelectorAll('#modeSwitch button').forEach(b => b.classList.toggle('active', b.dataset.mode === state.mode));
    $('btnShoot').classList.toggle('boom', isClip(state.mode));
    $('camHint').textContent = (MODES[state.mode] || MODES.photo).hint;
  }
  document.querySelectorAll('#modeSwitch button').forEach(b => b.addEventListener('click', () => {
    if (state.shooting) return;
    state.mode = b.dataset.mode; S.mode = state.mode; PB.saveSettings(); updateMode();
  }));
  /* Hitung mundur cepat: 3 → 5 → 10 detik */
  function updateTimer() { $('timerLabel').textContent = (Math.max(1, +S.countdown || 3)) + 's'; }
  $('btnTimer').addEventListener('click', () => {
    const opts = [3, 5, 10], cur = +S.countdown || 3;
    S.countdown = opts[(opts.indexOf(cur) + 1) % opts.length] || 3; PB.saveSettings(); updateTimer();
  });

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
    } finally { b.disabled = false; updateFlip(); attachPreview(); requestAnimationFrame(sizePreview); }
  });

  function renderThumbs() {
    const t = $('shotThumbs'); t.innerHTML = '';
    (state.raw || []).forEach(s => t.appendChild(smallCopy(withFx(s), 100)));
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
  function flash() { const f = $('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }

  /* Live Foto ala iPhone: rekam selama hitung mundur (simpan 2 detik terakhir), berakhir di foto saat jepret */
  function startLive(aspect) {
    const frames = []; let on = true, tm = 0;
    const tick = () => {
      if (!on) return;
      const t0 = performance.now();
      try { frames.push(grab(aspect, 480)); if (frames.length > LIVE_MAX) frames.shift(); } catch (e) { /* lewati */ }
      tm = setTimeout(tick, Math.max(10, 1000 / LIVE_FPS - (performance.now() - t0)));
    };
    tick();
    return () => { on = false; clearTimeout(tm); return frames; };
  }
  /* lebar foto yang benar-benar dibutuhkan: slot terlebar × skala ekspor 4K (lebih besar = hanya memperlambat) */
  function needW() {
    const L = layout(), sw = Math.max(...L.panels.flatMap(p => p.slots.map(s => s.w)));
    return Math.max(720, Math.ceil(sw * 2160 / (L.cw || 1200)));
  }
  /* Rekam klip Boomerang ±1,1 dtk per foto */
  async function recordClip(aspect, mode) {
    const M = MODES[mode] || MODES.boomerang, frames = [], gap = 1000 / M.fps;
    for (let k = 0; k < M.n; k++) {
      const t0 = performance.now();
      frames.push(grab(aspect, 720));
      await sleep(Math.max(0, gap - (performance.now() - t0)));
    }
    return frames;
  }

  function lockCam(on) {
    state.shooting = on;
    ['btnShoot', 'btnCamBack', 'btnFlip', 'btnTimer', 'btnFace'].forEach(id => { $(id).disabled = on; });
    if (on) $('facePanel').hidden = true;
    document.querySelectorAll('#modeSwitch button').forEach(b => { b.disabled = on; });
  }

  $('btnShoot').addEventListener('click', async () => {
    if (state.shooting || !PB.cam.ready) return;
    lockCam(true);
    state.raw = []; state.clips = []; state.lives = []; renderThumbs();
    const L = layout(), mode = state.mode, boom = isClip(mode);
    state.clipMode = mode;
    try {
      for (let i = 0; i < L.shots; i++) {
        $('shotCounter').textContent = L.shots > 1 ? `${MODES[mode].label} ${i + 1} dari ${L.shots}` : '';
        const stopLive = S.live === false ? null : startLive(L.aspect);
        $('liveBadge').hidden = !stopLive;
        await countdown(Math.max(1, +S.countdown || 3));
        const pre = stopLive ? stopLive() : null; $('liveBadge').hidden = true;
        const still = grab(L.aspect, needW()); // foto tajam secukupnya untuk ekspor 4K (+ filter wajah) → olah latar/efek jauh lebih cepat
        if (pre && pre.length > 3) state.lives.push(pre);
        if (boom) {
          $('recBadge').hidden = false; beep(520, .1, 'triangle');
          state.clips.push(await recordClip(L.aspect, mode));
          $('recBadge').hidden = true;
        }
        shutterSound(); flash();
        state.raw.push(still); renderThumbs();
        if (i < L.shots - 1) await sleep(1100);
      }
      $('shotCounter').textContent = '';
      if (state.lives.length !== state.raw.length) state.lives = [];
      await sleep(350);
      state.bg = 'none'; state.filter = 'normal'; state.filterK = 1; state.effect = 'none'; state.stickers = [];
      state.comp = state.raw.map(p => withFx(p)); state.shots = state.comp.slice();
      openEditor();
      // siapkan masker orang di belakang layar (bergantian, setelah editor tampil) agar ganti latar terasa cepat
      const raws = state.raw;
      setTimeout(async () => { for (const p of raws) { if (state.raw !== raws) break; try { await PB.camera.maskFor(p); } catch (e) { break; } await sleep(30); } }, MOBILE ? 900 : 300);
    } finally { lockCam(false); }
  });
  $('btnCamBack').addEventListener('click', () => show('template'));

  /* ---------- FILTER WAJAH (aksesori live + kecantikan) ---------- */
  let faceCat = 'all';
  const BEAUTY_PRESETS = [['Asli', 0, 0, 0, 0], ['Natural', .35, .45, .25, .1], ['Glowing', .6, .65, .4, .2], ['Maksimal', .85, .85, .7, .4]];
  function faceItem(label, active, onClick) {
    const b = document.createElement('button'); b.className = 'face-item' + (active ? ' active' : '');
    const sp = document.createElement('span'); sp.textContent = label; b.appendChild(sp);
    b.onclick = onClick; return b;
  }
  function buildFacePanel() {
    if (!PB.faceFx) return;
    const fx = PB.faceFx.state, row = $('faceItems'), beauty = faceCat === 'cantik', mk = faceCat === 'makeup';
    const cats = PB.FACE_CATS.slice(); if (PB.MAKEUP && !cats.some(c => c[0] === 'makeup')) cats.splice(2, 0, ['makeup', '💋 Makeup']);
    buildCats($('faceCats'), cats, faceCat, id => { faceCat = id; buildFacePanel(); });
    row.innerHTML = ''; row.hidden = beauty || mk; $('beautyBox').hidden = !beauty; $('makeupBox').hidden = !mk;
    if (beauty) { syncBeauty(); return; }
    if (mk) { buildMakeup(); return; }
    const none = faceItem('Tanpa', !fx.active.length, () => PB.faceFx.clearItems());
    none.dataset.id = ''; none.insertBefore(Object.assign(document.createElement('i'), { className: 'face-none', textContent: '🚫' }), none.firstChild);
    row.appendChild(none);
    PB.FACE_ITEMS.filter(it => faceCat === 'all' || it.cat === faceCat).forEach(it => {
      const b = faceItem(it.name, fx.active.includes(it.id), () => PB.faceFx.toggle(it.id));
      b.dataset.id = it.id; b.insertBefore(cloneCanvas(PB.faceArt.thumb(it.id, 128)), b.firstChild); row.appendChild(b);
    });
  }
  /* ---------- MAKEUP: look siap pakai + atur per bagian (lipstik, eyeliner, dll.) ---------- */
  let mkPart = 'lip';
  function buildMakeup() {
    const fx = PB.faceFx.state, M = PB.MAKEUP;
    const looks = $('mkLooks'); looks.innerHTML = '';
    M.PRESETS.forEach(pr => {
      const b = document.createElement('button'); b.className = 'cat' + (fx.look === pr.id ? ' active' : ''); b.textContent = pr.name;
      b.onclick = () => { PB.faceFx.setLook(pr.id); buildMakeup(); }; looks.appendChild(b);
    });
    const parts = $('mkParts'); parts.innerHTML = '';
    M.PARTS.forEach(p => {
      const b = document.createElement('button'); b.textContent = p.icon + ' ' + p.name;
      b.className = (p.id === mkPart ? 'active' : '') + (fx.makeup[p.id] ? ' set' : '');
      b.onclick = () => { mkPart = p.id; buildMakeup(); }; parts.appendChild(b);
    });
    const part = M.PARTS.find(p => p.id === mkPart), cur = fx.makeup[mkPart], row = $('mkSwatches'); row.innerHTML = '';
    const sw = (label, color, active, onClick) => {
      const b = document.createElement('button'); b.className = 'face-item' + (active ? ' active' : '');
      const i = document.createElement('i'); i.className = 'sw' + (color ? '' : ' none');
      if (color) i.style.background = `radial-gradient(circle at 35% 30%, rgba(255,255,255,.45), transparent 45%), ${color}`; else i.textContent = '🚫';
      const sp = document.createElement('span'); sp.textContent = label; b.append(i, sp); b.onclick = onClick; row.appendChild(b);
    };
    sw('Tanpa', '', !cur, () => { PB.faceFx.setMakeup(mkPart, null); buildMakeup(); });
    part.opts.forEach(o => sw(o.name, o.c, cur && cur.id === o.id, () => { PB.faceFx.setMakeup(mkPart, o.id); buildMakeup(); }));
    $('mkStrength').hidden = !cur;
    if (cur) { $('mkRange').value = Math.round(cur.k * 100); $('mkVal').textContent = $('mkRange').value; }
    $('mkStrength').querySelector('span').textContent = part.name;
  }
  $('mkRange').addEventListener('input', e => {
    $('mkVal').textContent = e.target.value; PB.faceFx.setMakeup(mkPart, undefined, e.target.value / 100);
    $('mkLooks').querySelectorAll('.cat').forEach(c => c.classList.remove('active'));
  });
  function syncBeauty() {
    const b = PB.faceFx.state.beauty;
    document.querySelectorAll('#beautyBox input[data-bk]').forEach(r => { r.value = Math.round(b[r.dataset.bk] * 100); r.nextElementSibling.textContent = r.value; });
    const box = $('beautyPresets'); box.innerHTML = '';
    BEAUTY_PRESETS.forEach(([name, w, sm, sl, ey]) => {
      const on = Math.abs(b.white - w) < .01 && Math.abs(b.smooth - sm) < .01 && Math.abs(b.slim - sl) < .01 && Math.abs(b.eyes - ey) < .01;
      const btn = document.createElement('button'); btn.className = 'cat' + (on ? ' active' : ''); btn.textContent = name;
      btn.onclick = () => { PB.faceFx.setBeauty('white', w); PB.faceFx.setBeauty('smooth', sm); PB.faceFx.setBeauty('slim', sl); PB.faceFx.setBeauty('eyes', ey); syncBeauty(); };
      box.appendChild(btn);
    });
  }
  document.querySelectorAll('#beautyBox input[data-bk]').forEach(r => r.addEventListener('input', () => {
    r.nextElementSibling.textContent = r.value; PB.faceFx.setBeauty(r.dataset.bk, r.value / 100);
    $('beautyPresets').querySelectorAll('.cat').forEach(c => c.classList.remove('active'));
  }));
  function markFace() {
    if (!PB.faceFx) return;
    const fx = PB.faceFx.state;
    $('faceItems').querySelectorAll('.face-item').forEach(b => b.classList.toggle('active', b.dataset.id ? fx.active.includes(b.dataset.id) : !fx.active.length));
    $('btnFace').classList.toggle('on', PB.faceFx.anyOn());
  }
  if (PB.faceFx) {
    PB.faceFx.on(markFace);
    $('btnFace').addEventListener('click', () => {
      const p = $('facePanel'); p.hidden = !p.hidden;
      if (!p.hidden) { buildFacePanel(); PB.faceFx.load(); }
    });
    markFace();
  } else $('btnFace').hidden = true;
  // panel filter wajah dibuka/ditutup → ukuran pratinjau menyesuaikan
  if (window.ResizeObserver) new ResizeObserver(() => { if (state.screen === 'camera') sizePreview(); }).observe($('camStage'));

  /* ---------- EDITOR ---------- */
  let editTab = 'bg';
  async function openEditor() {
    show('review');
    selUid = null;
    const boomOn = state.clips.length > 0, liveOn = !boomOn && state.lives.length > 0;
    $('boomBadge').hidden = !boomOn && !liveOn;
    $('boomLabel').textContent = boomOn ? '🔁 Boomerang' : '✨ Live';
    sizeEditFrame();
    await buildFinal();
    setTab(editTab);
  }
  function sizeEditFrame() {
    const [cw, ch] = canvasSize(), st = $('editStage'), fr = $('editFrame'), cs = getComputedStyle(st);
    const aw = st.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const ah = st.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    let w = aw, h = w * ch / cw;
    if (h > ah) { h = ah; w = h * cw / ch; }
    fr.style.width = Math.max(60, w) + 'px'; fr.style.height = Math.max(90, h) + 'px';
    renderStickers();
  }
  function setTab(tab) {
    editTab = tab;
    document.querySelectorAll('#editTabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    fillTray();
    if (tab !== 'stk' && selUid !== null) { selUid = null; renderStickers(); }
  }
  document.querySelectorAll('#editTabs button').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
  function busy(on, text) { $('reviewBusy').hidden = !on; if (text) $('reviewBusy').querySelector('span').textContent = text; }

  function trayItem(cls, label, active, onClick) {
    const b = document.createElement('button'); b.className = 'item ' + cls + (active ? ' active' : '');
    const sp = document.createElement('span'); sp.textContent = label; b.appendChild(sp);
    b.onclick = () => { $('trayItems').querySelectorAll('.item').forEach(x => x.classList.remove('active')); b.classList.add('active'); onClick(b); };
    return b;
  }
  function fillTray() {
    const row = $('trayItems'), cats = $('trayCats'), hint = $('trayHint');
    row.innerHTML = ''; cats.innerHTML = ''; hint.hidden = true; row.scrollLeft = 0; $('fltStrength').hidden = true;
    const jobs = [], tab = editTab;
    if (tab === 'tpl') {
      buildCats(cats, TPL_CATS, reviewCat, id => { reviewCat = id; fillTray(); });
      const [cw, ch] = canvasSize(), sc = 130 / ch;
      themeList(reviewCat).forEach(t => {
        const b = trayItem('', t.name, t.id === state.theme, async () => { state.theme = t.id; await buildFinal(); });
        const h = document.createElement('div'); h.className = 'thumb-holder'; h.style.aspectRatio = cw + '/' + ch;
        b.insertBefore(h, b.firstChild); row.appendChild(b);
        lazyVisible(b, () => { if (!h.firstChild) h.appendChild(PB.compose(document.createElement('canvas'), { layout: state.layout, theme: t.id, photos: state.shots.map(p => smallFor(p)), filter: filterSpec(), texts: texts(), scale: sc })); }, row);
      });
    } else if (tab === 'bg') {
      buildCats(cats, BG_CATS, bgCat, id => { bgCat = id; fillTray(); });
      backgrounds.filter(bg => { const c = bgCategory(bg); return c === 'basic' || bgCat === 'all' || c === bgCat; }).forEach(bg => {
        const b = trayItem('sq', bg.name, bg.id === state.bg, async () => { state.bg = bg.id; await refresh(); });
        row.appendChild(b); lazyVisible(b, () => b.insertBefore(bgThumb(bg), b.firstChild), row);
      });
    } else if (tab === 'fx') {
      const sample = state.comp[0] && smallCopy(state.comp[0], 160);
      if (PB.EFFECT_CATS) buildCats(cats, PB.EFFECT_CATS, fxCat, id => { fxCat = id; fillTray(); });
      EFFECTS().filter(fx => fxCat === 'all' || fx.id === 'none' || fx.cat === fxCat).forEach(fx => {
        const b = trayItem('sq', fx.name, fx.id === state.effect, async () => { state.effect = fx.id; await applyFx(); });
        row.appendChild(b);
        jobs.push(() => { let c = sample ? fx.apply(cloneCanvas(sample), 0) : document.createElement('canvas'); c = squareThumb(c); b.insertBefore(c, b.firstChild); });
      });
    } else if (tab === 'stk') {
      if (!PB.STICKERS) { hint.hidden = false; hint.textContent = 'Stiker belum tersedia.'; return; }
      buildCats(cats, PB.STICKER_CATS || [], stkCat, id => { stkCat = id; fillTray(); });
      hint.hidden = false;
      hint.textContent = innerWidth < 640 ? 'Ketuk untuk menambah · geser · cubit 2 jari / ⤢ ubah ukuran · ✕ hapus'
        : 'Ketuk stiker untuk menambah • geser untuk memindah • tarik ⤢ (atau cubit 2 jari / roda mouse) untuk ukuran & putar • ✕ hapus';
      PB.STICKERS.filter(s => s.cat === stkCat).forEach(st => {
        const b = trayItem('stk-item', st.name, false, () => { addSticker(st.id); b.classList.remove('active'); });
        row.appendChild(b); jobs.push(() => b.insertBefore(cloneCanvas(PB.stickerCanvas(st.id, 120)), b.firstChild));
      });
    } else if (tab === 'filter') {
      const sample = state.shots[0] && squareThumb(smallCopy(state.shots[0], 160));
      buildCats(cats, PB.FILTER_CATS, fltCat, id => { fltCat = id; fillTray(); });
      $('fltStrength').hidden = state.filter === 'normal';
      $('fltRange').value = Math.round(state.filterK * 100); $('fltVal').textContent = Math.round(state.filterK * 100) + '%';
      PB.FILTERS.filter(f => fltCat === 'all' || f.id === 'normal' || f.cat === fltCat).forEach(f => {
        const b = trayItem('sq', f.name, f.id === state.filter, async () => {
          state.filter = f.id; $('fltStrength').hidden = f.id === 'normal'; await buildFinal();
        });
        row.appendChild(b);
        lazyVisible(b, () => b.insertBefore(sample ? PB.filterImage(cloneCanvas(sample), f.id, 1) : document.createElement('canvas'), b.firstChild), row);
      });
    }
    renderLazy('tray', jobs);
  }
  /* salinan kecil foto untuk thumbnail frame (cepat) */
  const smallFor = p => p._small || (p._small = smallCopy(p, 220));
  function squareThumb(src) {
    const c = document.createElement('canvas'); c.width = c.height = 140; const x = c.getContext('2d'), s = Math.min(src.width, src.height) || 1;
    if (src.width) x.drawImage(src, (src.width - s) / 2, (src.height - s) / 2, s, s, 0, 0, 140, 140); return c;
  }

  function bgThumb(bg) {
    if (bg.id === 'none' || bg.id === 'blur') {
      const c = document.createElement('canvas'); c.width = c.height = 140; const x = c.getContext('2d');
      const gr = x.createLinearGradient(0, 0, 140, 140);
      gr.addColorStop(0, bg.id === 'none' ? '#5b5260' : '#a5b4fc'); gr.addColorStop(1, bg.id === 'none' ? '#2c2631' : '#6366f1');
      x.fillStyle = gr; x.fillRect(0, 0, 140, 140);
      x.fillStyle = '#fff'; x.font = '50px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(bg.id === 'none' ? '📷' : '💧', 70, 66);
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

  /* Latar → efek → susun frame */
  let refreshToken = 0;
  async function refresh() {
    const tk = ++refreshToken, bg = bgObj();
    if (bg.id === 'none') state.comp = state.raw.map(p => withFx(p));
    else {
      busy(true, 'Mengganti latar…');
      try {
        const masks = await Promise.all(state.raw.map(p => PB.camera.maskFor(p)));
        if (tk !== refreshToken) return;
        state.comp = state.raw.map((p, i) => withFx(PB.camera.composite(p, masks[i], bg), p));
      } catch (e) {
        toast(e.message || 'Latar gagal diterapkan');
        state.bg = 'none'; state.comp = state.raw.map(p => withFx(p));
      } finally { if (tk === refreshToken) busy(false); }
    }
    if (tk !== refreshToken) return;
    await applyFx();
  }
  async function applyFx() {
    const fx = effectObj();
    if (fx.id !== 'none') { busy(true, 'Menerapkan efek…'); await frame(); }
    try { state.shots = state.comp.map((c, i) => fx.apply(c, i)); }
    catch (e) { console.warn(e); state.shots = state.comp.slice(); }
    busy(false);
    await buildFinal();
  }

  /* geser kekuatan filter (ala TikTok) — dibangun ulang setelah jari berhenti sebentar */
  let fltTimer = 0;
  $('fltRange').addEventListener('input', e => {
    state.filterK = e.target.value / 100; $('fltVal').textContent = e.target.value + '%';
    clearTimeout(fltTimer); fltTimer = setTimeout(buildFinal, 120);
  });
  let finalToken = 0;
  async function buildFinal() {
    await PB.fontsReady();
    const tk = ++finalToken;
    const c = PB.compose(document.createElement('canvas'), { layout: state.layout, theme: state.theme, photos: state.shots, filter: filterSpec(), texts: texts(), scale: MOBILE ? .7 : 1 });
    state.previewCanvas = c;
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .85)); // lebih cepat dari toDataURL (iOS)
    if (tk !== finalToken || !blob) return;
    const img = $('reviewImg'), old = img.dataset.url;
    img.src = img.dataset.url = URL.createObjectURL(blob);
    if (old) setTimeout(() => URL.revokeObjectURL(old), 3000);
  }

  /* ---------- STIKER (geser, ukuran, putar) ---------- */
  const layer = $('stickerLayer');
  let selUid = null, uidSeq = 0;
  const stkSrc = {};
  const stkImg = id => stkSrc[id] || (stkSrc[id] = PB.stickerCanvas(id, 256).toDataURL('image/png'));
  function addSticker(id) {
    const n = state.stickers.length;
    state.stickers.push({ uid: ++uidSeq, id, x: .5 + ((n % 3) - 1) * .2, y: .38 + (Math.floor(n / 3) % 3) * .16, s: layout().panels.length > 1 ? .2 : .28, r: (Math.random() - .5) * .5 });
    selUid = uidSeq; renderStickers(); beep(1200, .05);
  }
  function placeSticker(el, st) {
    const fw = layer.clientWidth, fh = layer.clientHeight, size = st.s * fw;
    el.style.width = el.style.height = size + 'px';
    el.style.left = (st.x * fw - size / 2) + 'px'; el.style.top = (st.y * fh - size / 2) + 'px';
    el.style.transform = `rotate(${st.r}rad)`;
  }
  function renderStickers() {
    layer.innerHTML = '';
    state.stickers.forEach(st => {
      const el = document.createElement('div'); el.className = 'stk' + (st.uid === selUid ? ' sel' : ''); el.dataset.uid = st.uid;
      el.innerHTML = `<img src="${stkImg(st.id)}" alt=""><b class="stk-h stk-del" title="Hapus">✕</b><b class="stk-h stk-rot" title="Ukuran & putar">⤢</b>`;
      placeSticker(el, st); layer.appendChild(el);
    });
  }
  const ptrs = new Map(); let gest = null;
  const findSt = uid => state.stickers.find(s => s.uid === +uid);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  function beginGesture(st, el, kind, p) {
    const r = layer.getBoundingClientRect(), c = { x: r.left + st.x * r.width, y: r.top + st.y * r.height };
    if (kind === 'pinch') { const [a, b] = [...ptrs.values()]; gest = { kind, st, el, d0: dist(a, b), a0: ang(a, b), s0: st.s, r0: st.r }; }
    else if (kind === 'rot') gest = { kind, st, el, c, d0: dist(p, c) || 1, a0: ang(c, p), s0: st.s, r0: st.r };
    else gest = { kind, st, el, r, p0: p, x0: st.x, y0: st.y };
  }
  layer.addEventListener('pointerdown', e => {
    const p = { x: e.clientX, y: e.clientY };
    const el = e.target.closest('.stk');
    if (gest && ptrs.size >= 1) { // jari kedua → cubit untuk ukuran/putar
      ptrs.set(e.pointerId, p); layer.setPointerCapture(e.pointerId);
      beginGesture(gest.st, gest.el, 'pinch'); e.preventDefault(); return;
    }
    if (!el) { if (selUid !== null) { selUid = null; renderStickers(); } return; }
    const st = findSt(el.dataset.uid); if (!st) return;
    if (e.target.classList.contains('stk-del')) { state.stickers = state.stickers.filter(s => s !== st); selUid = null; renderStickers(); return; }
    if (selUid !== st.uid) { selUid = st.uid; layer.querySelectorAll('.stk').forEach(x => x.classList.toggle('sel', x === el)); }
    // stiker terpilih tampil paling atas
    state.stickers = state.stickers.filter(s => s !== st).concat(st); layer.appendChild(el);
    ptrs.set(e.pointerId, p); layer.setPointerCapture(e.pointerId);
    beginGesture(st, el, e.target.classList.contains('stk-rot') ? 'rot' : 'move', p);
    e.preventDefault();
  });
  layer.addEventListener('pointermove', e => {
    if (!gest || !ptrs.has(e.pointerId)) return;
    const p = { x: e.clientX, y: e.clientY }; ptrs.set(e.pointerId, p);
    const g = gest, st = g.st, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    if (g.kind === 'move') {
      st.x = clamp(g.x0 + (p.x - g.p0.x) / g.r.width, 0, 1); st.y = clamp(g.y0 + (p.y - g.p0.y) / g.r.height, 0, 1);
    } else if (g.kind === 'rot') {
      st.s = clamp(g.s0 * dist(p, g.c) / g.d0, .05, 1.3); st.r = g.r0 + ang(g.c, p) - g.a0;
    } else if (g.kind === 'pinch' && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      st.s = clamp(g.s0 * dist(a, b) / (g.d0 || 1), .05, 1.3); st.r = g.r0 + ang(a, b) - g.a0;
    }
    placeSticker(g.el, st);
  });
  const endPtr = e => {
    ptrs.delete(e.pointerId);
    if (!ptrs.size) gest = null;
    else if (gest && gest.kind === 'pinch') { const [p] = [...ptrs.values()]; beginGesture(gest.st, gest.el, 'move', p); }
  };
  layer.addEventListener('pointerup', endPtr); layer.addEventListener('pointercancel', endPtr);
  layer.addEventListener('wheel', e => { // PC: roda mouse = ukuran, Shift+roda = putar
    const el = e.target.closest('.stk'); if (!el) return;
    const st = findSt(el.dataset.uid); e.preventDefault();
    if (e.shiftKey) st.r += e.deltaY * .003; else st.s = Math.max(.05, Math.min(1.3, st.s * (1 - e.deltaY * .0012)));
    placeSticker(el, st);
  }, { passive: false });
  function drawStickers(ctx, w, h) {
    state.stickers.forEach(st => {
      const size = st.s * w, sc = PB.stickerCanvas(st.id, Math.max(16, Math.round(size)));
      ctx.save(); ctx.translate(st.x * w, st.y * h); ctx.rotate(st.r);
      ctx.drawImage(sc, -size / 2, -size / 2, size, size); ctx.restore();
    });
  }

  /* Pratinjau kecil boomerang di editor */
  let boomRaf = null;
  function startBoomMini() {
    stopBoomMini();
    const live = !state.clips[0], clip = live ? (state.lives[0] && state.lives[0].concat([state.raw[0]])) : state.clips[0]; if (!clip) return;
    const c = $('boomMini'), h = 92; c.height = h; c.width = Math.round(h * clip[0].width / clip[0].height);
    const x = c.getContext('2d'), n = clip.length, seq = live ? [...Array(n).keys(), ...Array(10).fill(n - 1)] : pingpong(n), t0 = performance.now();
    const ms = live ? 100 : 80;
    const loop = t => { const f = clip[seq[Math.floor(Math.max(0, t - t0) / ms) % seq.length]]; if (f) x.drawImage(f, 0, 0, c.width, c.height); if (f && f._fx) x.drawImage(f._fx, 0, 0, c.width, c.height); boomRaf = requestAnimationFrame(loop); };
    boomRaf = requestAnimationFrame(loop);
  }
  function stopBoomMini() { if (boomRaf) cancelAnimationFrame(boomRaf); boomRaf = null; }
  const pingpong = n => [...Array(n).keys()].concat(Array.from({ length: Math.max(0, n - 2) }, (_, i) => n - 2 - i));

  $('btnRetake').addEventListener('click', () => { state.raw = []; state.shots = []; state.clips = []; state.lives = []; state.stickers = []; show('camera'); });
  /* Selesai → lembar pilihan kualitas (bisa dimatikan admin: langsung pakai kualitas bawaan) */
  function openExport() {
    exportQ = qualityObj(S.quality).id;
    if (!S.askQuality) { goResult(); return; }
    const L = layout(), list = $('qList'); list.innerHTML = '';
    QUALITIES.forEach(q => {
      const w = q.w, h = Math.round(w * (L.ch || 1800) / (L.cw || 1200)), mb = Math.max(.1, w * h * (q.jpg > .92 ? .42 : .34) / 1048576);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'q-opt' + (q.id === exportQ ? ' active' : '');
      b.innerHTML = `<b>${q.name}</b><span>${w} × ${h} px<small>${q.desc} · ± ${mb.toFixed(1).replace('.', ',')} MB</small></span>` +
        (q.tag ? `<span class="q-tag${q.tag === 'DISARANKAN' ? ' rec' : ''}">${q.tag}</span>` : '<span></span>');
      b.onclick = () => { exportQ = q.id; list.querySelectorAll('.q-opt').forEach(x => x.classList.toggle('active', x === b)); };
      b.ondblclick = () => $('btnExport').click();
      list.appendChild(b);
    });
    $('exportModal').hidden = false;
  }
  $('btnExport').addEventListener('click', () => {
    $('exportModal').hidden = true;
    if (exportQ !== S.quality) { S.quality = exportQ; PB.saveSettings(); } // ingat pilihan terakhir
    goResult();
  });
  $('btnAccept').addEventListener('click', openExport);

  /* ---------- HASIL ---------- */
  /* Hasil setajam kamera: skala kanvas mengikuti resolusi foto asli (maks 2× = 2400×3600) */
  /* Kualitas ekspor (ala CapCut): lebar sisi pendek hasil. Bingkai, teks & stiker digambar ulang tajam di resolusi ini. */
  const QUALITIES = [
    { id: 'hd', name: 'HD', w: 720, desc: 'Ringan untuk kirim chat', jpg: .9 },
    { id: 'fhd', name: 'Full HD', w: 1080, desc: 'Pas untuk Story & medsos', jpg: .92 },
    { id: '2k', name: '2K', w: 1440, desc: 'Tajam untuk cetak 4R', jpg: .93, tag: 'DISARANKAN' },
    { id: '4k', name: '4K', w: 2160, desc: 'Paling tajam, cetak besar', jpg: .94, tag: 'ULTRA' }
  ];
  const qualityObj = id => QUALITIES.find(q => q.id === id) || QUALITIES[2];
  let exportQ = S.quality;
  function outScale(q) {
    const L = layout(); const base = L.cw || 1200;
    return qualityObj(q || exportQ).w / base;
  }
  function exportCanvas(scale, photos, hq) {
    const ph = hq ? hqPhotos(scale, photos || state.shots) : photos || state.shots;
    const c = PB.compose(document.createElement('canvas'), { layout: state.layout, theme: state.theme, photos: ph, filter: filterSpec(), texts: texts(), scale });
    drawStickers(c.getContext('2d'), c.width, c.height);
    return c;
  }
  /* Foto disiapkan tepat seukuran slot di resolusi ekspor: diperbesar/diperkecil bertahap + dipertajam
     → hasil 2K/4K & Story tidak "pecah" walau kamera (webcam 1080p) lebih kecil dari slot */
  function hqPhotos(scale, photos, layoutId) {
    const L = PB.LAYOUTS.find(l => l.id === (layoutId || state.layout));
    if (!PB.enhance || !L) return photos;
    return photos.map((p, i) => {
      if (!p || !p.width) return p;
      let need = 0;
      L.panels.forEach(pn => pn.slots.forEach(s => { if (s.shot === i) need = Math.max(need, Math.max(s.w / p.width, s.h / p.height) * scale); }));
      if (!need) return p;
      try { return PB.enhance.fit(p, p.width * need, p.height * need); } catch (e) { return p; }
    });
  }
  const toBlob = (c, type, q) => new Promise(r => c.toBlob(r, type || 'image/jpeg', q || .92));

  let resultTimer;
  function clearResultTimer() { clearInterval(resultTimer); resultTimer = null; }

  async function goResult() {
    if (state.exporting) return;
    state.exporting = true; selUid = null;
    const myId = ++state.uploadId;
    try {
      const mob = PB.cam.isMobile;
      show('result');
      $('screen-result').classList.toggle('on-phone', mob);
      $('resultTitle').textContent = mob ? 'Foto kamu siap!' : 'Scan untuk download';
      $('resultSub').textContent = mob ? 'Simpan langsung ke HP, atau scan QR dari HP lain.' : 'Arahkan kamera HP ke QR code — ada Foto, Live Foto, GIF & foto satuan.';
      $('btnDownloadLocal').textContent = mob ? '⬇ Simpan ke HP' : '⬇ Unduh Foto';
      $('btnDownloadLocal').className = 'btn ' + (mob ? 'btn-primary' : 'btn-ghost');
      $('btnFinish').className = 'btn ' + (mob ? 'btn-ghost' : 'btn-primary');
      $('btnDownloadVideo').hidden = true; $('resultVideo').hidden = true; $('resultImg').hidden = false; $('videoBusy').hidden = true;
      $('autoReset').textContent = '';
      state.videoBlob = null; state.finalBlob = null; state.media = {}; state.singles = []; state.serverId = null; state.attached = {};
      $('resultImg').removeAttribute('src');
      setQrState('loading', 'Menyiapkan QR…');
      await frame(); await frame();
      const Q = qualityObj(exportQ);
      state.finalCanvas = exportCanvas(outScale(), null, true);
      state.finalBlob = await toBlob(state.finalCanvas, 'image/jpeg', Q.jpg);
      $('resultTitle').innerHTML = escapeHtml($('resultTitle').textContent) + `<span class="q-badge">${Q.name}</span>`;
      const imgUrl = URL.createObjectURL(state.finalBlob);
      $('resultImg').src = imgUrl; $('printImg').src = imgUrl;
      const singles = singleShots(1440); // foto satuan dikirim setelah QR tampil
      startResultTimer();
      await doUpload(myId); // QR langsung muncul; Live & GIF menyusul
      if (myId !== state.uploadId) return;
      makeExtras(myId, singles);
    } finally { state.exporting = false; }
  }

  /* daftar hasil gerak yang akan dibuat untuk sesi ini */
  const extrasPlan = () => ['shots', state.lives.length ? 'live' : null, state.raw.length >= 2 ? 'gif' : null, state.clips.length ? 'boomerang' : null].filter(Boolean);

  /* Foto satuan: tiap jepretan dipotong sesuai slot + filter, sisi terpanjang maks. `max` px */
  function singleShots(max) {
    const L = layout(), fs = filterSpec();
    return state.shots.map(p => {
      const k = Math.min(1, max / Math.max(p.width, p.height));
      let c = document.createElement('canvas'); c.width = Math.round(p.width * k); c.height = Math.round(p.height * k);
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(p, 0, 0, c.width, c.height);
      if (fs.id !== 'normal' && PB.filterImage) c = PB.filterImage(c, fs.id, fs.k);
      return c;
    });
  }

  /* Setelah QR tampil: buat Live Foto, GIF & Boomerang satu per satu lalu kirim ke server */
  async function makeExtras(myId, singles) {
    const plan = extrasPlan();
    const names = { live: 'Live Foto', gif: 'GIF', boomerang: 'Boomerang' };
    // 1) foto satuan
    extrasNote('⏳ Menyiapkan foto satuan…');
    for (const c of singles) { state.singles.push(await toBlob(c, 'image/jpeg', .9)); await frame(); if (myId !== state.uploadId) return; }
    await attachShots(myId);
    for (const kind of plan) {
      if (kind === 'shots') continue;
      if (myId !== state.uploadId) return;
      extrasNote(`⏳ Menyiapkan ${names[kind]}…`);
      try {
        const blob = kind === 'gif' ? await makeGif() : kind === 'live' ? await makeLive() : await makeBoomerang();
        if (myId !== state.uploadId) return;
        state.media[kind] = blob;
        if (kind === 'boomerang') state.videoBlob = blob;
        updateMediaButtons();
        await attachMedia(kind, myId);
      } catch (e) { console.warn(kind, e); }
    }
    if (myId !== state.uploadId) return;
    extrasNote('');
  }
  function extrasNote(msg) { state.extrasMsg = msg; renderQrNote(); }
  function renderQrNote() {
    const ready = Object.keys(state.media || {}).map(k => OUT[k].label);
    const base = state.qrBase || '';
    $('qrNote').textContent = [state.extrasMsg || (ready.length ? `✓ ${ready.join(', ')} siap di link QR.` : ''), base].filter(Boolean).join(' ');
  }
  function updateMediaButtons() {
    const n = Object.keys(state.media).length;
    if (!PB.cam.isMobile && n) { $('btnDownloadVideo').hidden = false; $('btnDownloadVideo').textContent = '🎞️ Unduh ' + Object.keys(state.media).map(k => OUT[k].label).join(' & '); }
    if (PB.cam.isMobile && n) $('btnDownloadLocal').textContent = '⬇ Simpan Semua ke HP';
  }
  async function attachShots(myId) {
    if (!state.serverId || state.attached.shots || !state.singles.length) return;
    try {
      const shots = []; for (const b of state.singles) shots.push(await blobToDataUrl(b));
      const j = await postServer({ action: 'attach', token: auth && auth.token, key: S.uploadKey, id: state.serverId, kind: 'shots', shots });
      if (myId === state.uploadId && j.ok) state.attached.shots = true;
    } catch (e) { console.warn('attach shots', e); }
  }
  async function attachMedia(kind, myId) {
    const blob = state.media[kind];
    if (!blob || !state.serverId || state.attached[kind] || blob.size > 9e6) return;
    try {
      const j = await postServer({ action: 'attach', token: auth && auth.token, key: S.uploadKey, id: state.serverId, kind, data: await blobToDataUrl(blob) });
      if (myId === state.uploadId && j.ok) state.attached[kind] = true;
    } catch (e) { console.warn('attach', kind, e); }
  }

  /* GIF berbingkai: tiap pose tampil satu per satu di dalam frame (template) yang dipilih.
     Tata letak 1 foto yang rasionya sama dengan slot tata letak aslinya → foto tidak terpotong. */
  const GIF_LAYOUT = { strip4: 'gif-l4', strip: 'gif-l3', grid: 'single', story4: 'story' };
  async function makeGif() {
    const L = layout(), lid = L.shots === 1 ? L.id : GIF_LAYOUT[L.id] || 'single';
    const GL = PB.LAYOUTS.find(l => l.id === lid) || PB.LAYOUTS[0], k = 600 / (GL.cw || 1200);
    await PB.fontsReady();
    const frames = [];
    for (const p of state.shots) {
      const c = PB.compose(document.createElement('canvas'), { layout: GL.id, theme: state.theme, photos: hqPhotos(k, [p], GL.id), filter: filterSpec(), texts: texts(), scale: k });
      if (GL.id === L.id) drawStickers(c.getContext('2d'), c.width, c.height);
      frames.push(c); await frame();
    }
    return PB.encodeGif(frames, { delay: 800, tolerance: 0 });
  }
  async function makeLive() {
    const [cw, ch] = canvasSize(), vs = Math.min(1, 1280 / Math.max(cw, ch));
    const n = Math.min(...state.lives.map(l => l.length));
    const clips = state.lives.map(l => l.slice(l.length - n)); // sejajarkan di saat jepret
    const frames = await makeClipFrames(vs, () => {}, clips);
    frames.push(exportCanvas(vs)); // berakhir di foto tajam saat jepret
    const seq = [...Array(n).keys(), ...Array(14).fill(n)];
    return recordFrames(frames, LIVE_FPS, 1, () => {}, seq);
  }
  async function makeBoomerang() {
    const [cw, ch] = canvasSize(), vs = Math.min(1, 1280 / Math.max(cw, ch));
    const frames = await makeClipFrames(vs, () => {}, state.clips);
    return recordFrames(frames, 15, 3, () => {});
  }
  async function makeClipFrames(vs, onProg, clips) {
    const bg = bgObj(), fx = effectObj(), n = clips[0].length;
    const total = clips.length * n + n + 1; let done = 0;
    const step = async () => { onProg(Math.min(1, ++done / total)); if (done % 3 === 0) await frame(); };
    const proc = [];
    for (let i = 0; i < clips.length; i++) {
      proc[i] = [];
      for (let k = 0; k < n; k++) {
        const src = clips[i][k]; let c = src;
        // masker mode cepat; bingkai ganjil memakai masker bingkai sebelumnya (gerak 0,1 dtk nyaris sama) → 2× lebih cepat
        if (bg.id !== 'none') { try { const ms = k % 2 && k < n - 1 ? clips[i][k - 1] : src; c = PB.camera.composite(c, await PB.camera.maskFor(ms, { fast: true }), bg); } catch (e) { /* pakai asli */ } }
        c = withFx(c, src);
        try { c = fx.apply(c, i); } catch (e) { /* abaikan */ }
        proc[i][k] = c; await step();
      }
    }
    await PB.fontsReady();
    const frames = [];
    for (let k = 0; k < n; k++) { frames.push(exportCanvas(vs, proc.map(p => p[k]))); await step(); }
    proc.length = 0;
    return frames;
  }
  async function recordFrames(frames, fps, loops, onProg, order) {
    const w = frames[0].width & ~1, h = frames[0].height & ~1;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.drawImage(frames[0], 0, 0, w, h);
    const types = ['video/mp4;codecs=avc1.42E01F', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const mime = window.MediaRecorder && c.captureStream ? types.find(t => MediaRecorder.isTypeSupported(t)) : null;
    if (!mime) throw new Error('perangkat tidak mendukung perekaman video');
    const stream = c.captureStream(fps);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5e6 });
    const chunks = []; rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    const stopped = new Promise(r => { rec.onstop = r; });
    rec.start(250);
    const seq = order || pingpong(frames.length), total = seq.length * loops, t0 = performance.now();
    await new Promise(res => {
      const tick = () => {
        const i = Math.floor((performance.now() - t0) / (1000 / fps));
        if (i >= total) return res();
        x.drawImage(frames[seq[i % seq.length]], 0, 0, w, h); onProg(i / total);
        setTimeout(tick, 1000 / fps / 3);
      };
      tick();
    });
    await sleep(120); rec.stop(); await stopped; stream.getTracks().forEach(t => t.stop());
    return new Blob(chunks, { type: mime.split(';')[0] });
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
    if (kind === 'loading') $('qrLoadingText').textContent = msg || 'Menyiapkan QR…';
  }
  function blobToDataUrl(blob) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
  }
  function baseUrl() { return (S.gasUrl || '').trim().split('?')[0]; }
  async function postServer(payload) {
    const res = await fetch(baseUrl(), { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) });
    const txt = await res.text();
    let j; try { j = JSON.parse(txt); } catch (e) { throw new Error('Respons server tidak valid (cek akses Web App: "Siapa saja").'); }
    if (j.auth === false && payload.action !== 'login') { setTimeout(() => { logout(); toast(j.error || 'Sesi berakhir. Silakan login lagi.', 5000); }, 0); }
    if (!j.ok) throw new Error(j.error || 'Server menolak');
    return j;
  }
  async function doUpload(myId) {
    myId = myId || state.uploadId;
    state.qrBase = ''; renderQrNote();
    if (!baseUrl()) { setQrState('error', '<b>QR belum aktif.</b><br>Admin: isi URL server di ⚙ Pengaturan.<br>Sementara, gunakan tombol Cetak / Unduh.'); return; }
    setQrState('loading', 'Menyiapkan QR…');
    try {
      const payload = { action: 'upload', token: auth && auth.token, key: S.uploadKey, image: await blobToDataUrl(state.finalBlob), layout: state.layout, theme: state.theme,
        pending: extrasPlan() };
      const j = await postServer(payload);
      if (myId !== state.uploadId) return;
      if (j.auth === false) throw new Error(j.error);
      state.serverId = j.id;
      drawQr((S.downloadPage || PB.DEFAULTS.downloadPage) + '?id=' + encodeURIComponent(j.id));
      setQrState('qr');
      state.qrBase = j.retentionDays ? `Tersedia selama ${j.retentionDays} hari.` : ''; renderQrNote();
      await attachShots(myId);
      for (const k of Object.keys(state.media)) await attachMedia(k, myId); // hasil yang sudah jadi sebelum QR (coba lagi)
    } catch (e) {
      if (myId !== state.uploadId) return;
      console.error(e);
      const msg = /fetch|network/i.test(e.message || '') ? 'Tidak ada koneksi internet.' : (e.message || String(e));
      setQrState('error', 'Gagal membuat QR: ' + escapeHtml(msg) + '<br><button class="btn btn-ghost sm" id="btnRetryUpload">Coba lagi</button>');
      const rb = $('btnRetryUpload'); if (rb) rb.onclick = () => doUpload();
    }
  }
  function drawQr(url) {
    if (typeof qrcode !== 'function') throw new Error('Pustaka QR tidak termuat (cek internet)');
    const qr = qrcode(0, 'M'); qr.addData(url); qr.make();
    const n = qr.getModuleCount(), margin = 3, px = Math.floor(520 / (n + margin * 2));
    const c = $('qrCanvas'); c.width = c.height = px * (n + margin * 2);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#15111a';
    for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) if (qr.isDark(r, col)) x.fillRect((col + margin) * px, (r + margin) * px, px, px);
  }

  const stamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  function saveBlob(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000);
  }
  $('btnPrint').addEventListener('click', () => window.print());
  $('btnDownloadLocal').addEventListener('click', async () => {
    if (!state.finalBlob) return;
    const files = [new File([state.finalBlob], `ELS-Photobooth-${stamp()}.jpg`, { type: 'image/jpeg' })];
    if (PB.cam.isMobile) mediaFiles().forEach(f => files.push(f));
    // HP: menu bagikan (Simpan Gambar/Video, Story, WhatsApp) bila tersedia
    if (PB.cam.isMobile && navigator.canShare) {
      try {
        if (navigator.canShare({ files })) { await navigator.share({ files, title: 'Photobooth ELS.ID' }); return; }
      } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    files.forEach((f, i) => setTimeout(() => saveBlob(f, f.name), i * 400));
  });
  const extOf = b => /gif/.test(b.type) ? 'gif' : /mp4/.test(b.type) ? 'mp4' : 'webm';
  const mediaFiles = () => Object.keys(state.media || {}).map(k => new File([state.media[k]], `ELS-${OUT[k].file}-${stamp()}.${extOf(state.media[k])}`, { type: state.media[k].type }));
  $('btnDownloadVideo').addEventListener('click', () => { mediaFiles().forEach((f, i) => setTimeout(() => saveBlob(f, f.name), i * 400)); });
  $('btnFinish').addEventListener('click', () => { state.uploadId++; show('home'); toast('Terima kasih! 🧡'); });

  /* ---------- ADMIN ---------- */
  const modal = $('adminModal');
  document.querySelectorAll('.modal [data-close]').forEach(b => b.addEventListener('click', () => { b.closest('.modal').hidden = true; }));
  $('btnAdmin').addEventListener('click', () => {
    modal.hidden = false; $('pinView').hidden = false; $('settingsView').hidden = true;
    $('pinInput').value = ''; setTimeout(() => $('pinInput').focus(), 50);
  });
  function checkPin() {
    if ($('pinInput').value === String(S.pin || '1234')) { $('pinView').hidden = true; $('settingsView').hidden = false; fillSettings(); }
    else { toast('PIN salah'); $('pinInput').value = ''; }
  }
  $('btnPinOk').addEventListener('click', checkPin);
  $('pinInput').addEventListener('keydown', e => { if (e.key === 'Enter') checkPin(); });

  async function fillSettings() {
    $('sGasUrl').value = S.gasUrl; $('sKey').value = S.uploadKey;
    $('sBrand').value = S.brand; $('sTitle').value = S.title; $('sFooter').value = S.footer; $('sHashtag').value = S.hashtag; $('sPromoTitle').value = S.promoTitle || ''; $('sPromoSub').value = S.promoSub || '';
    $('sLogoPreview').src = S.logo || '';
    $('sRes').value = S.resolution || 'max'; $('sQuality').value = qualityObj(S.quality).id; $('sAskQuality').checked = S.askQuality !== false; $('sLive').checked = S.live !== false;
    $('sCountdown').value = S.countdown; $('sReset').value = S.resetSeconds;
    $('sMirror').checked = !!S.mirror; $('sSound').checked = !!S.sound; $('sMask').value = S.maskMode; $('sPin').value = '';
    const cams = await PB.camera.listCameras();
    $('sCamera').innerHTML = '<option value="">Otomatis (HP: belakang · PC: depan)</option>' +
      cams.map((c, i) => `<option value="${escapeHtml(c.deviceId)}">${escapeHtml(c.label || 'Kamera ' + (i + 1))}</option>`).join('');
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
      brand: $('sBrand').value.trim(), title: $('sTitle').value.trim(), footer: $('sFooter').value.trim(), hashtag: $('sHashtag').value.trim(), promoTitle: $('sPromoTitle').value.trim(), promoSub: $('sPromoSub').value.trim(),
      logo: $('sLogoPreview').getAttribute('src') || '',
      cameraId: $('sCamera').value, resolution: $('sRes').value, quality: $('sQuality').value, askQuality: $('sAskQuality').checked, live: $('sLive').checked,
      countdown: Math.min(10, Math.max(1, +$('sCountdown').value || 3)), resetSeconds: Math.min(600, Math.max(20, +$('sReset').value || 90)),
      mirror: $('sMirror').checked, sound: $('sSound').checked, maskMode: $('sMask').value
    });
    if ($('sPin').value.trim()) S.pin = $('sPin').value.trim();
    if (!PB.saveSettings()) toast('Penyimpanan penuh — coba logo lebih kecil');
    await loadLogo(); refreshHomeBrand(); buildMarquee(); buildTemplateGrid();
    if (camChanged && PB.cam.ready) { await PB.camera.start(); updateFlip(); }
    modal.hidden = true; toast('Pengaturan disimpan ✓');
  });

  /* ---------- LOGIN & AKUN ---------- */
  const AUTH_KEY = 'elspb-auth';
  var auth = (() => { // { token, user }
    try {
      const a = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
      if (!a || !a.token) return null;
      const d = JSON.parse(atob(a.token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/')));
      return d.e > Date.now() ? a : null;
    } catch (e) { return null; }
  })();
  function setAuth(a) {
    auth = a;
    try { if (a) localStorage.setItem(AUTH_KEY, JSON.stringify(a)); else localStorage.removeItem(AUTH_KEY); } catch (e) { /* abaikan */ }
    refreshAccount();
  }
  const api = (action, extra) => postServer(Object.assign({ action, token: auth && auth.token }, extra || {}));
  let setupMode = false;
  function refreshLoginBrand() {
    const src = S.logo || PB.DEFAULT_LOGO;
    $('loginLogo').innerHTML = src ? `<img src="${src}" alt="ELS.ID">` : '';
  }
  function setSetupMode(on) {
    setupMode = on;
    $('setupFields').hidden = !on;
    $('lgKeyWrap').hidden = !on || !!S.uploadKey; // perangkat yang sudah punya kunci tidak perlu mengetik lagi
    $('loginSub').textContent = on ? 'Buat akun Super Admin pertama' : 'Masuk dengan akun cabang';
    $('btnLogin').textContent = on ? 'Buat Super Admin' : 'Masuk';
    $('btnSetupToggle').textContent = on ? '← Kembali ke login' : 'Belum ada akun? Buat Super Admin pertama';
    $('lgPass').autocomplete = on ? 'new-password' : 'current-password';
    $('loginErr').textContent = '';
  }
  function showLogin() {
    show('login'); setSetupMode(false);
    $('btnSetupToggle').hidden = true;
    api('status').then(j => { $('btnSetupToggle').hidden = !j.needsSetup; if (j.needsSetup) setSetupMode(true); }).catch(() => {});
  }
  $('btnSetupToggle').addEventListener('click', () => setSetupMode(!setupMode));
  $('loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('loginErr'), btn = $('btnLogin'); err.textContent = '';
    const username = $('lgUser').value.trim().toLowerCase(), password = $('lgPass').value;
    if (!username || !password) { err.textContent = 'Isi username dan kata sandi'; return; }
    btn.disabled = true; const label = btn.textContent; btn.textContent = 'Memeriksa…';
    try {
      const j = setupMode
        ? await api('bootstrap', { key: $('lgKey').value.trim() || S.uploadKey, username, password, name: $('lgName').value.trim() })
        : await api('login', { username, password });
      $('lgPass').value = ''; $('lgKey').value = '';
      setAuth({ token: j.token, user: j.user });
      show('home'); toast(`Halo, ${j.user.name}! 👋`);
    } catch (x) { err.textContent = /fetch|network/i.test(x.message || '') ? 'Tidak ada koneksi internet' : x.message; }
    finally { btn.disabled = false; btn.textContent = label; }
  });
  function refreshAccount() {
    const u = auth && auth.user;
    $('accBranch').textContent = u ? (u.role === 'super' ? 'Super Admin' : u.branch) : 'Akun';
  }
  async function verifySession() {
    try { const j = await api('me'); setAuth({ token: auth.token, user: j.user }); }
    catch (e) { /* offline: tetap pakai sesi tersimpan; sesi tidak sah ditangani postServer */ }
  }
  function logout() {
    setAuth(null);
    document.querySelectorAll('.modal').forEach(m => { m.hidden = true; });
    showLogin();
  }
  $('btnAccount').addEventListener('click', () => {
    const u = auth && auth.user; if (!u) return;
    $('accName').textContent = u.name;
    $('accInfo').textContent = `@${u.username} · ${u.role === 'super' ? 'Super Admin' : 'Cabang ' + u.branch}`;
    $('btnManageUsers').hidden = u.role !== 'super';
    $('pwForm').hidden = true;
    $('accountModal').hidden = false;
  });
  $('btnLogout').addEventListener('click', () => { logout(); toast('Sudah keluar'); });
  $('btnChangePw').addEventListener('click', () => { $('pwForm').hidden = !$('pwForm').hidden; });
  $('pwForm').addEventListener('submit', async e => {
    e.preventDefault();
    if ($('pwNew').value !== $('pwNew2').value) { toast('Kata sandi baru tidak sama'); return; }
    try {
      const j = await api('changePassword', { oldPassword: $('pwOld').value, newPassword: $('pwNew').value });
      setAuth({ token: j.token, user: j.user });
      ['pwOld', 'pwNew', 'pwNew2'].forEach(id => { $(id).value = ''; });
      $('pwForm').hidden = true; toast('Kata sandi diganti ✓ (perangkat lain akan diminta login ulang)', 4500);
    } catch (x) { toast(x.message, 4000); }
  });

  /* Super Admin: kelola akun cabang */
  let branchList = [], editing = null;
  $('btnManageUsers').addEventListener('click', () => { $('accountModal').hidden = true; $('usersModal').hidden = false; loadUsers(); });
  async function loadUsers() {
    $('userList').innerHTML = '<p class="muted">Memuat…</p>';
    try {
      const j = await api('listUsers');
      branchList = j.branches || [];
      $('ufBranch').innerHTML = branchList.map(b => `<option>${escapeHtml(b)}</option>`).join('');
      $('branchText').value = branchList.join('\n');
      $('userList').innerHTML = '';
      j.users.forEach(u => {
        const row = document.createElement('div'); row.className = 'user-row';
        row.innerHTML = `<div><b>${escapeHtml(u.name)}${u.role === 'super' ? '<span class="tag">SUPER</span>' : ''}${u.active ? '' : '<span class="tag off">NONAKTIF</span>'}</b>
          <small>@${escapeHtml(u.username)} · ${escapeHtml(u.branch)}${u.lastLogin ? ' · login ' + new Date(u.lastLogin).toLocaleDateString('id-ID') : ''}</small></div>
          <div class="ur-act"><button class="btn btn-ghost sm" data-e>Ubah</button>${u.username === auth.user.username ? '' : '<button class="btn btn-ghost sm" data-d>Hapus</button>'}</div>`;
        row.querySelector('[data-e]').onclick = () => editUser(u);
        const d = row.querySelector('[data-d]');
        if (d) d.onclick = async () => {
          if (!confirm(`Hapus akun @${u.username}? Perangkat yang memakai akun ini akan keluar.`)) return;
          try { await api('deleteUser', { username: u.username }); toast('Akun dihapus'); loadUsers(); } catch (x) { toast(x.message); }
        };
        $('userList').appendChild(row);
      });
      editUser(null);
      api('stats').then(st => {
        $('statsBox').innerHTML = `<span>Foto ${st.days} hari terakhir: <b>${st.total}</b></span>` +
          Object.keys(st.perBranch).sort().map(b => `<span>${escapeHtml(b)}: <b>${st.perBranch[b]}</b></span>`).join('');
      }).catch(() => { $('statsBox').innerHTML = ''; });
    } catch (x) { $('userList').innerHTML = `<p class="muted">${escapeHtml(x.message)}</p>`; }
  }
  function editUser(u) {
    editing = u;
    $('ufTitle').textContent = u ? `✏️ Ubah @${u.username}` : '➕ Tambah akun';
    $('ufUser').value = u ? u.username : ''; $('ufUser').disabled = !!u;
    $('ufName').value = u ? u.name : '';
    $('ufRole').value = u ? u.role : 'cabang';
    if (u && u.role !== 'super') $('ufBranch').value = u.branch;
    $('ufPass').value = ''; $('ufPwHint').textContent = u ? '(kosongkan jika tidak diganti)' : '(min. 6)';
    $('ufActive').checked = u ? u.active : true;
    $('ufReset').hidden = !u;
    $('ufBranch').disabled = $('ufRole').value === 'super';
  }
  $('ufRole').addEventListener('change', () => { $('ufBranch').disabled = $('ufRole').value === 'super'; });
  $('ufReset').addEventListener('click', () => editUser(null));
  $('userForm').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = $('ufSave'); btn.disabled = true;
    try {
      await api('saveUser', { username: $('ufUser').value.trim().toLowerCase(), name: $('ufName').value.trim(), role: $('ufRole').value,
        branch: $('ufBranch').value, password: $('ufPass').value || undefined, active: $('ufActive').checked });
      toast(editing ? 'Akun diperbarui ✓' : 'Akun dibuat ✓'); loadUsers();
    } catch (x) { toast(x.message, 4000); }
    finally { btn.disabled = false; }
  });
  $('btnSaveBranches').addEventListener('click', async () => {
    try { await api('setBranches', { branches: $('branchText').value.split('\n') }); toast('Daftar cabang disimpan ✓'); loadUsers(); }
    catch (x) { toast(x.message); }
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
  }
  async function keepAwake() {
    try { if ('wakeLock' in navigator) await navigator.wakeLock.request('screen'); } catch (e) { /* abaikan */ }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });

  async function init() {
    if (PB.cam.isMobile) { // dibuka di HP pelanggan sendiri
      $('homeSub').innerHTML = 'Pilih frame favorit, bergaya di depan kamera, lalu <b>simpan ke HP</b> — foto, Live, GIF &amp; Boomerang, gratis.';
      $('homeStep3').innerHTML = '<b>3</b>Simpan ke HP';
    }
    const eo = PB.THEMES.find(t => t.id === 'els-orange'); if (eo) eo.cat = 'els';
    await loadLogo();
    refreshHomeBrand(); refreshLoginBrand();
    if (!auth) showLogin();
    else { show('home'); refreshAccount(); verifySession(); }
    await PB.fontsReady();
    const sp = seasonal(); if (sp) state.theme = sp.id;
    buildLayoutTabs(); buildTemplateGrid();
    buildMarquee();
    await loadCustomBackgrounds();
    if (auth && state.screen === 'home') show('home');
    keepAwake();
    if (PB.keyFromLink) toast('Kunci server tersimpan ✓', 5000);
    // AI latar dimuat saat dibutuhkan (PC: saat buka kamera, HP: setelah foto) agar awal aplikasi ringan
    if (PB.stickersReady) PB.stickersReady.then(() => { Object.keys(stkSrc).forEach(k => delete stkSrc[k]); }).catch(() => {});
    // panaskan efek sekali (panggilan pertama lebih lambat)
    if (!MOBILE) setTimeout(() => { const c = document.createElement('canvas'); c.width = 320; c.height = 240; c.getContext('2d').fillRect(0, 0, 320, 240);
      EFFECTS().forEach((fx, i) => { try { fx.apply(c, i); } catch (e) { /* abaikan */ } }); }, 4000);
  }
  window.PBApp = { state, show, compose: () => buildFinal(), openEditor, goResult };
  init();
})();
