# Integrasi Paket Wisata ke Pencarian Destinasi (Issue #16)

**User story:** sebagai wisatawan, saya ingin melihat paket wisata yang tersedia saat mencari destinasi tertentu,
sehingga saya dapat langsung memesan paket tur lengkap untuk destinasi tersebut.

Modul ini menyambungkan tiga hal yang sebelumnya terpisah: destinasi (Squad 1), paket wisata (Squad 3),
dan skor rekomendasi k-NN (Sprint 4 Squad 1).

## Yang dikerjakan

| Bagian | Berkas | Isi |
|---|---|---|
| Endpoint | `src/server.js`, `src/cari/handler.js` | `GET /api/v1/destinations/search` |
| Query | `src/cari/query.js` | `destinations` + `package_items` + `tour_packages` + `partners` + `destination_rekomendasi`, satu query |
| Aturan skor | `src/cari/rules.js` | Ambang dibaca dari `../docs/aturan_skor.json` (tidak ditulis ganda) |
| Tabel skor | `sql/01_destination_rekomendasi.sql` | Skor k-NN per destinasi (tabel terpisah, bisa dihitung ulang) |
| Pemuat skor | `src/muat-skor.js` | `data/skor_semua.csv` → tabel skor (dicocokkan lewat slug nama) |
| Data demo | `sql/02_seed_demo.sql`, `sql/03_cek_pencarian.sql` | Destinasi dari dataset, satu paket asli Squad 3, paket `[DEMO]` |
| Tes | `test/*.test.js` | 22 tes unit + 5 tes integrasi terhadap PostgreSQL |

## Endpoint

`GET /api/v1/destinations/search`

| Parameter | Default | Keterangan |
|---|---|---|
| `q` | kosong | Kata kunci nama destinasi (tanpa membedakan huruf besar/kecil, maks 100 karakter). Kosong = semua destinasi approved |
| `page` | 1 | Halaman |
| `limit` | 20 | Maks 50 |
| `only_with_packages` | false | `true` = hanya destinasi yang punya paket |

Hanya destinasi berstatus `approved` yang tampil. Contoh respons nyata: `../docs/contoh_respons_api_pencarian.json`.

Tiap hasil memuat `rekomendasi` (`skor`, `tingkat`), `jumlah_paket`, dan daftar `paket`
(`package_id`, `title`, `package_type`, `duration_days`, `min_pax`, `max_pax`, `base_price`, `partner_name`).

### Aturan tampilan

| Tingkat | Syarat | Urutan | Paket |
|---|---|---|---|
| `PRIORITAS` (S1) | skor ≥ 0,5 | Paling atas, urut skor lalu rating | Disertakan |
| `BELUM_DINILAI` | belum ada skor | Setelah PRIORITAS | Disertakan |
| `TIDAK_DITONJOLKAN` (S2) | skor < 0,5 | Paling bawah | **Tidak** disertakan; `jumlah_paket` tetap diberikan |

`BELUM_DINILAI` adalah keputusan implementasi (destinasi baru belum punya skor), bukan bagian aturan S1/S2 dari Fase 3.

## Ketergantungan ke Squad 3 (penting)

Paket diambil dari tabel `tour_packages` dan `package_items` milik Squad 3. Keadaan saat ini:

1. **Isi tabel baru satu paket contoh:** *Ijen Midnight Trip 2D1N* (Kawah Ijen, Rp 850.000) di `Squad-3/Sprint 1/SQL/nusantarago_sprint1.sql`. Paket lain pada demo berawalan `[DEMO]`, dibuat untuk pengujian di `sql/02_seed_demo.sql`, **bukan data Squad 3**.
2. **Skema `destinations` Squad 3 berbeda dari Squad 1.** Squad 3 memakai kolom `category` (teks), Squad 1 memakai `category_id`. Akibatnya SQL Squad 3 tidak bisa dijalankan utuh di atas `schema.sql` Squad 1 (ada 3 error yang diharapkan, lihat bawah). Query di modul ini hanya memakai kolom yang sama di kedua skema (`id`, `name`, `slug`, `status`, `rating_avg`, `review_count`).
3. **`tour_packages` tidak punya kolom status/aktif**, jadi semua paket dianggap tersedia.

Yang perlu dari Squad 3: isi paket yang nyata, penyelarasan tabel `destinations` dengan skema Squad 1, dan kolom status paket bila paket perlu bisa dinonaktifkan.

## Menyiapkan database

Dijalankan dari folder repo (`wisata-indonesia`). Butuh PostgreSQL dengan PostGIS dan Node.js 20.6 atau lebih baru.

```powershell
psql -U postgres -c "CREATE DATABASE nusantarago;"
$env:DATABASE_URL = "postgresql://postgres:<password>@localhost:5432/nusantarago"

# 1. Skema Squad 1
psql $env:DATABASE_URL -f Squad-1/sprint-1/schema.sql

# 2. DDL Squad 3 (membuat tour_packages, package_items, dst.)
psql $env:DATABASE_URL -f "Squad-3/Sprint 1/SQL/nusantarago_sprint1.sql" 2>&1 | Select-String ERROR

# 3. Tabel skor dan data demo
cd Squad-1/sprint-4/integrasi
psql $env:DATABASE_URL -f sql/01_destination_rekomendasi.sql
psql $env:DATABASE_URL -f sql/02_seed_demo.sql
```

- **Langkah 1 gagal di baris `SET transaction_timeout`?** `schema.sql` di-dump dari PostgreSQL 18, dan baris itu hanya dikenal PostgreSQL 17 ke atas. Untuk PostgreSQL lebih lama, buat salinan sementara tanpa baris itu (jangan mengubah file di repo):
  ```powershell
  Get-Content Squad-1/sprint-1/schema.sql | Where-Object { $_ -notmatch '^(SET transaction_timeout|\\restrict|\\unrestrict)' } | Set-Content $env:TEMP\schema_pg.sql
  psql $env:DATABASE_URL -f $env:TEMP\schema_pg.sql
  ```
- **Langkah 2 menampilkan 3 ERROR, itu diharapkan:** indeks pada `destinations(category)`, `INSERT` destinasi contoh Squad 3 (memakai kolom `category`), dan `INSERT package_items` yang gagal karena destinasi contoh itu tidak ada. Tabel yang dibutuhkan tetap terbentuk.
- `psql` tidak dikenali di PowerShell? Pakai path lengkap, misalnya `& "C:\Program Files\PostgreSQL\18\bin\psql.exe"`.

## Menjalankan

```powershell
npm install
copy .env.example .env        # lalu isi DATABASE_URL di .env
npm run muat-skor             # memuat data/skor_semua.csv ke tabel skor
npm start                     # http://localhost:3100
```

`npm run muat-skor` untuk data demo harus melaporkan: *Dibaca 195 baris skor. Cocok dengan destinations: 7. Tanpa pasangan: 188.*
(Dataset 195 destinasi baru 7 yang ada di tabel `destinations` demo; sisanya hanya dilaporkan, tidak menyebabkan galat.)

Coba di jendela PowerShell lain (pakai `curl.exe`, bukan `curl`):

```powershell
curl.exe "http://localhost:3100/api/v1/destinations/search?q=pantai"
curl.exe "http://localhost:3100/api/v1/destinations/search?q=ijen"
curl.exe "http://localhost:3100/api/v1/destinations/search?only_with_packages=true&limit=5"
```

Hasil yang diharapkan untuk `q=pantai` (6 destinasi): Oetune, Angsana, Manggar Segarasari, Takisung, Carnaval Ancol (semuanya PRIORITAS), lalu Lamaru (TIDAK_DITONJOLKAN, `paket: []`, `jumlah_paket: 1`).
Pantai Sembukan (draft) tidak boleh muncul. `q=ijen` menampilkan paket asli Squad 3 dengan tingkat `BELUM_DINILAI`.

## Tes

```powershell
npm test                      # 22 tes unit lulus, 5 tes integrasi dilewati (tanpa DATABASE_URL)
$env:DATABASE_URL = "postgresql://postgres:<password>@localhost:5432/nusantarago"
npm test                      # 27 tes lulus, termasuk integrasi (butuh langkah database di atas)
```

Cakupan baris 96% (`node --test --experimental-test-coverage`). Tes sudah dicoba dengan merusak kode secara sengaja (menghapus `DISTINCT`, filter `approved`, penyembunyian paket S2, dan urutan tingkat): masing-masing membuat tes gagal.

## Apa yang sudah dan belum diverifikasi

**Sudah:**
- Semua SQL, pemuat skor, endpoint, dan 27 tes dijalankan terhadap PostgreSQL 16 + PostGIS 3.4 (Linux) dengan `schema.sql` Sprint 1 yang asli (tanpa baris `transaction_timeout`) dan DDL Squad 3.
- Dijalankan juga di Windows dengan PostgreSQL 18 + PostGIS 3.7: 27 tes lulus (termasuk 5 tes integrasi), dan `GET /api/v1/destinations/search?q=pantai` mengembalikan data.

**Belum:** PostgreSQL 17 dan data dalam jumlah besar.

## Keterbatasan

- **Belum ada pemesanan:** respons memberi `package_id`, bukan alur pesan. Alur pesan milik squad lain, begitu juga tampilan di `apps/web-portal` (hanya README).
- **Skor bukan ukuran mutu nyata:** data sintetis, dan label `terverifikasi` identik dengan status `approved`. Karena pencarian hanya menampilkan destinasi approved, skor lebih tepat dibaca sebagai kemiripan dengan destinasi yang sudah approved.
- **Skor latih in-sample:** kolom `rekomendasi.bagian_data` (`latih`/`uji`) hanya untuk audit dan boleh dihapus dari respons produksi.
- **PRIORITAS tanpa paket tetap di atas PRIORITAS dengan paket,** karena urutan mengikuti skor lalu rating. Pakai `only_with_packages=true` untuk daftar yang pasti berpaket.
- **Pencocokan skor memakai slug dari nama.** Jika slug di `destinations` tidak mengikuti aturan yang sama, baris itu hanya dilaporkan sebagai "tanpa pasangan".
- **Pencarian nama memakai `ILIKE`** (tanpa indeks trigram dan tanpa Elasticsearch). Cukup untuk ratusan destinasi.
- `base_price` adalah harga dasar paket; tier harga per jumlah peserta tidak ikut ditampilkan.
- Kode wilayah pada data demo mengikuti Kemendagri, tetapi perlu diperiksa sebelum dipakai di luar demo.
