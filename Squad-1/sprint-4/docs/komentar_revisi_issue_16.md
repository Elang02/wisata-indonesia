## Revisi Squad 1 · Issue #16 (Sprint 4) — integrasi pencarian + paket, ketergantungan Squad 3, dan contoh data uji

Melengkapi dua komentar sebelumnya. Disusun Roro. Dikerjakan di #91.

### 1. Integrasi pencarian + paket kini punya kode
Sebelumnya Sprint 4 hanya berisi notebook dan JSON contoh. Sekarang ada endpoint `GET /api/v1/destinations/search` (`Squad-1/sprint-4/integrasi/`):

- Satu query menggabungkan `destinations` + `package_items` + `tour_packages` + `partners` + skor k-NN (tabel `destination_rekomendasi`), hanya destinasi `approved`.
- Aturan skor Fase 3 dijalankan di kode, ambang 0,5 dibaca dari `docs/aturan_skor.json`: **PRIORITAS** tampil di atas dengan paket; **TIDAK_DITONJOLKAN** di bawah, paket disembunyikan tetapi `jumlah_paket` tetap diberikan.
- Tambahan keputusan implementasi: destinasi tanpa skor = `BELUM_DINILAI`, tampil setelah PRIORITAS dengan paket.
- Parameter: `q`, `page`, `limit` (maks 50), `only_with_packages`.
- **27 tes lulus** (22 unit, 5 integrasi terhadap PostgreSQL + PostGIS), cakupan baris 96%. Diuji di Linux (PostgreSQL 16 + PostGIS 3.4) dan di Windows (PostgreSQL 18 + PostGIS 3.7). Contoh respons nyata: `docs/contoh_respons_api_pencarian.json`.

Yang belum ada: alur pemesanan dan tampilan di `apps/web-portal` (di luar cakupan Squad 1; respons sudah memberi `package_id` dan harga dasar).

### 2. Ketergantungan ke Squad 3
Paket berasal dari `tour_packages` dan `package_items` milik Squad 3. Keadaan saat ini:

- Isi tabel baru **satu paket contoh**: *Ijen Midnight Trip 2D1N* (Kawah Ijen, Rp 850.000), di `Squad-3/Sprint 1/SQL/nusantarago_sprint1.sql`. Koreksi atas pernyataan sebelumnya bahwa tabel sepenuhnya kosong.
- Paket lain pada demo berawalan **`[DEMO]`**, dibuat untuk pengujian, bukan data Squad 3.
- Skema `destinations` Squad 3 berbeda dari Squad 1 (`category` teks vs `category_id`), sehingga SQL Squad 3 tidak bisa dijalankan utuh di atas `schema.sql` Squad 1.
- `tour_packages` tidak punya kolom status/aktif.

Yang dibutuhkan dari Squad 3: paket nyata, penyelarasan tabel `destinations` dengan skema Squad 1, dan kolom status paket bila perlu. Rincian di `integrasi/README.md`.

### 3. Contoh dari data uji
`docs/contoh_hasil_pencarian.json` kini memuat dua contoh untuk "Pantai" (hanya destinasi approved): `contoh_data_latih_dan_uji` dan **`contoh_data_uji`** (hanya baris uji, skor di luar data latih):

| Destinasi (data uji) | Skor | Tingkat |
|---|---|---|
| Pantai Manggar Segarasari | 1,000 | PRIORITAS |
| Pantai Takisung | 1,000 | PRIORITAS |
| Pantai Carnaval Ancol | 0,667 | PRIORITAS |
| Pantai Lamaru | 0,333 | TIDAK_DITONJOLKAN |

Pantai Lamaru berstatus approved tetapi terlewat model: contoh nyata kesalahan FN pada bagian 2 komentar sebelumnya.

### 4. Fitur "kunjungan"
Ketentuan menyebut rating × kunjungan × harga, tetapi data Sprint 3 tidak punya kunjungan per destinasi. Seluruh CSV di repo diperiksa: satu-satunya data kunjungan adalah deret harian Squad 4 (120 hari, satu lokasi, tanpa kolom destinasi), sehingga tidak bisa digabung. `jumlah_ulasan` (di-log) dipakai sebagai pengganti.

Menghapusnya menurunkan akurasi uji dari 0,746 menjadi 0,695 (rating + harga saja), jadi fitur ini berkontribusi, meski selisih pada 59 data uji kecil. Tabel lengkap di `data/kamus_fitur.md`.

**Mohon konfirmasi Squad Lead / dosen** bahwa pengganti ini dapat diterima, atau tunjukkan sumber data kunjungan per destinasi bila ada.

### 5. Catatan
- Pencarian hanya menampilkan destinasi `approved`; karena label `terverifikasi` identik dengan status `approved` pada data sintetis, skor lebih tepat dibaca sebagai kemiripan dengan destinasi yang sudah approved.
- Data sintetis: hasil membuktikan metode, bukan kualitas rekomendasi nyata.
- Issue ini tidak memuat acceptance criteria; cakupan mengikuti user story dan deliverable M3 (P13).
