/* Ketajaman hasil ekspor (dipakai aplikasi & halaman download d.html — tanpa ketergantungan lain).
 * - fit(img, w, h): ubah ukuran bertahap (maks. 2× per langkah) + unsharp mask pada kecerahan
 *   → foto yang diperbesar dari webcam tidak terlihat "pecah"/lembek, foto yang diperkecil tetap renyah.
 * - sharpen(canvas, amount, radius, threshold): unsharp mask luma (tanpa pinggiran warna).
 * - story(img): versi 9:16 1080×1920 untuk Story WA/IG — WA tidak perlu mengecilkan/memotong lagi. */
(function () {
  var PB = window.PB = window.PB || {};
  function cv(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

  /* blur luma satu kanal: kernel binomial [1,2,1] (r=1) atau [1,4,6,4,1] (r=2), terpisah H lalu V */
  function blurY(Y, w, h, r) {
    var T = new Uint8ClampedArray(Y.length), B = new Uint8ClampedArray(Y.length), x, y, i, row;
    for (y = 0; y < h; y++) {
      row = y * w;
      for (x = 0; x < w; x++) {
        i = row + x;
        var l1 = x > 0 ? Y[i - 1] : Y[i], r1 = x < w - 1 ? Y[i + 1] : Y[i];
        if (r < 2) T[i] = (l1 + 2 * Y[i] + r1 + 2) >> 2;
        else { var l2 = x > 1 ? Y[i - 2] : l1, r2 = x < w - 2 ? Y[i + 2] : r1; T[i] = (l2 + 4 * l1 + 6 * Y[i] + 4 * r1 + r2 + 8) >> 4; }
      }
    }
    for (y = 0; y < h; y++) {
      row = y * w;
      var up1 = y > 0 ? -w : 0, dn1 = y < h - 1 ? w : 0, up2 = y > 1 ? -2 * w : up1, dn2 = y < h - 2 ? 2 * w : dn1;
      for (x = 0; x < w; x++) {
        i = row + x;
        if (r < 2) B[i] = (T[i + up1] + 2 * T[i] + T[i + dn1] + 2) >> 2;
        else B[i] = (T[i + up2] + 4 * T[i + up1] + 6 * T[i] + 4 * T[i + dn1] + T[i + dn2] + 8) >> 4;
      }
    }
    return B;
  }

  function sharpen(c, amount, radius, thr) {
    if (!amount) return c;
    var w = c.width, h = c.height, x = c.getContext('2d', { willReadFrequently: true });
    var id = x.getImageData(0, 0, w, h), d = id.data, n = w * h, Y = new Uint8ClampedArray(n), i, j;
    for (i = 0, j = 0; i < n; i++, j += 4) Y[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
    var B = blurY(Y, w, h, radius || 1), t = thr || 0, t2 = t * 2;
    for (i = 0, j = 0; i < n; i++, j += 4) {
      var e = Y[i] - B[i], ae = e < 0 ? -e : e;
      if (ae <= t) continue;
      if (ae < t2) e = e * (ae - t) / t; // ambang lembut: bintik/noise kecil tidak ikut diperkuat
      var dv = e * amount;
      d[j] += dv; d[j + 1] += dv; d[j + 2] += dv; // Uint8ClampedArray membatasi 0..255
    }
    x.putImageData(id, 0, 0);
    return c;
  }

  /* ubah ukuran bertahap berkualitas tinggi */
  function resize(img, w, h) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    var cur = img, cw = img.width, ch = img.height;
    // perkecil > 2×: turunkan setengah demi setengah (hindari aliasing/gerigi)
    while (cw / 2 > w * 1.02 && ch / 2 > h * 1.02) {
      cw = Math.round(cw / 2); ch = Math.round(ch / 2);
      var s = cv(cw, ch), sx = s.getContext('2d'); sx.imageSmoothingEnabled = true; sx.imageSmoothingQuality = 'high'; sx.drawImage(cur, 0, 0, cw, ch); cur = s;
    }
    // perbesar > 2×: naikkan bertahap (lebih halus dari satu lompatan bilinear)
    while (w > cw * 2.05 && h > ch * 2.05) {
      cw = cw * 2; ch = ch * 2;
      var u = cv(cw, ch), ux = u.getContext('2d'); ux.imageSmoothingEnabled = true; ux.imageSmoothingQuality = 'high'; ux.drawImage(cur, 0, 0, cw, ch); cur = u;
    }
    var o = cv(w, h), ox = o.getContext('2d'); ox.imageSmoothingEnabled = true; ox.imageSmoothingQuality = 'high'; ox.drawImage(cur, 0, 0, w, h);
    return o;
  }

  /* ukuran baru + penajaman sesuai besarnya perbesaran */
  function fit(img, w, h, opt) {
    opt = opt || {};
    var f = w / img.width, o = resize(img, w, h);
    var amt = opt.amount != null ? opt.amount : f > 1.08 ? Math.min(1.1, .45 + (f - 1) * .55) : f < .92 ? .35 : .25;
    var rad = f > 1.6 ? 2 : 1, thr = f > 1.08 ? 3 : 2;
    try { sharpen(o, amt, rad, thr); } catch (e) { /* kanvas terlalu besar → pakai tanpa penajaman */ }
    return o;
  }

  /* Versi Story 9:16 (1080×1920): foto utuh di tengah, sisi kosong diisi versi buram dari foto itu sendiri */
  function story(img, opt) {
    opt = opt || {};
    var W = 1080, H = 1920, c = cv(W, H), x = c.getContext('2d'), iw = img.width, ih = img.height;
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    if (Math.abs(iw / ih - W / H) < .02) return fit(img, W, H); // sudah 9:16 → cukup ukuran pas & tajam
    // latar: sampul diperkecil kuat lalu diperbesar = buram lembut (jalan juga di Safari tanpa ctx.filter)
    var k = Math.max(W / iw, H / ih), sw = W / k, sh = H / k, t = cv(54, 96);
    t.getContext('2d').drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, 54, 96);
    var t2 = cv(216, 384), t2x = t2.getContext('2d'); t2x.imageSmoothingQuality = 'high'; t2x.drawImage(t, 0, 0, 216, 384);
    x.drawImage(t2, 0, 0, W, H);
    x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(0, 0, W, H);
    // foto: muat penuh dengan sedikit margin
    var m = opt.margin != null ? opt.margin : 40, fk = Math.min((W - m * 2) / iw, (H - m * 2 - 120) / ih);
    var fw = Math.round(iw * fk), fh = Math.round(ih * fk), fx = Math.round((W - fw) / 2), fy = Math.round((H - fh) / 2);
    var ph = fit(img, fw, fh);
    x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 40; x.shadowOffsetY = 12; x.fillStyle = '#000'; x.fillRect(fx, fy, fw, fh); x.restore();
    x.drawImage(ph, fx, fy);
    if (opt.tag) {
      x.font = '700 34px Poppins, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = 'rgba(255,255,255,.92)'; x.fillText(opt.tag, W / 2, Math.min(H - 60, fy + fh + (H - fy - fh) / 2));
    }
    return c;
  }

  PB.enhance = { sharpen: sharpen, resize: resize, fit: fit, story: story };
})();
