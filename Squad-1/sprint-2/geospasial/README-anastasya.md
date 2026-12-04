# Sprint 2 — Bagian Anastasya: Skenario 1, API Pencarian Radius (ST_DWithin)

**Issue #6** · Squad 1 · Penulis: Anastasya Geovani Manurung

## Yang diminta Issue

> **Given** koordinat pengguna dan parameter radius
> **When** endpoint `/api/v1/destinations/nearby` dipanggil
> **Then** daftar destinasi dikembalikan urut jarak terdekat.

## Penjelasan sederhana

Bayangkan peta dengan titik-titik destinasi. Pengguna berdiri di satu titik dan bertanya, "Apa yang ada dalam 5 km dari sini?" Database harus menjawab dengan cepat dan mengurutkan dari yang paling dekat.

1. **`ST_DWithin`** = pertanyaan ya/tidak: "apakah titik ini berada dalam jarak X dari titik itu?" Dipakai di `WHERE`.
2. **`ST_Distance`** = berapa jaraknya. Dipakai di `ORDER BY` supaya hasil urut dari terdekat.
3. **`::geography`** = membuat PostGIS menghitung dalam **meter** di permukaan bumi. Tanpa ini, kolom `geometry(Point, 4326)` menghitung dalam derajat, sehingga "radius 5000" menjadi 5000 derajat (salah besar).
4. **Indeks GIST** dari Sprint 1 (`idx_destinations_geography_gist`) sudah ada untuk ekspresi `coordinates::geography`. Karena query memakai ekspresi yang sama persis, PostgreSQL bisa memakai indeks itu dan tidak perlu memeriksa semua baris.
5. **Urutan `ST_MakePoint(lng, lat)`**: bujur dulu, baru lintang. Ini kesalahan yang paling sering terjadi, jadi ada tes yang menjaganya.
6. Hanya destinasi `approved` yang ditampilkan, supaya usulan yang belum dikurasi tidak bocor ke wisatawan.

## Berkas yang kamu kerjakan

| Berkas | Fungsi |
|---|---|
| `src/server.js` | Merangkai server dan rute (`/health`, `nearby`, `geotag`) |
| `src/db.js` | Membuat koneksi ke PostgreSQL dari `DATABASE_URL` |
| `src/http-utils.js` | Fungsi kirim JSON dan format error seragam |
| `src/nearby/validate.js` | Memeriksa `lat`, `lng`, `radius`, `limit`, `category_id` |
| `src/nearby/query.js` | Query SQL ST_DWithin + ST_Distance |
| `src/nearby/handler.js` | Menggabungkan validasi → query → respons JSON |
| `sql/seed_sample.sql` | 8 destinasi contoh di Yogyakarta/Magelang (1 berstatus pending) |
| `sql/test_nearby.sql` | Mencoba query di psql dan memeriksa penggunaan indeks |
| `test/nearby.test.js` | 12 tes otomatis |
| `test/nearby-postgis.integration.sh` | Tes ke API sungguhan di atas PostGIS |

## Cara memeriksa pekerjaanmu

```bash
npm test                                   # 12 tes nearby harus hijau
psql "<DATABASE_URL>" -f sql/seed_sample.sql
psql "<DATABASE_URL>" -f sql/test_nearby.sql   # radius 5000 → 4 baris, radius 20000 → 5 baris
npm start                                  # terminal 1
bash test/nearby-postgis.integration.sh    # terminal 2, butuh curl dan jq
```

Simpan tangkapan layar hasil `test_nearby.sql` (termasuk `EXPLAIN` yang menyebut `idx_destinations_geography_gist`) untuk PR dan komentar Issue.

## Bahan menjelaskan saat ditanya dosen/Oda

- Kenapa `geography`, bukan `geometry`? → satuan meter dan akurat di permukaan bumi.
- Kenapa tidak menghitung jarak di aplikasi (Haversine di JavaScript)? → harus mengambil semua baris dulu; `ST_DWithin` + indeks GIST menyaring di database.
- Kenapa `LIMIT` dan batas radius 50 km? → melindungi server dari permintaan yang terlalu besar.
- Keterbatasan: belum ada paginasi (hanya `limit`), dan kategori hanya difilter per `category_id`.
