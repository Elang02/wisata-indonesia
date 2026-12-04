**Sprint 2 · Squad 1 · Issue #6: API Pencarian Geospasial ST_DWithin & Geotagging EXIF Foto**

Kode ada di `Squad-1/sprint-2/geospasial/` (Anastasya: Skenario 1, Roro: Skenario 2).

**Skenario 1: Query spasial ST_DWithin** (Anastasya)
- `GET /api/v1/destinations/nearby?lat=&lng=&radius=` mengembalikan destinasi `approved` dalam radius meter, urut jarak terdekat (`ST_DWithin` + `ST_Distance` pada `coordinates::geography`, memakai indeks `idx_destinations_geography_gist` dari Sprint 1).
- Validasi parameter (radius maks 50 km, limit maks 100), data contoh `sql/seed_sample.sql`, 12 tes otomatis.
- Bukti: tempel hasil `sql/test_nearby.sql` dan `EXPLAIN` di sini.

**Skenario 2: Ekstraksi geotag EXIF** (Roro)
- `POST /api/v1/destinations/geotag` (multipart, field `photo`) membaca GPS dari EXIF JPEG, mengembalikan koordinat desimal + GeoJSON Point untuk peta.
- Foto tanpa GPS atau GPS 0,0 → 422 agar pengguna menandai lokasi manual; foto non-JPEG → 415; maks 10 MB.
- 17 tes otomatis, 5 foto uji.

Cara menjalankan dan kontrak API: `Squad-1/sprint-2/geospasial/README.md`.
