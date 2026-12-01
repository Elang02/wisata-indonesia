# Sprint 4 · Squad 1 — Model k-NN Rekomendasi Destinasi dan Paket Wisata

**Issue #16** · Integrasi paket wisata ke pencarian direktori · **M3** (Model & Evaluasi)
Squad 1 (Direktori Wisata, GIS & Crowdsourcing) · Penulis: Linda Wati Purba dan Raden Roro Anindya Anggitoputri

## Tujuan
Membangun model k-NN yang menilai apakah sebuah destinasi layak direkomendasikan di kolom pencarian direktori
(fitur: rating × kunjungan × harga), mengevaluasinya (confusion matrix, 4 metrik, perbandingan nilai k),
lalu mengubah skor model menjadi aturan tampilan pencarian yang memuat paket wisata.

Pembagian kerja: **Fase 1** (data) dan **Fase 3** (aturan skor, contoh pencarian) oleh Roro;
**Fase 2** (model dan evaluasi) oleh Linda. Rincian tiap bagian ada di `README-roro.md` dan `README-linda.md`.

## Struktur folder

| Berkas | Fase | Keterangan |
|---|---|---|
| `notebooks/m3_fase1_siapkan_data_roro.ipynb` | 1 | Menyiapkan data latih dan uji |
| `data/dataset_knn.csv`, `train.csv`, `test.csv` | 1 | Data bersih (195), latih (136), uji (59) |
| `data/kamus_fitur.md` | 1 | Kamus kolom dan alasan preprocessing |
| `notebooks/m3_fase2_model_knn_linda.ipynb` | 2 | Model k-NN dan evaluasi |
| `docs/hasil_evaluasi.csv`, `docs/evaluasi.md` | 2 | Tabel perbandingan k dan ringkasan |
| `docs/confusion_matrix_semua_k.png`, `docs/kurva_overfitting.png` | 2 | Grafik evaluasi |
| `data/skor_semua.csv` | 2 | Skor kelayakan 195 destinasi (masukan Fase 3) |
| `notebooks/m3_fase3_aturan_pencarian_roro.ipynb` | 3 | Aturan skor dan contoh pencarian |
| `docs/aturan_skor.json`, `docs/contoh_hasil_pencarian.json` | 3 | Aturan tampilan dan contoh hasil (paket dummy) |
| `docs/komentar_issue_16.md` | - | Ringkasan untuk komentar di Issue #16 |

## Cara menjalankan (tiga notebook, berurutan, di Google Colab)

Untuk tiap notebook: *File → Upload notebook*, lalu *Runtime → Run all*, dan unggah berkas masukan saat diminta.

| Urutan | Notebook | Berkas masukan | Hasil |
|---|---|---|---|
| 1 | Fase 1 | `Squad-1/sprint-3/destinasi_bersih.csv` | `hasil_fase1.zip` (data latih, uji, dataset) |
| 2 | Fase 2 | `train.csv` dan `test.csv` | `hasil_fase2.zip` (evaluasi, grafik, `skor_semua.csv`) |
| 3 | Fase 3 | `skor_semua.csv` | `hasil_fase3.zip` (aturan skor, contoh pencarian) |

`random_state=42` dikunci di semua tahap, sehingga hasilnya identik saat diulang.
Jangan membagi ulang data latih dan uji di Fase 2.

## Hasil utama

**Data:** 195 destinasi sintetis (label 1 = layak: 127, label 0 = belum: 68), dibagi 136 latih dan 59 uji secara terstratifikasi.

**Perbandingan nilai k** (normalisasi di dalam pipeline; k dipilih dengan validasi silang 5-lipat pada data latih):

| k | Akurasi latih | Akurasi CV | Akurasi uji | Presisi | Recall | F1 |
|---|---|---|---|---|---|---|
| 1 | 1,000 | 0,705 | 0,729 | 0,739 | 0,895 | 0,810 |
| **3** | 0,831 | **0,764** | 0,746 | 0,767 | 0,868 | 0,815 |
| 9 | 0,794 | 0,743 | 0,746 | 0,756 | 0,895 | 0,819 |
| 15 | 0,779 | 0,706 | 0,712 | 0,733 | 0,868 | 0,795 |

- **k terbaik = 3.** Confusion matrix pada data uji: TN=11, FP=10, FN=5, TP=33.
- k=1 menghafal data latih (akurasi latih 1,000) tetapi turun saat divalidasi: tanda overfitting.
- Normalisasi berpengaruh: akurasi uji k=3 adalah 0,746 dengan normalisasi dan 0,712 tanpa normalisasi.

**Aturan skor → tampilan** (`docs/aturan_skor.json`). Dengan k=3, skor hanya bernilai 0, 0,33, 0,67, atau 1,0.

| ID | Jika skor | Maka | Dasar (data uji) |
|---|---|---|---|
| S1 | ≥ 0,5 | PRIORITAS: tampil di atas dan sertakan paket tur | sekitar 77% benar-benar layak (n = 43) |
| S2 | < 0,5 | TIDAK_DITONJOLKAN: urutkan di bawah, tanpa promosi paket | sekitar 31% benar-benar layak (n = 16) |

## Catatan dan keterbatasan
- Data **sintetis**; label dibangkitkan dari aturan kualitas ditambah sekitar 8% noise. Hasil membuktikan metode, bukan kualitas rekomendasi nyata.
- Data uji hanya 59 baris (satu kesalahan sekitar 1,7 poin akurasi), jadi selisih kecil antar-k atau antar-skor tidak bermakna.
- Skor baris `latih` di `skor_semua.csv` bersifat *in-sample* (titik itu ikut menjadi tetangganya sendiri), jadi terlalu optimistis. Bukti ambang dihitung hanya dari data uji. Pada `contoh_hasil_pencarian.json`, kolom `bagian_data` menandai baris yang berasal dari data latih.
- **Paket wisata pada contoh pencarian adalah dummy**, karena tabel `tour_packages` (Squad 3) belum berisi data.
- Model sebagian "menebak ulang" aturan pembentuk label, jadi lebih tepat disebut penilai kelayakan daripada rekomendasi personal.
