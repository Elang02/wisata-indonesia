# Evaluasi k-NN — Sprint 4 · Fase 2 (Linda)

Data uji: 59 baris. Normalisasi di dalam pipeline. k dipilih dari validasi silang 5-lipat pada data latih.

|   k |   akurasi_latih |   akurasi_cv |   akurasi_uji |   presisi |   recall |    f1 |
|----:|----------------:|-------------:|--------------:|----------:|---------:|------:|
|   1 |           1     |        0.705 |         0.729 |     0.739 |    0.895 | 0.81  |
|   3 |           0.831 |        0.764 |         0.746 |     0.767 |    0.868 | 0.815 |
|   9 |           0.794 |        0.743 |         0.746 |     0.756 |    0.895 | 0.819 |
|  15 |           0.779 |        0.706 |         0.712 |     0.733 |    0.868 | 0.795 |

**k terbaik: 3.** Akurasi uji 0.746, presisi 0.767, recall 0.868, F1 0.815.
Confusion matrix k=3: TN=11, FP=10, FN=5, TP=33.

Catatan: data sintetis dan data uji hanya 59 baris (satu kesalahan = sekitar 1,7 poin akurasi),
jadi perbedaan antar-k yang kecil tidak boleh dianggap bermakna.
