# Sprint 4 — Data k-NN, Aturan Skor, dan Contoh Pencarian (Roro)

**Issue #16** · Integrasi paket wisata ke pencarian direktori · **M3** (Model & Evaluasi, P13)
Penulis: Raden Roro Anindya Anggitoputri · Squad 1 (Direktori Wisata, GIS & Crowdsourcing)

## Tujuan
Menyiapkan data latih/uji untuk model k-NN (Fase 1), lalu menerjemahkan skor model menjadi aturan tampilan di pencarian direktori beserta contoh hasil pencarian yang memuat paket wisata (Fase 3). Model dan evaluasinya dikerjakan Linda (Fase 2, lihat `README-linda.md`).

---

## Fase 1 — Persiapan data

1. Membaca `Squad-1/sprint-3/destinasi_bersih.csv` (195 destinasi, hasil Sprint 3).
2. Label: `terverifikasi` Ya = 1 (layak direkomendasikan), Tidak = 0. Sebaran 127 : 68.
3. Tiga fitur: `rating`, `log_ulasan` (log dari jumlah ulasan sebagai pengganti kunjungan), `harga_tiket`.
4. Pembagian 70:30 terstratifikasi, `random_state=42`:

| Bagian | Baris | Label 1 | Label 0 |
|---|---|---|---|
| Latih | 136 | 89 | 47 |
| Uji | 59 | 38 | 21 |

Keputusan penting:
- Kolom `status` **tidak dipakai** karena bocor ke label (catatan leakage Oda di Sprint 3).
- `jumlah_ulasan` di-log karena sangat miring (median 357, maksimum 13.731).
- Normalisasi **tidak** dilakukan di tahap ini: scaler hanya boleh dipelajari dari data latih agar data uji tidak bocor ke latihan. Normalisasi ada di pipeline model (Fase 2).

Penjelasan lengkap tiap kolom: [`data/kamus_fitur.md`](data/kamus_fitur.md).

---

## Fase 3 — Aturan skor dan contoh integrasi pencarian

### Masukan
`data/skor_semua.csv` dari Linda. Skor = proporsi dari 3 tetangga terdekat (k = 3) yang berlabel layak, sehingga hanya bernilai 0, 0,33, 0,67, atau 1,0. Skor baris `latih` bersifat *in-sample* (optimistis), sehingga bukti ambang dihitung hanya dari data uji.

### Bukti untuk menentukan ambang (data uji, 59 baris)

| Skor | Jumlah | Benar-benar layak | Persen layak |
|---|---|---|---|
| 0,00 | 3 | 1 | 33% |
| 0,33 | 13 | 4 | 31% |
| 0,67 | 15 | 12 | 80% |
| 1,00 | 28 | 21 | 75% |

- Skor ≥ 0,5: **77%** layak (n = 43). Skor < 0,5: **31%** layak (n = 16).
- Yang terbukti membedakan adalah **batas 0,5**. Perbedaan skor 1,0 vs 0,67 tidak didukung data (75% vs 80%, n kecil), sehingga aturan dibuat **dua tingkat**, bukan tiga.
- Ambang yang lebih ketat tidak membantu: pada k = 3, hanya menerima skor ≥ 0,75 membuat presisi 0,750 (21/28 dari tabel di atas, tidak naik dari 0,767 = 33/43) dan recall turun dari 0,868 (33/38) menjadi 0,553 (21/38).

### Aturan skor → tampilan (`docs/aturan_skor.json`)

| ID | Jika skor | Maka | Tampilan |
|---|---|---|---|
| S1 | ≥ 0,5 | PRIORITAS | Tampil di atas (urut skor lalu rating) dan sertakan paket tur terkait |
| S2 | < 0,5 | TIDAK_DITONJOLKAN | Urutkan di bawah, tanpa promosi paket |

### Contoh hasil pencarian (`docs/contoh_hasil_pencarian.json`)
Pencarian "Pantai", hanya destinasi `approved` (19 cocok), urut skor lalu rating. Ada dua contoh:

- `contoh_data_latih_dan_uji`: semua baris. Tiga hasil teratas berasal dari data latih (skor in-sample), ditandai di `bagian_data`.
- `contoh_data_uji`: **hanya baris uji** (4 destinasi approved: Takisung 1,0; Manggar Segarasari 1,0; Carnaval Ancol 0,667; Lamaru 0,333), sehingga skornya tidak pernah dilihat model saat berlatih. Pantai Lamaru berskor 0,333 (TIDAK_DITONJOLKAN) padahal berstatus approved: contoh nyata destinasi layak yang terlewat (FN) di bagian 4 komentar issue.

Contoh ini hanya memperlihatkan penerapan aturan pada skor. Paket wisata tidak dibuat di notebook; penggabungan dengan paket ada di Fase 4.

### Keterbatasan
- Data **sintetis**; label dibangkitkan dari aturan kualitas ditambah sekitar 8% noise, sehingga hasil membuktikan metode, bukan kualitas rekomendasi nyata.
- Bukti ambang hanya berasal dari 59 data uji; selisih kecil antar-skor tidak bermakna secara statistik.
- Pada `contoh_data_latih_dan_uji`, tiga hasil teratas memakai skor baris `latih` (in-sample), jadi tampak lebih meyakinkan daripada kenyataannya. Kolom `bagian_data` menandai hal ini; `contoh_data_uji` tidak mengalami masalah itu.

---

## Fase 4 — Integrasi pencarian dan paket wisata (kode)

Issue #16 meminta wisatawan melihat paket wisata saat mencari destinasi. Untuk itu dibuat endpoint
`GET /api/v1/destinations/search` (Node.js + PostgreSQL) di `integrasi/`:

- Query menggabungkan `destinations` dengan `tour_packages` lewat `package_items` (Squad 3), dan dengan tabel skor `destination_rekomendasi`.
- Aturan skor Fase 3 dijalankan di kode: PRIORITAS di atas dengan paket, TIDAK_DITONJOLKAN di bawah tanpa paket (jumlahnya tetap diberitahukan), ambang dibaca dari `docs/aturan_skor.json`.
- Hanya destinasi `approved` tampil. Tes: 27 tes lulus (22 unit, 5 integrasi terhadap PostGIS), cakupan 96%.

Ketergantungan ke Squad 3: isi `tour_packages` baru satu paket contoh (Ijen Midnight Trip 2D1N). Paket lain pada demo berawalan `[DEMO]`.
Langkah menjalankan, keterbatasan, dan contoh respons: `integrasi/README.md` dan `docs/contoh_respons_api_pencarian.json`.

---

## Isi folder bagian ini

| Berkas | Fase | Keterangan |
|---|---|---|
| `notebooks/m3_fase1_siapkan_data_roro.ipynb` | 1 | Notebook Colab beserta output |
| `data/dataset_knn.csv`, `train.csv`, `test.csv` | 1 | Data bersih, latih (136), uji (59) |
| `data/kamus_fitur.md` | 1 | Kamus fitur dan alasan preprocessing |
| `notebooks/m3_fase3_aturan_pencarian_roro.ipynb` | 3 | Notebook Colab beserta output |
| `docs/aturan_skor.json` | 3 | Aturan skor → tampilan |
| `docs/contoh_hasil_pencarian.json` | 3 | Contoh hasil pencarian (dari data latih dan data uji) |
| `integrasi/` | 4 | Kode endpoint pencarian destinasi + paket, SQL, tes |
| `docs/contoh_respons_api_pencarian.json` | 4 | Contoh respons nyata dari endpoint |

## Cara mengulang
Buka notebook di Google Colab, pilih *Runtime > Run all*, lalu unggah berkas masukan (`destinasi_bersih.csv` untuk Fase 1; `skor_semua.csv` dan `destinasi_bersih.csv` untuk Fase 3). Hasil identik karena `random_state` dikunci.
