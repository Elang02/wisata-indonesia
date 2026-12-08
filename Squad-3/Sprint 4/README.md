# Sprint 4 · Squad X — Tour Package Builder Engine Lengkap (JSONB Itinerary & Dynamic Pax Tiering)

**Issue #18** · Tour Package Builder Engine · NusantaraGo (Explore Indonesia Travel Platform)
**Squad X** · Lead: _<isi nama lead>_ · Pengerjaan: _<isi nama lengkap kamu>_

## Tujuan

Membangun engine pembuat paket wisata NusantaraGo yang (1) menyimpan itinerary fleksibel per hari dalam kolom **JSONB**, dan (2) menghitung harga otomatis dengan **dynamic pax tiering**: semakin banyak peserta, semakin rendah harga per orang, termasuk penambahan unit transportasi (mobil) secara otomatis saat kapasitas terlampaui.

## Ruang Lingkup

- Schema PostgreSQL untuk paket, itinerary JSONB, dan tier pax (dengan constraint & index)
- Validasi itinerary (urutan hari, format jam, tipe biaya, kapasitas)
- Builder paket dari input wizard menjadi objek siap simpan (status `draft`)
- Kalkulasi harga per pax dan total, berdasarkan tier, margin, dan kapasitas unit
- Fungsi SQL `fn_hitung_harga` dengan logika yang sama dengan engine JavaScript
- Unit test, data contoh, dan simulasi harga pax 1–40

## Pembagian Berkas

| Berkas / Folder | Isi |
|---|---|
| `sql/01_schema.sql` | Tabel `tour_packages`, `tour_package_pax_tiers`, index GIN, fungsi `fn_hitung_harga` |
| `sql/02_seed.sql` | Data contoh paket Bali 3H2M + 5 tier pax |
| `src/itinerary.js` | Validasi struktur itinerary JSONB |
| `src/pricing.js` | Pencarian tier, validasi tier, kalkulasi harga |
| `src/builder.js` | Merakit paket dari input wizard, daftar harga multi-pax |
| `src/index.js` · `src/simulasi.js` | Demo di terminal · pembuat CSV simulasi |
| `tests/` | 12 unit test (`node:test`) |
| `data/` | `contoh_itinerary_bali_3h2m.json`, `pax_tier.json`, `hasil_simulasi_harga.csv` |
| `docs/` | ERD, aturan tier, contoh request/response, komentar Issue #18 |

## Struktur Data

### Itinerary (kolom JSONB `itinerary`)
```json
{
  "days": [
    {
      "day": 1,
      "title": "Kedatangan & Ubud",
      "activities": [
        { "time": "10:00", "name": "Jemput bandara & transport Ubud", "location": "Bandara Ngurah Rai",
          "cost": 600000, "cost_type": "per_group", "capacity": 6 },
        { "time": "13:00", "name": "Makan siang Babi Guling", "location": "Ubud",
          "cost": 75000, "cost_type": "per_pax" }
      ]
    }
  ]
}
```
- `cost_type: per_pax` → biaya dikali jumlah orang
- `cost_type: per_group` → biaya per unit (mis. 1 mobil); jika ada `capacity`, jumlah unit = `ceil(pax / capacity)`

### Tier pax
| Tier | Rentang Pax | Diskon |
|------|-------------|--------|
| 1 | 1 – 2 | 0% |
| 2 | 3 – 5 | 5% |
| 3 | 6 – 10 | 10% |
| 4 | 11 – 20 | 15% |
| 5 | 21 – 40 | 20% |

## Rumus Harga

```
biaya_per_pax = Σ biaya per_pax + (Σ biaya per_group × jumlah_unit) / pax
harga_per_pax = ceil( biaya_per_pax × (1 + margin%) × (1 − diskon%) / 1000 ) × 1000
total_harga   = harga_per_pax × pax
```

## Alur Kerja Engine

1. Wizard mengirim judul, destinasi, durasi, margin, dan itinerary
2. `buildTourPackage` memvalidasi itinerary & tier, lalu membuat paket berstatus `draft`
3. Untuk jumlah pax tertentu, `calculatePrice` mencari tier, menghitung unit transportasi, margin, diskon, lalu pembulatan
4. Data disimpan ke PostgreSQL; harga juga bisa dihitung langsung lewat `fn_hitung_harga(package_id, pax)`

## Cara Menjalankan

Butuh Node.js 18+ (tanpa dependency tambahan).

```bash
npm run demo        # contoh pembuatan paket + harga
npm run simulasi    # membuat data/hasil_simulasi_harga.csv (pax 1-40)
npm test            # menjalankan 12 unit test
```

Database (PostgreSQL 13+):
```bash
psql -d <nama_db> -f sql/01_schema.sql
psql -d <nama_db> -f sql/02_seed.sql
psql -d <nama_db> -c "SELECT * FROM fn_hitung_harga((SELECT id FROM tour_packages LIMIT 1), 8);"
```

## Ringkasan Hasil Simulasi (Paket Bali 3H2M, margin 15%)

| Pax | Tier | Biaya Modal/Pax | Harga/Pax | Total Harga |
|-----|------|-----------------|-----------|-------------|
| 1 | 1–2 (0%) | Rp2.035.000 | Rp2.341.000 | Rp2.341.000 |
| 2 | 1–2 (0%) | Rp1.535.000 | Rp1.766.000 | Rp3.532.000 |
| 4 | 3–5 (5%) | Rp1.285.000 | Rp1.404.000 | Rp5.616.000 |
| 6 | 6–10 (10%) | Rp1.201.667 | Rp1.244.000 | Rp7.464.000 |
| 7 | 6–10 (10%) | Rp1.320.714 | Rp1.367.000 | Rp9.569.000 |
| 8 | 6–10 (10%) | Rp1.285.000 | Rp1.330.000 | Rp10.640.000 |
| 15 | 11–20 (15%) | Rp1.235.000 | Rp1.208.000 | Rp18.120.000 |
| 25 | 21–40 (20%) | Rp1.235.000 | Rp1.137.000 | Rp28.425.000 |
| 40 | 21–40 (20%) | Rp1.210.000 | Rp1.114.000 | Rp44.560.000 |

Harga per pax secara umum turun saat pax naik. Pada pax 7 harga per pax sedikit naik dibanding pax 6 karena mobil kedua mulai dibutuhkan (kapasitas 6 orang/unit). Ini perilaku yang disengaja agar biaya transportasi tetap realistis. Data lengkap pax 1–40: [`data/hasil_simulasi_harga.csv`](data/hasil_simulasi_harga.csv).

## Hasil Pengujian

`npm test` → **12 tests, 12 pass, 0 fail**

| Skenario | Hasil yang Diharapkan | Status |
|----------|-----------------------|--------|
| Pemilihan tier pada batas rentang (1, 2, 3, 10, 11, 40, 41) | tier sesuai, 41 ditolak | ✅ |
| Hitungan manual 2 pax (modal Rp400.000 → Rp460.000) | cocok persis | ✅ |
| 7 pax dengan mobil kapasitas 6 | 2 unit mobil dihitung | ✅ |
| Pax 0 / desimal / di atas batas | error validasi | ✅ |
| Tier tumpang tindih / ada celah / tidak mulai dari 1 | terdeteksi | ✅ |
| Itinerary kosong / `null` | ditolak | ✅ |
| Jumlah hari ≠ `duration_days` | ditolak | ✅ |
| Jam tidak urut / format salah / `cost_type` tidak dikenal | terdeteksi | ✅ |
| Contoh paket Bali | valid, status `draft`, 3 hari | ✅ |

## Catatan & Keterbatasan

- Engine JavaScript sudah diuji otomatis. Script SQL ditulis untuk PostgreSQL 13+ dan sebaiknya dijalankan sekali di database tim untuk memastikan hasil `fn_hitung_harga` sama dengan `hasil_simulasi_harga.csv`.
- Harga pada data contoh adalah angka ilustrasi, bukan harga vendor sebenarnya.
- Belum mencakup pembayaran/escrow (cakupan Squad 5) maupun mesin rekomendasi paket (Sprint 6).
- Pengembangan lanjutan: pricing musiman (high/low season) dan harga anak-anak.
