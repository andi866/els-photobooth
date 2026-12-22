/**
 * ELS Photobooth — server penyimpanan foto + halaman download (Google Apps Script).
 *
 * Cara pakai singkat:
 *   1. Jalankan fungsi `setup()` sekali dari editor (izinkan akses Drive).
 *      Lihat Log: berisi UPLOAD_KEY yang harus diisi di Pengaturan kiosk.
 *   2. Deploy > New deployment > Web app
 *        Execute as: Me   |   Who has access: Anyone
 *   3. Salin URL /exec ke Pengaturan kiosk (⚙) lalu klik "Tes koneksi".
 *
 * Script Properties:
 *   UPLOAD_KEY      kunci rahasia kiosk (wajib cocok saat upload)
 *   FOLDER_ID       folder Drive tempat foto (dibuat otomatis oleh setup)
 *   RETENTION_DAYS  lama foto disimpan sebelum dihapus otomatis (bawaan 7)
 *   BRAND           nama yang tampil di halaman download (bawaan "ELS")
 *   USERS           akun login (JSON; kata sandi di-hash + salt) — dikelola Super Admin dari aplikasi
 *   BRANCHES        daftar cabang (JSON) — bisa diubah Super Admin
 *   AUTH_SECRET     kunci tanda tangan sesi (dibuat otomatis)
 *
 * Akun: Super Admin pertama dibuat dari layar login aplikasi ("Buat Super Admin") dengan UPLOAD_KEY.
 * Setelah itu Super Admin membuat akun tiap cabang. Upload foto wajib login (atau UPLOAD_KEY).
 */

var MAX_BASE64 = 15 * 1024 * 1024; // ±11 MB gambar
var MAX_VIDEO_BASE64 = 14 * 1024 * 1024; // ±10 MB video boomerang

function props_() { return PropertiesService.getScriptProperties(); }
function retentionDays_() { return Number(props_().getProperty('RETENTION_DAYS')) || 7; }

function folder_() {
  var p = props_(), id = p.getProperty('FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* buat ulang */ } }
  var f = DriveApp.createFolder('ELS Photobooth');
  p.setProperty('FOLDER_ID', f.getId());
  return f;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- Akun & sesi ---------- */
var BRANCHES_DEFAULT = ['Purwokerto', 'Yogya', 'Solo', 'Semarang', 'Tegal', 'Babarsari', 'Madiun', 'Gejayan', 'Pekalongan'];
var SESSION_DAYS = 30;

function branches_() {
  try { var b = JSON.parse(props_().getProperty('BRANCHES') || 'null'); if (b && b.length) return b; } catch (e) { /* bawaan */ }
  return BRANCHES_DEFAULT.slice();
}
function users_() { try { return JSON.parse(props_().getProperty('USERS') || '{}'); } catch (e) { return {}; } }
function saveUsers_(u) { props_().setProperty('USERS', JSON.stringify(u)); }
function hasSuper_(u) { u = u || users_(); return Object.keys(u).some(function (k) { return u[k].role === 'super' && u[k].active !== false; }); }
function secret_() {
  var p = props_(), s = p.getProperty('AUTH_SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('AUTH_SECRET', s); }
  return s;
}
function hex_(bytes) { var o = ''; for (var i = 0; i < bytes.length; i++) o += ('0' + ((bytes[i] + 256) % 256).toString(16)).slice(-2); return o; }
function hashPw_(pw, salt) {
  var h = salt + '|' + pw;
  for (var i = 0; i < 300; i++) h = hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + '|' + salt, Utilities.Charset.UTF_8));
  return h;
}
function b64u_(str) { return Utilities.base64EncodeWebSafe(str, Utilities.Charset.UTF_8).replace(/=+$/, ''); }
function sign_(payload) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(payload, secret_())).replace(/=+$/, ''); }
function makeToken_(username, u) {
  var payload = JSON.stringify({ u: username, v: u.ver || 1, e: Date.now() + SESSION_DAYS * 86400000 });
  return b64u_(payload) + '.' + sign_(payload);
}
/* Token sah → data akun (tanpa hash), selain itu null */
function auth_(token) {
  if (!token || typeof token !== 'string' || token.indexOf('.') < 0) return null;
  var parts = token.split('.'), payload;
  try { payload = Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString('UTF-8'); } catch (e) { return null; }
  if (sign_(payload) !== parts[1]) return null;
  var d; try { d = JSON.parse(payload); } catch (e) { return null; }
  if (!d || d.e < Date.now()) return null;
  var u = users_()[d.u];
  if (!u || u.active === false || (u.ver || 1) !== d.v) return null;
  return publicUser_(d.u, u);
}
function publicUser_(username, u) {
  return { username: username, name: u.name || username, role: u.role || 'cabang', branch: u.role === 'super' ? 'Semua cabang' : (u.branch || ''), active: u.active !== false, created: u.created || 0, lastLogin: u.lastLogin || 0 };
}
function cleanName_(s) { return String(s || '').toLowerCase().trim(); }
function validUsername_(s) { return /^[a-z0-9._-]{3,30}$/.test(s); }
function validPw_(s) { return typeof s === 'string' && s.length >= 6 && s.length <= 100; }
function setPw_(u, pw) { u.salt = Utilities.getUuid().replace(/-/g, ''); u.hash = hashPw_(pw, u.salt); u.ver = (u.ver || 0) + 1; }

/* Gagal login berulang → kunci 15 menit per akun */
function loginLocked_(username) { return Number(CacheService.getScriptCache().get('lf_' + username) || 0) >= 6; }
function loginFail_(username) {
  var c = CacheService.getScriptCache(), k = 'lf_' + username;
  c.put(k, String(Number(c.get(k) || 0) + 1), 900);
}

function handleAuth_(body) {
  var act = body.action, lock;
  if (act === 'status') return { ok: true, needsSetup: !hasSuper_(), branches: branches_() };

  if (act === 'bootstrap') { // Super Admin pertama — wajib UPLOAD_KEY
    var key = props_().getProperty('UPLOAD_KEY');
    if (!key || body.key !== key) return { ok: false, error: 'Kunci setup salah' };
    lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      var all = users_();
      if (hasSuper_(all)) return { ok: false, error: 'Super Admin sudah ada. Silakan login.' };
      var un = cleanName_(body.username);
      if (!validUsername_(un)) return { ok: false, error: 'Username 3–30 huruf kecil/angka (boleh . _ -)' };
      if (!validPw_(body.password)) return { ok: false, error: 'Kata sandi minimal 6 karakter' };
      var nu = { name: String(body.name || un).slice(0, 60), role: 'super', branch: '', active: true, created: Date.now() };
      setPw_(nu, body.password); all[un] = nu; saveUsers_(all);
      return { ok: true, token: makeToken_(un, nu), user: publicUser_(un, nu) };
    } finally { lock.releaseLock(); }
  }

  if (act === 'login') {
    var name = cleanName_(body.username);
    if (loginLocked_(name)) return { ok: false, error: 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.' };
    var users = users_(), u = users[name];
    if (!u || u.active === false || hashPw_(String(body.password || ''), u.salt) !== u.hash) {
      loginFail_(name); return { ok: false, error: 'Username atau kata sandi salah' };
    }
    CacheService.getScriptCache().remove('lf_' + name);
    u.lastLogin = Date.now(); saveUsers_(users);
    return { ok: true, token: makeToken_(name, u), user: publicUser_(name, u), branches: branches_() };
  }

  var me = auth_(body.token);
  if (!me) return { ok: false, auth: false, error: 'Sesi berakhir. Silakan login lagi.' };
  if (act === 'me') return { ok: true, user: me, branches: branches_() };

  if (act === 'changePassword') {
    lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      var us = users_(), mu = us[me.username];
      if (hashPw_(String(body.oldPassword || ''), mu.salt) !== mu.hash) return { ok: false, error: 'Kata sandi lama salah' };
      if (!validPw_(body.newPassword)) return { ok: false, error: 'Kata sandi baru minimal 6 karakter' };
      setPw_(mu, body.newPassword); saveUsers_(us);
      return { ok: true, token: makeToken_(me.username, mu), user: publicUser_(me.username, mu) };
    } finally { lock.releaseLock(); }
  }

  // ---- khusus Super Admin ----
  if (me.role !== 'super') return { ok: false, error: 'Khusus Super Admin' };
  if (act === 'listUsers') {
    var list = users_();
    return { ok: true, branches: branches_(), users: Object.keys(list).sort().map(function (k) { return publicUser_(k, list[k]); }) };
  }
  if (act === 'saveUser') {
    lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      var db = users_(), id = cleanName_(body.username), isNew = !db[id];
      if (!validUsername_(id)) return { ok: false, error: 'Username 3–30 huruf kecil/angka (boleh . _ -)' };
      if (isNew && !validPw_(body.password)) return { ok: false, error: 'Kata sandi minimal 6 karakter' };
      if (body.password && !validPw_(body.password)) return { ok: false, error: 'Kata sandi minimal 6 karakter' };
      var role = body.role === 'super' ? 'super' : 'cabang';
      if (role === 'cabang' && branches_().indexOf(body.branch) < 0) return { ok: false, error: 'Pilih cabang' };
      if (id === me.username && (role !== 'super' || body.active === false)) return { ok: false, error: 'Tidak bisa menurunkan / menonaktifkan akun sendiri' };
      var rec = db[id] || { created: Date.now() };
      rec.name = String(body.name || id).slice(0, 60); rec.role = role; rec.branch = role === 'super' ? '' : body.branch;
      var wasActive = rec.active !== false; rec.active = body.active !== false;
      if (body.password) setPw_(rec, body.password);
      else if (wasActive && !rec.active) rec.ver = (rec.ver || 1) + 1; // keluar paksa dari semua perangkat
      db[id] = rec; saveUsers_(db);
      return { ok: true, user: publicUser_(id, rec) };
    } finally { lock.releaseLock(); }
  }
  if (act === 'deleteUser') {
    var del = cleanName_(body.username);
    if (del === me.username) return { ok: false, error: 'Tidak bisa menghapus akun sendiri' };
    lock = LockService.getScriptLock(); lock.waitLock(10000);
    try { var dd = users_(); delete dd[del]; saveUsers_(dd); return { ok: true }; } finally { lock.releaseLock(); }
  }
  if (act === 'setBranches') {
    var bl = (body.branches || []).map(function (x) { return String(x).trim().slice(0, 40); }).filter(String);
    if (!bl.length) return { ok: false, error: 'Daftar cabang kosong' };
    props_().setProperty('BRANCHES', JSON.stringify(bl));
    return { ok: true, branches: bl };
  }
  if (act === 'stats') { // jumlah foto per cabang selama masa simpan
    var it = folder_().getFiles(), per = {}, total = 0;
    while (it.hasNext()) {
      var f = it.next(); if (/-(boomerang|live|gif|foto\d+)\.\w+$/.test(f.getName())) continue; // hanya foto utama
      var br = ''; try { br = JSON.parse(f.getDescription() || '{}').branch || ''; } catch (e) { br = ''; }
      br = br || 'Tanpa cabang'; per[br] = (per[br] || 0) + 1; total++;
    }
    return { ok: true, total: total, perBranch: per, days: retentionDays_() };
  }
  return { ok: false, error: 'Aksi tidak dikenal' };
}

/* ---------- Upload dari aplikasi ---------- */
function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var key = props_().getProperty('UPLOAD_KEY');
    var keyOk = !!key && body.key === key;

    if (body.action === 'ping') return json_({ ok: true, trusted: keyOk, folder: folder_().getName(), retentionDays: retentionDays_() });
    if (body.action !== 'upload' && body.action !== 'attach') return json_(handleAuth_(body));

    // Wajib login (atau kunci kiosk lama)
    var who = auth_(body.token);
    if (!who && !keyOk) return json_({ ok: false, auth: false, error: 'Silakan login dulu untuk membuat QR.' });
    if (body.action === 'attach') return json_(attach_(body, who, keyOk));

    var b64 = String(body.image || '').replace(/^data:image\/[a-z]+;base64,/i, '');
    if (!b64) return json_({ ok: false, error: 'Gambar kosong' });
    if (b64.length > MAX_BASE64) return json_({ ok: false, error: 'Gambar terlalu besar' });

    var bytes = Utilities.base64Decode(b64);
    // Pastikan benar-benar JPEG (FF D8) atau PNG (89 50)
    var b0 = (bytes[0] + 256) % 256, b1 = (bytes[1] + 256) % 256;
    var isJpg = b0 === 0xFF && b1 === 0xD8, isPng = b0 === 0x89 && b1 === 0x50;
    if (!isJpg && !isPng) return json_({ ok: false, error: 'Format gambar tidak didukung' });

    var branch = who ? (who.role === 'super' ? String(body.branch || 'Pusat') : who.branch) : 'Kiosk';
    var tz = Session.getScriptTimeZone() || 'Asia/Jakarta';
    var name = 'ELS-' + branch.replace(/[^\w-]+/g, '') + '-' + Utilities.formatDate(new Date(), tz, 'yyyyMMdd-HHmmss') + '-' +
      Math.random().toString(36).slice(2, 7) + (isJpg ? '.jpg' : '.png');
    var file = folder_().createFile(Utilities.newBlob(bytes, isJpg ? 'image/jpeg' : 'image/png', name));
    var kind = /^(boomerang|live|gif)$/.test(String(body.kind || '')) ? String(body.kind) : 'boomerang';
    var videoId = saveVideo_(body.video, name, kind);
    var shots = saveShots_(body.shots, name); // (aplikasi lama) foto satuan ikut di unggahan pertama
    // hasil yang menyusul (foto satuan, Live, GIF, Boomerang) → halaman download menunggu
    var pending = (Array.isArray(body.pending) ? body.pending : []).filter(function (k) { return /^(boomerang|live|gif|shots)$/.test(String(k)); }).slice(0, 4);
    var media = videoId ? [{ k: kind, id: videoId }] : [];
    file.setDescription(JSON.stringify({ layout: body.layout || '', theme: body.theme || '', video: videoId, kind: videoId ? kind : '', media: media, shots: shots, pending: pending, branch: branch, user: who ? who.username : 'kiosk' }));

    return json_({ ok: true, id: file.getId(), name: name, video: !!videoId, retentionDays: retentionDays_() });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

/* Foto satuan tiap jepretan (maks. 8, JPEG) */
function saveShots_(list, photoName) {
  var ids = [];
  (Array.isArray(list) ? list.slice(0, 8) : []).forEach(function (d, i) {
    var sb = String(d || '').replace(/^data:image\/jpeg;base64,/i, '');
    if (!sb || sb.length > MAX_BASE64) return;
    var by = Utilities.base64Decode(sb);
    if (((by[0] + 256) % 256) !== 0xFF || ((by[1] + 256) % 256) !== 0xD8) return;
    ids.push(folder_().createFile(Utilities.newBlob(by, 'image/jpeg', photoName.replace(/\.(jpg|png)$/i, '') + '-foto' + (i + 1) + '.jpg')).getId());
  });
  return ids;
}

/* Tambahkan Live Foto / GIF / Boomerang ke foto yang sudah punya QR */
function attach_(body, who, keyOk) {
  var kind = String(body.kind || '');
  if (!/^(boomerang|live|gif|shots)$/.test(kind)) return { ok: false, error: 'Jenis tidak dikenal' };
  var f = photoFile_(String(body.id || ''));
  if (!f) return { ok: false, error: 'Foto tidak ditemukan' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var meta = {}; try { meta = JSON.parse(f.getDescription() || '{}'); } catch (x) { meta = {}; }
    var owner = meta.user || 'kiosk';
    if (!keyOk && !(who && (who.role === 'super' || who.username === owner))) return { ok: false, error: 'Bukan foto milik akun ini' };
    meta.media = meta.media || [];
    if (kind === 'shots') {
      if ((meta.shots || []).length) return { ok: true, dup: true };
      meta.shots = saveShots_(body.shots, f.getName());
      meta.pending = (meta.pending || []).filter(function (k) { return k !== 'shots'; });
      f.setDescription(JSON.stringify(meta));
      return { ok: true, n: meta.shots.length };
    }
    if (meta.media.some(function (m) { return m.k === kind; })) return { ok: true, dup: true };
    var id = saveVideo_(body.data, f.getName(), kind);
    if (!id) return { ok: false, error: 'File tidak valid' };
    meta.media.push({ k: kind, id: id });
    if (kind === 'boomerang' && !meta.video) { meta.video = id; meta.kind = 'boomerang'; }
    meta.pending = (meta.pending || []).filter(function (k) { return k !== kind; });
    f.setDescription(JSON.stringify(meta));
    return { ok: true, id: id };
  } finally { lock.releaseLock(); }
}

/* Klip gerak (opsional): Boomerang / Live Foto (MP4 atau WebM) atau GIF animasi, disimpan di folder yang sama */
function saveVideo_(dataUrl, photoName, kind) {
  if (!dataUrl) return '';
  var str = String(dataUrl), m = str.match(/^data:(?:video\/(mp4|webm)|image\/(gif))[^,]*;base64,/i);
  if (!m) return '';
  var b64 = str.slice(str.indexOf(',') + 1);
  if (!b64 || b64.length > MAX_VIDEO_BASE64) return '';
  var bytes = Utilities.base64Decode(b64), ext = (m[1] || m[2]).toLowerCase();
  var b = function (i) { return (bytes[i] + 256) % 256; };
  var ok = ext === 'mp4' ? (b(4) === 0x66 && b(5) === 0x74 && b(6) === 0x79 && b(7) === 0x70) // 'ftyp'
    : ext === 'gif' ? (b(0) === 0x47 && b(1) === 0x49 && b(2) === 0x46 && b(3) === 0x38) // 'GIF8'
    : (b(0) === 0x1A && b(1) === 0x45 && b(2) === 0xDF && b(3) === 0xA3); // EBML
  if (!ok) return '';
  var mime = ext === 'gif' ? 'image/gif' : 'video/' + ext;
  var f = folder_().createFile(Utilities.newBlob(bytes, mime, photoName.replace(/\.(jpg|png)$/i, '') + '-' + (kind || 'boomerang') + '.' + ext));
  return f.getId();
}

/* Batas upload tanpa kunci: ANON_LIMIT_PER_HOUR (bawaan 60) per jam */
function rateOk_() {
  var limit = Number(props_().getProperty('ANON_LIMIT_PER_HOUR')) || 60;
  var cache = CacheService.getScriptCache(), k = 'rl_' + Math.floor(Date.now() / 3600000);
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    var n = Number(cache.get(k) || 0);
    if (n >= limit) return false;
    cache.put(k, String(n + 1), 3700);
    return true;
  } finally { lock.releaseLock(); }
}

/* ---------- Halaman download (dibuka dari QR) ---------- */
function doGet(e) {
  var id = e && e.parameter && e.parameter.id;
  // JSON untuk halaman download di GitHub Pages (d.html)
  if (id && e.parameter.format === 'json') {
    try {
      var f = photoFile_(id);
      if (!f) return json_({ ok: false, error: 'Foto tidak ditemukan atau sudah kedaluwarsa' });
      var b = f.getBlob(), video = '', kind = '', meta = {};
      try { meta = JSON.parse(f.getDescription() || '{}'); video = meta.video || ''; kind = meta.kind || (video ? 'boomerang' : ''); } catch (x) { video = ''; }
      var age = Date.now() - f.getDateCreated().getTime();
      var res = { ok: true, name: f.getName(), mime: b.getContentType(), video: video, kind: kind, media: meta.media || [], shots: meta.shots || [],
        pending: age < 10 * 60000 ? (meta.pending || []) : [], retentionDays: retentionDays_(), created: f.getDateCreated().getTime() };
      if (e.parameter.meta !== '1') res.data = Utilities.base64Encode(b.getBytes()); // meta=1: hanya daftar (untuk cek Live/GIF yang menyusul)
      return json_(res);
    } catch (err) { return json_({ ok: false, error: 'Foto tidak ditemukan' }); }
  }
  if (!id) {
    return HtmlService.createHtmlOutput('<div style="font-family:sans-serif;padding:40px;text-align:center">' +
      '<h2>ELS Photobooth</h2><p>Server aktif ✅</p></div>').setTitle('ELS Photobooth');
  }
  var t = HtmlService.createTemplateFromFile('Download');
  t.brand = props_().getProperty('BRAND') || 'ELS';
  t.retention = retentionDays_();
  t.found = false;
  try {
    var file = photoFile_(id);
    if (file) {
      var blob = file.getBlob();
      t.found = true;
      t.name = file.getName();
      t.mime = blob.getContentType();
      t.dataUrl = 'data:' + t.mime + ';base64,' + Utilities.base64Encode(blob.getBytes());
    }
  } catch (err) { t.found = false; }
  return t.evaluate()
    .setTitle(t.brand + ' Photobooth — Foto Kamu')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* Hanya file di folder photobooth & belum kedaluwarsa yang boleh dibuka */
function photoFile_(id) {
  if (!/^[\w-]{20,}$/.test(id)) return null;
  var file = DriveApp.getFileById(id);
  if (file.isTrashed()) return null;
  var folderId = folder_().getId(), parents = file.getParents(), inFolder = false;
  while (parents.hasNext()) { if (parents.next().getId() === folderId) { inFolder = true; break; } }
  if (!inFolder) return null;
  var ageDays = (Date.now() - file.getDateCreated().getTime()) / 86400000;
  if (ageDays > retentionDays_()) return null;
  return file;
}

/* ---------- Pemeliharaan ---------- */
function cleanupOld() {
  var limit = Date.now() - retentionDays_() * 86400000;
  var it = folder_().getFiles(), n = 0;
  while (it.hasNext()) {
    var f = it.next();
    if (f.getDateCreated().getTime() < limit) { f.setTrashed(true); n++; }
  }
  console.log('Foto lama dipindah ke sampah: ' + n);
}

/** Jalankan sekali: buat folder, kunci upload, dan trigger pembersihan harian. */
function setup() {
  var p = props_();
  folder_();
  // Secret.gs (tidak masuk git) boleh berisi: var SECRET_UPLOAD_KEY = '...';
  var preset = typeof SECRET_UPLOAD_KEY !== 'undefined' ? SECRET_UPLOAD_KEY : '';
  if (preset) p.setProperty('UPLOAD_KEY', preset);
  else if (!p.getProperty('UPLOAD_KEY')) p.setProperty('UPLOAD_KEY', Utilities.getUuid().replace(/-/g, '').slice(0, 16));
  if (!p.getProperty('RETENTION_DAYS')) p.setProperty('RETENTION_DAYS', '7');
  if (!p.getProperty('BRAND')) p.setProperty('BRAND', 'ELS');
  ScriptApp.getProjectTriggers().forEach(function (tr) {
    if (tr.getHandlerFunction() === 'cleanupOld') ScriptApp.deleteTrigger(tr);
  });
  ScriptApp.newTrigger('cleanupOld').timeBased().everyDays(1).atHour(2).create();
  console.log('Folder  : ' + folder_().getUrl());
  console.log('UPLOAD_KEY (isi di Pengaturan kiosk): ' + p.getProperty('UPLOAD_KEY'));
}
