# ELS Photobooth

Aplikasi photobooth untuk pelanggan ELS: sambil belanja atau menunggu unit diaktivasi/dicek, pelanggan bisa berfoto
dengan template modern dan latar virtual, lalu **scan QR code** untuk mengunduh fotonya di HP.

## Fitur

- **8 tata letak** — cetak 4R 1200×1800 px (4×6 inci @300 dpi): Single, 4-Cut Strip (ala Korea), Photo Strip, Grid 2×2, Love (foto bentuk hati), Polaroid; **Story IG 1080×1920 (9:16)**: Story 1 foto, Story 4 foto
- **16 template**: tren/cute — Seoul 4-Cut, Doodle Lucu, Pita Pink (coquette), Y2K Chrome, Scrapbook, Aesthetic Hitam, Love Story; modern — Oranye Elegan, Neon Night, Minimal Putih, Pastel Dream, Retro Film, Tech Futuristik, Gold Luxe, Confetti Party, Natal & Tahun Baru. Stiker doodle (hati, kilau, mahkota, pita, selotip washi) digambar sendiri di kode, tanpa aset berhak cipta
- **Latar virtual dengan AI** (MediaPipe Selfie Segmenter, berjalan di browser): Studio Oranye/Putih/Gelap, Bokeh, Neon Retro, Langit Senja, Pastel, Aurora, Tech Lab, Malam Natal, Blur — plus **latar kustom** yang bisa diunggah admin (mis. foto interior toko / banner promo)
- **8 filter**: Normal, Cerah, Hitam Putih, Hangat, Sejuk, Vintage, Dramatis, Lembut
- Hitung mundur + suara + kilat, ganti template **tanpa foto ulang** di layar review
- **QR download**: foto diunggah ke Google Drive lewat Apps Script; QR membuka halaman download yang ramah HP
- Cetak (ukuran 4×6 inci), unduh langsung di perangkat kiosk
- Reset otomatis ke layar awal, layar tetap menyala (Wake Lock), tombol layar penuh
- Panel **Admin** (⚙ di pojok kanan atas layar awal, PIN bawaan `1234`): URL server, teks & logo template, kamera, resolusi, hitung mundur, cermin, suara, latar kustom, PIN
- Tanpa kamera → otomatis **mode demo** (untuk uji coba)

## Struktur

```
index.html            halaman kiosk
css/style.css         tampilan
js/config.js          pengaturan (localStorage) + penyimpanan latar kustom (IndexedDB)
js/backgrounds.js     latar virtual + filter
js/themes.js          tata letak + template + penyusun foto akhir
js/camera.js          kamera + segmentasi orang/latar
js/app.js             alur layar, QR, upload, cetak, admin
apps-script/          server Google Apps Script (upload ke Drive + halaman download)
```

## Menjalankan kiosk

**Alamat online (GitHub Pages):** https://andi866.github.io/els-photobooth/ — update otomatis setiap `git push` ke `main`.

Kamera butuh *secure context*: buka lewat `https://…` atau `http://localhost`.

- **Uji lokal:** `python -m http.server 8020 --bind 127.0.0.1` di folder ini, lalu buka `http://localhost:8020`
- **Produksi:** host statis HTTPS (mis. GitHub Pages) lalu buka di Chrome laptop/tablet kiosk, tekan ⛶ untuk layar penuh.
  Untuk kiosk penuh di Windows: `chrome --kiosk --app=https://alamat-photobooth`

Butuh internet untuk: font, pustaka QR, model AI latar virtual (dimuat dari CDN), dan upload foto.

## Server QR yang sudah aktif

- Proyek Apps Script **ELS Photobooth** (akun kantor): https://script.google.com/u/0/home/projects/1bEb9x7eCqSIz7NbMCipRf3YlA8yb3JsWKFMrPis5tFJT6yGQmOvxsxkp/edit
- **URL Web App** (isi di ⚙ Pengaturan kiosk):
  `https://script.google.com/macros/s/AKfycbwbgbBFwdQ31LdVahkoiEusdzzKhQQTJVc5Rtv03khJabP7EbyemoeYBSK5sGAEQO5yIg/exec`
- **Kunci upload**: ada di `apps-script/Secret.gs` (tidak masuk git; juga tersimpan di Script Properties `UPLOAD_KEY`).
- Update server setelah mengubah kode di `apps-script/`: `npm run deploy:gas` (URL tetap sama).

## Mengaktifkan QR download (Google Apps Script)


1. Buat proyek Apps Script baru, salin isi `apps-script/` (`Code.gs`, `Download.html`, `appsscript.json`) — atau pakai `clasp push`.
2. Di editor, jalankan fungsi **`setup`** sekali dan izinkan akses Drive. Log menampilkan **UPLOAD_KEY** dan link folder Drive *ELS Photobooth*.
3. **Deploy → New deployment → Web app**: *Execute as* **Me**, *Who has access* **Anyone**.
4. Di kiosk: URL server sudah bawaan. Pasang kunci sekali per perangkat dengan membuka **link setup** di `KIOSK-SETUP.txt` (file lokal, tidak masuk git) — atau ⚙ → PIN → isi **Kunci upload** → *Tes koneksi* → *Simpan*.

Keamanan & privasi:
- Upload ditolak tanpa kunci yang benar.
- Halaman download hanya membuka file di folder photobooth dan yang belum kedaluwarsa (bukan file Drive lain).
- Foto otomatis dipindah ke sampah setelah `RETENTION_DAYS` (bawaan 7 hari) oleh trigger harian `cleanupOld`.
- File tidak dibagikan publik di Drive; foto ditampilkan lewat halaman Apps Script.

Script Properties yang bisa diubah: `UPLOAD_KEY`, `RETENTION_DAYS`, `BRAND`, `FOLDER_ID`.
