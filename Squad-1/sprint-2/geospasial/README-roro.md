# Sprint 2 — Bagian Roro: Skenario 2, Ekstraksi Geotag EXIF Foto

**Issue #6** · Squad 1 · Penulis: Raden Roro Anindya Anggitoputri

## Yang diminta Issue

> **Given** foto diunggah pengguna
> **When** foto diproses
> **Then** metadata GPS diekstrak otomatis ke koordinat peta.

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

## Berkas yang kamu kerjakan

| Berkas | Fungsi |
|---|---|
| `src/exif/parse-gps.js` | Pembaca EXIF JPEG tanpa library tambahan (little-endian dan big-endian) |
| `src/exif/geo-check.js` | Validasi WGS84, Null Island (0,0), kotak Indonesia |
| `src/exif/upload-handler.js` | Endpoint unggah: baca multipart, batas ukuran, kode error |
| `tools/make_fixtures.py` | Membuat foto uji dengan Pillow |
| `test/fixtures/` | `prambanan_gps.jpg`, `tokyo_gps.jpg`, `null_island.jpg`, `no_gps.jpg`, `bukan_jpeg.png` |
| `test/exif.test.js` | 17 tes otomatis |
| `docs/komentar_issue_6.md` | Ringkasan untuk komentar di Issue #6 |

## Cara memeriksa pekerjaanmu

```bash
npm test                                  # 17 tes EXIF harus hijau
npm start                                 # butuh DATABASE_URL walau endpoint ini tidak memakai DB
curl -F "photo=@test/fixtures/prambanan_gps.jpg" http://localhost:3000/api/v1/destinations/geotag
curl -F "photo=@test/fixtures/no_gps.jpg"        http://localhost:3000/api/v1/destinations/geotag
```

Coba juga foto asli dari ponselmu (JPEG, lokasi kamera aktif). Banyak aplikasi chat menghapus EXIF saat foto dikirim, jadi ambil langsung dari galeri/kabel.

## Bahan menjelaskan saat ditanya dosen/Oda

- Kenapa parser ditulis sendiri? → hanya perlu satu hal (GPS) dari satu format (JPEG), tanpa dependensi baru di server, dan bisa dites penuh. Alternatif yang matang: library `exifr` bila nanti perlu HEIC.
- Kenapa 0,0 ditolak? → banyak kamera menulis 0,0 ketika GPS belum mengunci.
- Kenapa `within_indonesia` hanya penanda, bukan penolakan? → keputusan menolak adalah urusan kurator/aturan bisnis (lihat R13 di `../dss/`), endpoint ini hanya melaporkan fakta.
- Keamanan: batas 10 MB, hanya JPEG dibaca, semua offset diperiksa batasnya sehingga foto rusak/jahat menghasilkan error 415 dan tidak membuat server crash (ada tes untuk foto terpotong).
- Keterbatasan: HEIC/PNG tanpa EXIF tidak didukung; waktu foto (`taken_at`) adalah waktu lokal kamera tanpa zona waktu.
