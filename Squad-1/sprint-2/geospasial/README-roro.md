## Penjelasan sederhana

Saat kamera ponsel memotret dengan lokasi aktif, ia menyelipkan "catatan" di dalam berkas JPEG: kapan foto diambil dan di mana (lintang, bujur, ketinggian). Catatan ini disebut **EXIF**. Pengguna yang mengunggah destinasi baru tidak perlu mengetik koordinat; server membaca catatan itu dan mengisi pin di peta.

Alur kerja kode:

1. Pengguna mengirim foto ke `POST /api/v1/destinations/geotag` (multipart, field `photo`).
2. `upload-handler.js` membaca isi foto (maksimal 10 MB) dan memastikan field `photo` ada.
3. `parse-gps.js` membuka berkas JPEG: mencari segmen EXIF, membaca daftar tag, lalu mengambil tag GPS.
4. GPS di EXIF ditulis dalam **derajat, menit, detik** ditambah huruf arah (N/S/E/W). Contoh Prambanan: `7° 45' 7,2" S`, `110° 29' 29,4" E`. Diubah menjadi desimal: `derajat + menit/60 + detik/3600`, dan **S/W menjadi negatif** → `-7,752` dan `110,4915`.
5. `geo-check.js` memeriksa hasilnya: apakah koordinat valid, apakah `0,0` (tanda GPS belum terkunci, dianggap tidak valid), dan apakah berada di Indonesia (kotak kasar).
6. Respons berisi koordinat plus `geometry` berformat GeoJSON `[lng, lat]` yang siap dipakai peta.

Kalau foto tidak punya GPS, API **tidak error keras**: ia membalas 422 dengan pesan agar pengguna menandai lokasi manual di peta.

## Berkas yang dikerjakan

| Berkas | Fungsi |
|---|---|
| `src/exif/parse-gps.js` | Pembaca EXIF JPEG tanpa library tambahan (little-endian dan big-endian) |
| `src/exif/geo-check.js` | Validasi WGS84, Null Island (0,0), kotak Indonesia |
| `src/exif/upload-handler.js` | Endpoint unggah: baca multipart, batas ukuran, kode error |
| `tools/make_fixtures.py` | Membuat foto uji dengan Pillow |
| `test/fixtures/` | `prambanan_gps.jpg`, `tokyo_gps.jpg`, `null_island.jpg`, `no_gps.jpg`, `bukan_jpeg.png` |
| `test/exif.test.js` | 17 tes otomatis |
| `docs/komentar_issue_6.md` | Ringkasan untuk komentar di Issue #6 |
