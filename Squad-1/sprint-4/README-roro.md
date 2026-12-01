# Sprint 4 — Persiapan Data k-NN (Roro)

**Issue #16** · Integrasi paket wisata ke pencarian direktori · **M3** (Model & Evaluasi, P13)
Penulis: Raden Roro Anindya Anggitoputri · Squad 1 (Direktori Wisata, GIS & Crowdsourcing)

## Tujuan
Menyiapkan data **latih** dan **uji** untuk model k-NN yang merekomendasikan destinasi/paket serupa di kolom pencarian (fitur: rating x kunjungan x harga). Model dan evaluasinya dikerjakan Linda di Fase 2.

## Yang dikerjakan (Fase 1)
1. Membaca `Squad-1/sprint-3/destinasi_bersih.csv` (195 destinasi, hasil Sprint 3).
2. Membentuk label: `terverifikasi` Ya = 1 (layak direkomendasikan), Tidak = 0. Sebaran 127 : 68.
3. Memilih tiga fitur: `rating`, `log_ulasan` (log dari jumlah ulasan sebagai pengganti kunjungan), `harga_tiket`.
4. Membagi data 70:30 secara terstratifikasi dengan `random_state=42`:

| Bagian | Baris | Label 1 | Label 0 |
|---|---|---|---|
| Latih | 136 | 89 | 47 |
| Uji | 59 | 38 | 21 |

## Keputusan penting
- **Kolom `status` tidak dipakai** karena bocor ke label (lihat catatan leakage Oda di Sprint 3).
- **`jumlah_ulasan` di-log** karena sangat miring (median 357, maksimum 13.731).
- **Normalisasi tidak dilakukan di sini.** Scaler hanya boleh dipelajari dari data latih agar data uji tidak bocor ke latihan. Normalisasi dikerjakan di pipeline model (Fase 2).

Penjelasan lengkap tiap kolom dan keputusan ada di [`data/kamus_fitur.md`](data/kamus_fitur.md).

## Isi folder bagian ini

| Berkas | Keterangan |
|---|---|
| `notebooks/m3_fase1_siapkan_data_roro.ipynb` | Notebook Colab beserta output (jumlah baris, sebaran label, ukuran latih/uji) |
| `data/dataset_knn.csv` | Seluruh data dengan kolom yang dipakai model |
| `data/train.csv` | Data latih (136 baris) |
| `data/test.csv` | Data uji (59 baris) |
| `data/kamus_fitur.md` | Kamus fitur dan alasan preprocessing |

## Cara mengulang
Buka notebook di Google Colab, pilih *Runtime > Run all*, lalu unggah `destinasi_bersih.csv` saat diminta. Hasil identik karena `random_state` dikunci.

## Catatan
Data **sintetis** (label dari aturan kualitas ditambah sekitar 8% noise), sehingga hasil model nantinya membuktikan metode, bukan kualitas rekomendasi nyata. Data uji hanya 59 baris, jadi metrik perlu dibaca dengan hati-hati.

## Berikutnya
- **Fase 2 (Linda):** model k-NN, confusion matrix, 4 metrik, perbandingan nilai k.
- **Fase 3 (Roro):** aturan skor menjadi tampilan pencarian dan contoh hasil pencarian dengan paket wisata.
