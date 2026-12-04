# Sprint 2 · Squad 1 — API Pencarian Geospasial ST_DWithin & Geotagging EXIF Foto

**Issue #6** · Epic: Core Directory & Geospasial · 8 story points · Sprint 2 (24 Nov – 08 Des 2026)
Squad 1 (Lead: Oda Kartika Nuringtyasanti) · Penanggung jawab: Anastasya Geovani Manurung dan Raden Roro Anindya Anggitoputri

> Folder `../dss/` adalah pekerjaan Sprint 2 sebelumnya (basis pengetahuan DSS). Isinya tidak diubah.
> Pekerjaan yang sesuai Issue ada di folder ini.

## Yang diminta Issue (User Story)

Sebagai wisatawan, saya ingin **mencari destinasi dalam radius tertentu dari posisi saya** dan **mengunggah destinasi baru ber-geotag**.

| Skenario Issue | Yang dibangun | Penanggung jawab |
|---|---|---|
| 1. Query spasial ST_DWithin: `GET /api/v1/destinations/nearby` mengembalikan destinasi **urut jarak terdekat** | `src/nearby/`, `sql/`, tes nearby | **Anastasya** |
| 2. Ekstraksi geotag EXIF: foto diunggah, **metadata GPS diekstrak otomatis ke koordinat peta** | `src/exif/`, foto uji, tes EXIF | **Roro** |

## Pembagian tugas (supaya adil)

| | Anastasya | Roro |
|---|---|---|
| Skenario Issue | 1 (nearby) | 2 (EXIF) |
| Kode | kerangka server, koneksi DB, validasi parameter, query PostGIS, handler (≈ 190 baris) | pembaca EXIF JPEG, pemeriksa koordinat, handler unggah foto (≈ 300 baris) |
| Data & SQL | `sql/seed_sample.sql`, `sql/test_nearby.sql` | `tools/make_fixtures.py` + 5 foto uji |
| Tes | 12 tes otomatis + skrip tes PostGIS | 17 tes otomatis |
| Dokumen | `README.md` ini, `README-anastasya.md`, update `Squad-1/README.md` | `README-roro.md`, `docs/komentar_issue_6.md` |
| Bersama | `docs/PANDUAN-GIT.md` dibaca berdua; saling me-review PR satu sama lain | |

Total baris: Anastasya ≈ 475, Roro ≈ 536. Bagian Roro lebih sedikit file tetapi lebih sulit (membaca format biner EXIF); bagian Anastasya punya pekerjaan database dan kerangka server. Keduanya sama-sama satu skenario Issue dan sama-sama punya tes sendiri.

## Struktur folder

```
geospasial/
├── package.json, .env.example
├── src/
│   ├── server.js            (Anastasya) merangkai semua endpoint
│   ├── db.js                (Anastasya) koneksi PostgreSQL
│   ├── http-utils.js        (Anastasya) pembantu kirim JSON
│   ├── nearby/              (Anastasya) validate.js, query.js, handler.js
│   └── exif/                (Roro) parse-gps.js, geo-check.js, upload-handler.js
├── sql/                     (Anastasya) seed_sample.sql, test_nearby.sql
├── test/
│   ├── nearby.test.js       (Anastasya)
│   ├── nearby-postgis.integration.sh (Anastasya)
│   ├── exif.test.js         (Roro)
│   └── fixtures/            (Roro) foto uji
├── tools/make_fixtures.py   (Roro)
└── docs/                    PANDUAN-GIT.md, komentar_issue_6.md
```

## Cara menjalankan

Prasyarat: Node.js 20.6 atau lebih baru; untuk endpoint nearby juga PostgreSQL dengan PostGIS (database dari `Squad-1/sprint-1/schema.sql`).

```bash
cd Squad-1/sprint-2/geospasial
npm install                      # memasang library pg
npm test                         # 29 tes, tidak butuh database
```

Menjalankan API sungguhan:

```bash
cp .env.example .env             # Windows: copy .env.example .env
# buka .env, isi DATABASE_URL sesuai PostgreSQL di komputermu (user, password, nama database)

# Sekali saja. Ganti URL di bawah dengan nilai DATABASE_URL yang sama:
psql "postgresql://postgres:password@localhost:5432/nusantarago" -f ../sprint-1/schema.sql
psql "postgresql://postgres:password@localhost:5432/nusantarago" -f sql/seed_sample.sql

npm start                        # membaca .env otomatis, API di http://localhost:3000
```

Mencoba endpoint:

```bash
# Destinasi dalam 5 km dari Stasiun Yogyakarta, urut terdekat
curl "http://localhost:3000/api/v1/destinations/nearby?lat=-7.7889&lng=110.3633&radius=5000"

# Unggah foto ber-GPS, dapat koordinat untuk peta
curl -F "photo=@test/fixtures/prambanan_gps.jpg" http://localhost:3000/api/v1/destinations/geotag
```

## Kontrak API

### `GET /api/v1/destinations/nearby`
| Parameter | Wajib | Keterangan |
|---|---|---|
| `lat` | ya | lintang pengguna, -90 s.d. 90 |
| `lng` | ya | bujur pengguna, -180 s.d. 180 |
| `radius` | tidak | meter, 1 s.d. 50.000, default 5.000 |
| `limit` | tidak | 1 s.d. 100, default 20 |
| `category_id` | tidak | saring per kategori |

Respons 200: `{ "data": [ { id, name, slug, category_id, address, rating_avg, latitude, longitude, distance_m } ], "meta": { origin, radius_m, count } }`.
Hanya destinasi berstatus `approved` yang tampil. Parameter salah → 400 `INVALID_PARAMS`.

### `POST /api/v1/destinations/geotag` (multipart/form-data, field `photo`)
| Hasil | Kode | Isi |
|---|---|---|
| Berhasil | 200 | `latitude`, `longitude`, `altitude_m`, `taken_at`, `source: "exif"`, `within_indonesia`, `geometry` (GeoJSON Point `[lng, lat]`) |
| Foto tanpa GPS | 422 `NO_GPS_METADATA` | pengguna diminta menandai lokasi manual di peta |
| GPS 0,0 (belum terkunci) | 422 `INVALID_GPS_METADATA` | sama |
| Bukan JPEG / rusak | 415 `UNSUPPORTED_PHOTO` | |
| Field `photo` hilang | 400 `PHOTO_REQUIRED` | |
| Lebih dari 10 MB | 413 `PAYLOAD_TOO_LARGE` | |

## Hasil yang diharapkan dari data contoh

Titik uji Stasiun Yogyakarta (`lat=-7.7889&lng=110.3633`). Jarak di bawah dihitung dengan rumus haversine; PostGIS memakai model bumi yang lebih teliti sehingga selisihnya kecil (di bawah ±0,5%).

| Destinasi | Jarak ±| Muncul di radius |
|---|---|---|
| Jalan Malioboro | 499 m | 5 km |
| Tugu Yogyakarta | 798 m | 5 km |
| Keraton Yogyakarta | 1.827 m | 5 km |
| Taman Sari | 2.385 m | 5 km |
| Candi Prambanan | 14.708 m | 20 km |
| Pantai Parangtritis | 26.583 m | 30 km |
| Candi Borobudur | 26.720 m | 30 km |
| Usulan Warga (status `pending`) | 145 m | **tidak pernah**, karena belum disetujui |

## Apa yang sudah dan belum diverifikasi

- **Sudah dijalankan:** 29 tes otomatis (parser EXIF dengan foto buatan Pillow dan EXIF big-endian buatan tangan; validasi; urutan argumen query; endpoint HTTP dengan database palsu).
- **Belum dijalankan:** query SQL terhadap PostGIS sungguhan, karena lingkungan penyusunan tidak punya PostGIS. Jalankan `sql/test_nearby.sql` dan `test/nearby-postgis.integration.sh` di komputer kalian sebelum membuat PR, lalu tempel hasilnya di PR sebagai bukti.
- Format foto yang didukung hanya JPEG. HEIC (iPhone) belum didukung; foto dari aplikasi Flutter sebaiknya dikirim sebagai JPEG.
