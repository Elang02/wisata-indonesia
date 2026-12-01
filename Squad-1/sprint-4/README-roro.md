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
- Ambang yang lebih ketat tidak membantu: pada k = 3, hanya menerima skor ≥ 0,75 membuat presisi 0,750 (tidak naik dari 0,767) dan recall turun dari 0,868 menjadi 0,553.

### Aturan skor → tampilan (`docs/aturan_skor.json`)

| ID | Jika skor | Maka | Tampilan |
|---|---|---|---|
| S1 | ≥ 0,5 | PRIORITAS | Tampil di atas (urut skor lalu rating) dan sertakan paket tur terkait |
| S2 | < 0,5 | TIDAK_DITONJOLKAN | Urutkan di bawah, tanpa promosi paket |

### Contoh hasil pencarian (`docs/contoh_hasil_pencarian.json`)
Pencarian "Pantai" (26 destinasi cocok): tiga hasil teratas berskor 1,0 (PRIORITAS, dengan paket), dan satu hasil berskor 0,0 (TIDAK_DITONJOLKAN, tanpa paket) untuk memperlihatkan aturan S2. Setiap hasil memuat `destination_id`, skor, tingkat, dan daftar paket.

**Paket pada contoh adalah DUMMY**, karena tabel `tour_packages` Squad 3 belum berisi data. Nama kolom mengikuti skema Squad 3 (`title`, `package_type`, `duration_days`, `base_price`). Di sistem nyata, paket diambil lewat relasi `package_items.destination_id → tour_packages`.

### Keterbatasan
- Data **sintetis**; label dibangkitkan dari aturan kualitas ditambah sekitar 8% noise, sehingga hasil membuktikan metode, bukan kualitas rekomendasi nyata.
- Bukti ambang hanya berasal dari 59 data uji; selisih kecil antar-skor tidak bermakna secara statistik.
- Contoh pencarian memakai skor baris `latih` (in-sample) pada tiga hasil teratas, jadi tampak lebih meyakinkan daripada kenyataannya. Kolom `bagian_data` di JSON menandai hal ini.

---

## Isi folder bagian ini

| Berkas | Fase | Keterangan |
|---|---|---|
| `notebooks/m3_fase1_siapkan_data_roro.ipynb` | 1 | Notebook Colab beserta output |
| `data/dataset_knn.csv`, `train.csv`, `test.csv` | 1 | Data bersih, latih (136), uji (59) |
| `data/kamus_fitur.md` | 1 | Kamus fitur dan alasan preprocessing |
| `notebooks/m3_fase3_aturan_pencarian_roro.ipynb` | 3 | Notebook Colab beserta output |
| `docs/aturan_skor.json` | 3 | Aturan skor → tampilan |
| `docs/contoh_hasil_pencarian.json` | 3 | Contoh hasil pencarian dengan paket (dummy) |

## Cara mengulang
Buka notebook di Google Colab, pilih *Runtime > Run all*, lalu unggah berkas masukan (`destinasi_bersih.csv` untuk Fase 1, `skor_semua.csv` untuk Fase 3). Hasil identik karena `random_state` dikunci.
