# Sprint 4 — Model k-NN & Evaluasi (Linda)

**Issue #16** · Integrasi paket wisata ke pencarian direktori · **M3** (Model & Evaluasi)
Penulis: Linda Wati Purba · Squad 1 (Direktori Wisata, GIS & Crowdsourcing)

## Tujuan

Membangun model k-NN yang menilai kelayakan sebuah destinasi untuk direkomendasikan di kolom pencarian
(fitur: rating × kunjungan × harga; kunjungan diwakili `jumlah_ulasan` yang di-log karena data kunjungan per destinasi tidak ada,
lihat `data/kamus_fitur.md`), lalu mengevaluasinya dengan confusion matrix, 4 metrik, dan perbandingan nilai k.
Data latih/uji berasal dari Fase 1 (Roro) dan **tidak di-split ulang**.

## Yang dikerjakan (Fase 2)

1. Memuat `train.csv` (136) dan `test.csv` (59) dari Fase 1.
2. Pipeline: `StandardScaler` → `KNeighborsClassifier`. Scaler berada di dalam pipeline, jadi hanya belajar dari data latih.
   - Parameter: jarak Euclidean (default scikit-learn: Minkowski dengan p = 2), bobot tetangga seragam (`weights='uniform'`), k dicoba pada {1, 3, 9, 15}. Validasi silang: `StratifiedKFold` 5-lipat (`shuffle=True`, `random_state=42`).
3. Membandingkan k = 1, 3, 9, 15. k dipilih dengan validasi silang 5-lipat pada data latih, bukan dari data uji.
4. Menghitung akurasi, presisi, recall, F1, dan confusion matrix pada data uji.
5. Membandingkan dengan dan tanpa normalisasi, serta membuat kurva overfitting.
6. Menyimpan skor kelayakan semua destinasi (`skor_semua.csv`) sebagai bahan Fase 3 (Roro).

## Hasil (data uji 59 baris)

| k     | Akurasi latih | Akurasi CV | Akurasi uji | Presisi | Recall | F1    |
| ----- | ------------- | ---------- | ----------- | ------- | ------ | ----- |
| 1     | 1,000         | 0,705      | 0,729       | 0,739   | 0,895  | 0,810 |
| **3** | 0,831         | **0,764**  | 0,746       | 0,767   | 0,868  | 0,815 |
| 9     | 0,794         | 0,743      | 0,746       | 0,756   | 0,895  | 0,819 |
| 15    | 0,779         | 0,706      | 0,712       | 0,733   | 0,868  | 0,795 |

- **k terbaik = 3** (akurasi validasi silang tertinggi). Confusion matrix k=3: TN=11, FP=10, FN=5, TP=33.
- k=1 menghafal data latih (akurasi latih 1,000) tetapi turun di validasi silang, tanda overfitting.
- Normalisasi berpengaruh: akurasi uji k=3 adalah 0,746 dengan normalisasi dan 0,712 tanpa normalisasi,
  karena `harga_tiket` (rupiah) mendominasi jarak jika skalanya tidak disamakan.

## Catatan dan keterbatasan

- Data **sintetis** (label dari aturan kualitas + sekitar 8% noise): hasil membuktikan metode, bukan kualitas rekomendasi nyata.
- Data uji hanya 59 baris; satu kesalahan = sekitar 1,7 poin akurasi. Selisih kecil antar-k (misalnya k=3 vs k=9) tidak bermakna.
- Pada `skor_semua.csv`, skor baris berlabel `latih` bersifat _in-sample_ (titik itu ikut menjadi tetangga dirinya sendiri),
  jadi cenderung terlalu optimistis. Untuk menilai model, gunakan baris `uji`.
- Model mendeteksi pola yang mirip aturan pembentuk label, sehingga lebih tepat disebut "penilai kelayakan" daripada rekomendasi personal.

## Isi folder bagian ini

| Berkas                                     | Keterangan                                  |
| ------------------------------------------ | ------------------------------------------- |
| `notebooks/m3_fase2_model_knn_linda.ipynb` | Notebook beserta output                     |
| `docs/hasil_evaluasi.csv`                  | Tabel perbandingan k                        |
| `docs/evaluasi.md`                         | Ringkasan evaluasi                          |
| `docs/confusion_matrix_semua_k.png`        | Confusion matrix k = 1, 3, 9, 15            |
| `docs/kurva_overfitting.png`               | Akurasi latih vs validasi silang terhadap k |
| `data/skor_semua.csv`                      | Skor kelayakan 195 destinasi (Fase 3 dan 4) |

## Cara mengulang

Buka notebook di Google Colab, pilih _Runtime > Run all_, lalu unggah `train.csv` dan `test.csv` saat diminta.
`random_state` dikunci sehingga hasilnya identik.

## Berikutnya

**Fase 3 (Roro):** mengubah skor menjadi aturan tampilan pencarian dan contoh hasil pencarian (dari data latih dan data uji).

**Fase 4 (Roro):** kode pencarian destinasi yang menggabungkan paket wisata (Squad 3) dan skor ini, di `integrasi/`.
`skor_semua.csv` dimuat ke tabel `destination_rekomendasi` lewat `npm run muat-skor`; ambang tampilan dibaca dari `docs/aturan_skor.json`.
