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

/* ---------- Upload dari kiosk ---------- */
function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var key = props_().getProperty('UPLOAD_KEY');
    var trusted = !!key && body.key === key; // kiosk dengan kunci: tanpa batas

    if (body.action === 'ping') return json_({ ok: true, trusted: trusted, folder: folder_().getName(), retentionDays: retentionDays_() });
    if (body.action !== 'upload') return json_({ ok: false, error: 'Aksi tidak dikenal' });
    // Tanpa kunci tetap boleh, tapi dibatasi per jam agar tidak disalahgunakan
    if (!trusted && !rateOk_()) return json_({ ok: false, error: 'Terlalu banyak foto dalam 1 jam. Coba lagi sebentar lagi.' });

    var b64 = String(body.image || '').replace(/^data:image\/[a-z]+;base64,/i, '');
    if (!b64) return json_({ ok: false, error: 'Gambar kosong' });
    if (b64.length > MAX_BASE64) return json_({ ok: false, error: 'Gambar terlalu besar' });

    var bytes = Utilities.base64Decode(b64);
    // Pastikan benar-benar JPEG (FF D8) atau PNG (89 50)
    var b0 = (bytes[0] + 256) % 256, b1 = (bytes[1] + 256) % 256;
    var isJpg = b0 === 0xFF && b1 === 0xD8, isPng = b0 === 0x89 && b1 === 0x50;
    if (!isJpg && !isPng) return json_({ ok: false, error: 'Format gambar tidak didukung' });

    var tz = Session.getScriptTimeZone() || 'Asia/Jakarta';
    var name = 'ELS-' + Utilities.formatDate(new Date(), tz, 'yyyyMMdd-HHmmss') + '-' +
      Math.random().toString(36).slice(2, 7) + (isJpg ? '.jpg' : '.png');
    var file = folder_().createFile(Utilities.newBlob(bytes, isJpg ? 'image/jpeg' : 'image/png', name));
    var videoId = saveVideo_(body.video, name);
    file.setDescription(JSON.stringify({ layout: body.layout || '', theme: body.theme || '', video: videoId }));

    return json_({ ok: true, id: file.getId(), name: name, video: !!videoId, retentionDays: retentionDays_() });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

/* Video boomerang (opsional): MP4 atau WebM, disimpan di folder yang sama */
function saveVideo_(dataUrl, photoName) {
  if (!dataUrl) return '';
  var str = String(dataUrl), m = str.match(/^data:video\/(mp4|webm)[^,]*;base64,/i);
  if (!m) return '';
  var b64 = str.slice(str.indexOf(',') + 1);
  if (!b64 || b64.length > MAX_VIDEO_BASE64) return '';
  var bytes = Utilities.base64Decode(b64), ext = m[1].toLowerCase();
  var b = function (i) { return (bytes[i] + 256) % 256; };
  var ok = ext === 'mp4' ? (b(4) === 0x66 && b(5) === 0x74 && b(6) === 0x79 && b(7) === 0x70) // 'ftyp'
    : (b(0) === 0x1A && b(1) === 0x45 && b(2) === 0xDF && b(3) === 0xA3); // EBML
  if (!ok) return '';
  var f = folder_().createFile(Utilities.newBlob(bytes, 'video/' + ext, photoName.replace(/\.(jpg|png)$/i, '') + '-boomerang.' + ext));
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
      var b = f.getBlob(), video = '';
      try { video = JSON.parse(f.getDescription() || '{}').video || ''; } catch (x) { video = ''; }
      return json_({ ok: true, name: f.getName(), mime: b.getContentType(), data: Utilities.base64Encode(b.getBytes()),
        video: video, retentionDays: retentionDays_(), created: f.getDateCreated().getTime() });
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
