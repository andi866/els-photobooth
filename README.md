# ELS Photobooth

Aplikasi photobooth untuk pelanggan ELS: sambil belanja atau menunggu unit diaktivasi/dicek, pelanggan bisa berfoto
dengan template modern dan latar virtual, lalu **scan QR code** untuk mengunduh fotonya di HP.

## Login & akun cabang

Aplikasi hanya bisa dipakai setelah **login**. Sesi tersimpan 30 hari di perangkat (tidak perlu login tiap hari).

1. **Pertama kali (Super Admin):** buka aplikasi → layar login otomatis menampilkan *Buat Super Admin pertama*.
   Isi **Kunci setup** (= kunci upload di `KIOSK-SETUP.txt`; tidak diminta bila perangkat sudah dipasang lewat link setup),
   nama, username, dan kata sandi pilihan Anda sendiri. Langkah ini hanya bisa dilakukan sekali.
2. **Buat akun tiap cabang:** tombol **📍 Super Admin** (kanan atas) → **👥 Kelola Akun Cabang** → isi username, nama,
   cabang, kata sandi → *Simpan Akun*. Bisa juga ubah, reset kata sandi, nonaktifkan, atau hapus akun.
   Akun yang dinonaktifkan / diganti kata sandinya langsung keluar dari semua perangkat.
3. Cabang bawaan: Purwokerto, Yogya, Solo, Semarang, Tegal, Babarsari, Madiun, Gejayan, Pekalongan — bisa diubah di
   *🏬 Daftar cabang* (dalam Kelola Akun). Ringkasan jumlah foto per cabang tampil di atas daftar akun.
4. Setiap foto di Drive dicatat cabang & akun pembuatnya. Halaman download pelanggan (scan QR) tetap tanpa login.
5. Salah kata sandi 6× → akun dikunci 15 menit. Kata sandi disimpan sebagai hash + salt (tidak bisa dibaca siapa pun).

## Pasang sebagai aplikasi (tanpa browser)

Buka **https://andi866.github.io/els-photobooth/** lalu:
- **Android / Chrome / Edge (PC)**: tombol **📲 Pasang Aplikasi** di layar awal (atau menu ⋮ → *Instal aplikasi*). Ikon **ELS Booth** muncul di layar utama / desktop dan terbuka layar penuh tanpa bilah browser.
- **iPhone / iPad (Safari)**: Bagikan ⬆︎ → *Tambahkan ke Layar Utama*.
- Aplikasi memperbarui diri otomatis saat versi baru dirilis; font, pustaka & model AI disimpan di perangkat (lebih cepat & hemat kuota).

## Fitur

- **Filter wajah live ala TikTok (v9)** — tombol **😎 Wajah** di layar kamera. Wajah dilacak di browser (MediaPipe Face Landmarker,
  hingga 4 wajah sekaligus), aksesori ikut bergerak, miring & berskala sesuai wajah: 👑 Kepala (Love Melayang, Bintang Pusing, Mahkota,
  Halo Malaikat, Mahkota Bunga, Topi Santa), 😎 Wajah (Kacamata Hitam / Love / Bulat, Kumis, Pipi Merona), 🐱 Hewan (Kucing, Kelinci,
  Anjing — lidah/gigi keluar saat mulut dibuka), 💇 Rambut (Wig Poni Bob, Wig Pink, Wig Pirang, Wig Pelangi). Item di slot yang sama
  saling menggantikan (mis. kacamata + mahkota bisa digabung). **💄 Cantik**: Cerah, Halus, Tirus, Mata besar (0–100) + preset
  Asli/Natural/Glowing/Maksimal, diproses WebGL (jalan di iPhone, tanpa `ctx.filter`); pengaturan kecantikan tersimpan di perangkat,
  aksesori direset tiap kembali ke layar awal. Efek ikut ke foto, Boomerang, cetak & QR; aksesori ditempel di atas latar virtual.
  Semua gambar aksesori digambar sendiri di kode (`js/face-items.js`).
- **💋 Makeup virtual profesional (v10)** — kategori *Makeup* di panel Wajah: 7 look siap pakai (Natural, Soft Glam, Korean Look,
  Pink Doll, Party Bold, Sunset ELS) atau atur sendiri per bagian dengan slider kekuatan: **Lipstik** 11 warna (termasuk Ombre
  Korea & gloss), **Eyeliner** 7 gaya (Natural, Winged, Cat Eye, Puppy, Bulu Lentik, Bold, Coklat), **Eyeshadow** 8 warna
  (shimmer/smoky), **Blush On** 6 warna (termasuk bronzer), **Alis** 4 warna, **Softlens** 6 warna. Makeup mengikuti efek
  Tirus/Mata besar, menyatu di foto & Boomerang, dan direset untuk pelanggan berikutnya (`js/makeup.js`).
  Tirus maksimal dibuat lebih halus agar tetap natural.
- **Ekspor ala CapCut (v10)** — tombol *Selesai* membuka pilihan kualitas: **HD** 720 px, **Full HD** 1080 px, **2K** 1440 px
  (disarankan untuk cetak 4R), **4K** 2160 px, lengkap dengan ukuran piksel & perkiraan besar file. Pilihan terakhir diingat;
  admin bisa mematikan pertanyaan ini dan menentukan kualitas bawaan di ⚙ Pengaturan. Frame, teks & stiker digambar ulang tajam di
  resolusi yang dipilih (tidak pecah saat dicetak).
- **Tampilan v6 gelap modern**: layar awal dengan pita frame berjalan (loop), tombol MULAI bulat, menu di bawah (bottom bar & tab bar ala aplikasi kamera)
- **Mode Foto & Boomerang**: Boomerang merekam ±1 detik gerakan per foto lalu jadi **video loop maju-mundur (MP4/WebM)** lengkap dengan frame, latar, efek & stiker; video ikut tersimpan di QR
- **Live Foto, GIF & foto satuan (v12)**: setiap sesi otomatis merekam *Live Foto* selama hitung mundur 3-2-1 (2 detik terakhir, berakhir di foto saat jepret — seperti Live Photo iPhone; badge LIVE kuning, bisa dimatikan admin). Setelah Selesai, QR langsung tampil; Live Foto, **GIF gabungan semua jepretan** (min. 2 foto, `js/gif.js`) dan Boomerang dibuat lalu dikirim menyusul (aksi server `attach`). Halaman download (`d.html`) punya pilihan 🖼 Foto · ✨ Live · 🎞️ GIF · 🔁 Boomerang · 📷 Satuan + **Download Semua**; item yang belum siap ditandai dan muncul otomatis.
- **Kamera mulus (v11)**: deteksi wajah berjalan di Web Worker (`js/face-worker.js`) sehingga pratinjau kamera tidak tersendat; model wajah dimuat saat layar pilih frame, dan kecantikan WebGL hanya digambar ulang saat ada bingkai video baru. Cadangan otomatis ke thread utama bila worker tidak didukung.
- **Stiker** (lucu, teks kekinian, gaya, gadget, spesial) — geser, cubit 2 jari / tarik ⤢ untuk ukuran & putar, ✕ hapus
- **Efek foto** (glow, film grain, light leak, glitter, VHS, dll.)
- **Frame berjudul kekinian** (kategori ✍️ Judul Kekinian)
- **Frame 🧡 ELS.ID**: *ELS.ID Oranye* (gaya poster oranye ELS.ID dengan bingkai ala postingan Instagram & laptop) dan
  *Promo ELS.ID* (gaya poster promo biru, bisa dipakai harian). Teks promo diatur di ⚙ Pengaturan → *Judul promo* & *Keterangan promo*
  (mis. "YEAR END SALE 2026" / "Diskon hingga Rp1 Juta"); kosongkan untuk teks umum
- **29 filter ala TikTok** (Potret · Vibes · Retro · Mono, mis. Glowing, Seoul Soft, Golden Hour, Teal & Oranye, Film 90an)
  dengan **pengatur kekuatan** 0–100%; diproses per piksel sehingga hasilnya sama di iPhone, Android & PC
- **27 efek** (Glow · Retro · Seru · Unik), mis. Bintang Kilau, Aura, Kamera Digital, Camcorder, Konfeti, Salju, Cermin, Piksel 8-bit
- **Ringan di iPhone/Android/PC**: pratinjau kamera langsung (tanpa gambar ulang tiap frame), AI latar dimuat saat dibutuhkan,
  thumbnail digambar hanya saat terlihat, tanpa efek blur berat, file aplikasi tersimpan di perangkat (buka instan)
- **Hasil setajam kamera**: kamera dibuka di resolusi maksimal yang didukung; hasil disusun hingga 2× (2400×3600 px) mengikuti resolusi foto asli (bisa diubah ke Standar di ⚙)
- **Ganti latar lebih halus**: 2 model AI digabung (multiclass + selfie) agar tangan, jari, rambut tidak terpotong; pulih otomatis bila AI macet

- **8 tata letak** — cetak 4R 1200×1800 px (4×6 inci @300 dpi): Single, 4-Cut Strip (ala Korea), Photo Strip, Grid 2×2, Love (foto bentuk hati), Polaroid; **Story IG 1080×1920 (9:16)**: Story 1 foto, Story 4 foto
- **46 template** dalam 5 kategori: 🎉 **Hari Spesial** (Hari Ibu · Bunga & Elegan, Ulang Tahun, Valentine, Ramadan, Idul Fitri, HUT RI, Wisuda, Imlek, Natal, 4 tema Tahun Baru — tema musiman otomatis tampil paling depan & terpilih, mis. Hari Ibu 10–24 Des), Tren & Lucu (Seoul 4-Cut, Doodle, Pita Pink, Y2K, Scrapbook, Love Story, Awan Pastel, Cover Majalah, Tiket Perjalanan, Struk Belanja, Kaca Estetik), Teknologi / IT (Kode Terminal, Sirkuit Emas, Gamer RGB, Pixel 8-Bit, Cyber Hologram, Komputer Retro, Tech Futuristik, Blueprint, Keyboard Keycap), Elegan & Minimal (Oranye Elegan, Aesthetic Hitam, Minimal Putih, Gold Luxe, Retro Film, Bunga Estetik, Marmer Emas, Earth Tone), Seru & Warna (Neon, Pastel, Confetti Party, Pop Art Komik). Semua digambar di kode, tanpa aset berhak cipta
- **Latar virtual dengan AI** (MediaPipe Selfie Multiclass, di browser; tepi disempurnakan guided filter + light wrap + bayangan lembut) — **46 latar**: Studio, Estetik (kafe, perpustakaan, galaksi, marmer, holografik, sakura, dll.), Teknologi (toko gadget, ruang server, matrix, dll.), Hari Spesial (Hari Ibu, Lentera Ramadan, Merah Putih, Kembang Api, dll.), Kota & Alam (pantai, gunung, taman bunga, kota malam) — plus **latar kustom** dari admin
- **8 filter**: Normal, Cerah, Hitam Putih, Hangat, Sejuk, Vintage, Dramatis, Lembut
- Kamera menampilkan gambar asli yang tajam; **latar, frame & filter dipilih SETELAH foto** di layar editor (tab Latar / Frame / Filter) tanpa foto ulang
- **Kamera depan/belakang**: tombol ganti kamera di layar foto; di HP otomatis kamera belakang (cermin hanya untuk kamera depan); di PC dengan >1 kamera tombol berganti ke kamera berikutnya
- **Tampilan HP & desktop**: tata letak responsif; di HP layar hasil menampilkan tombol **Simpan ke HP** (menu bagikan) di atas QR
- **Logo resmi ELS.ID** dipakai bawaan di semua template (warna otomatis: oranye asli / putih / emas sesuai tema); bisa diganti di ⚙
- **QR download**: foto diunggah ke Google Drive lewat Apps Script; QR membuka halaman download yang ramah HP
- Cetak (ukuran 4×6 inci), unduh langsung di perangkat kiosk
- Reset otomatis ke layar awal, layar tetap menyala (Wake Lock), tombol layar penuh
- Panel **Admin** (⚙ di pojok kanan atas layar awal, PIN bawaan `1234`): URL server, teks & logo template, kamera, resolusi, hitung mundur, cermin, suara, latar kustom, PIN
- Tanpa kamera → otomatis **mode demo** (untuk uji coba)

## Struktur

```
index.html            halaman kiosk
css/style.css         tampilan
d.html                halaman download yang dibuka dari QR (GitHub Pages)
assets/               logo ELS.ID (sumber: els.id)
js/config.js          pengaturan (localStorage) + penyimpanan latar kustom (IndexedDB)
js/logo-data.js       logo ELS.ID bawaan (data URL, aman untuk kanvas)
js/backgrounds.js     latar virtual + filter
js/backgrounds-extra.js  latar tambahan: studio, estetik, teknologi, tahun baru, kota
js/themes-extra.js    template tambahan: IT/teknologi, tahun baru, imlek, dll.
js/themes-more.js     template: hari spesial (ultah, valentine, ramadan, lebaran, HUT RI, wisuda), majalah, tiket, struk, dll.
js/themes-special.js  template Hari Ibu + jadwal musim tema spesial
js/backgrounds-more.js  latar: kafe, perpustakaan, pantai, gunung, toko gadget, Hari Ibu, Ramadan, dll.
js/themes.js          tata letak + template + penyusun foto akhir
js/themes-titles.js   frame berjudul kekinian
js/filters.js         filter warna (piksel) + blur yang jalan di Safari
js/effects-more.js    efek tambahan (kilau, aura, camcorder, konfeti, dll.)
js/themes-els.js      frame brand ELS.ID (ELS.ID Oranye, Promo ELS.ID)
js/stickers.js        stiker (digambar di kode)
js/effects.js         efek foto
js/camera.js          kamera + segmentasi orang/latar
js/makeup.js          makeup virtual (lipstik, eyeliner, eyeshadow, blush, alis, softlens) + look siap pakai
js/facefx.js          filter wajah live: pelacakan wajah, kecantikan WebGL, jepret dengan efek
js/face-worker.js     deteksi wajah MediaPipe di thread terpisah (kamera tetap mulus)
js/gif.js             pembuat GIF animasi (median cut + LZW) untuk mode GIF
js/face-items.js      aksesori wajah (digambar di kode) + thumbnail
manifest.webmanifest, sw.js  aplikasi terpasang (PWA) + cache offline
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
4. Di kiosk: URL server sudah bawaan, QR langsung aktif di perangkat mana pun. **Kunci upload opsional**: pasang lewat **link setup** di `KIOSK-SETUP.txt` (file lokal, tidak masuk git) atau ⚙ → *Kunci upload* agar kiosk bebas batas upload.

Alur QR: kiosk upload → QR berisi `https://andi866.github.io/els-photobooth/d.html?id=…` → halaman `d.html` (GitHub Pages) mengambil foto dari server (`?format=json`) → tombol **Simpan ke Galeri** / **Bagikan ke Story** (share sheet HP). Link lama `…/exec?id=…` tetap berfungsi.

Keamanan & privasi:
- Upload wajib login akun (atau kunci upload lama). Hanya file JPEG/PNG ≤ ±11 MB yang diterima.
- Halaman download hanya membuka file di folder photobooth dan yang belum kedaluwarsa (bukan file Drive lain).
- Foto otomatis dipindah ke sampah setelah `RETENTION_DAYS` (bawaan 7 hari) oleh trigger harian `cleanupOld`.
- File tidak dibagikan publik di Drive; foto ditampilkan lewat halaman Apps Script.

Script Properties yang bisa diubah: `UPLOAD_KEY`, `RETENTION_DAYS`, `BRAND`, `FOLDER_ID`.
Dikelola otomatis oleh aplikasi (jangan diubah manual): `USERS`, `BRANCHES`, `AUTH_SECRET`.
