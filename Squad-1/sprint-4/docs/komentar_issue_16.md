## Sprint 4 · M3 — Model k-NN rekomendasi destinasi/paket serupa (Squad 1)

**Ringkasan:** model k-NN (fitur: rating, log jumlah ulasan sebagai pengganti kunjungan, harga tiket; semuanya distandarkan) menilai apakah sebuah destinasi layak direkomendasikan di pencarian direktori. Data: 195 destinasi sintetis (Sprint 3), dibagi 136 latih : 59 uji (terstratifikasi, `random_state=42`). Kelas positif = layak direkomendasikan. Model dan evaluasi: Linda. Data dan aturan tampilan: Roro.

### 1. Perbandingan nilai k

| k | Akurasi latih | Akurasi validasi silang | Akurasi uji | Presisi | Recall | F1 |
|---|---|---|---|---|---|---|
| 1 | 1,000 | 0,705 | 0,729 | 0,739 | 0,895 | 0,810 |
| **3** | 0,831 | **0,764** | 0,746 | 0,767 | 0,868 | 0,815 |
| 9 | 0,794 | 0,743 | 0,746 | 0,756 | 0,895 | 0,819 |
| 15 | 0,779 | 0,706 | 0,712 | 0,733 | 0,868 | 0,795 |

Akurasi validasi silang dihitung 5-lipatan pada **data latih**. Presisi, recall, dan F1 dihitung pada **data uji**.

### 2. Konfigurasi terpilih: k = 3
k dipilih dari validasi silang pada data latih (akurasi 0,764, tertinggi), **bukan** dari data uji. Di data uji k = 3 dan k = 9 praktis sama (akurasi sama-sama 0,746; F1 0,815 vs 0,819), jadi selisihnya tidak bermakna pada 59 baris. k = 15 terlalu halus (akurasi uji 0,712).

### 3. Confusion matrix k = 3 (data uji, 59 baris)

| | Prediksi: tidak layak | Prediksi: layak |
|---|---|---|
| **Aktual: tidak layak** | 11 (TN) | 10 (FP) |
| **Aktual: layak** | 5 (FN) | 33 (TP) |

Akurasi 0,746 · presisi 0,767 · recall 0,868 · F1 0,815.

### 4. Kesalahan mana yang lebih mahal?
Di k = 3 terdapat **10 salah-rekomendasi (FP)** dan **5 destinasi layak yang terlewat (FN)**.

- **FP lebih mahal untuk wisatawan:** destinasi atau paket yang kurang layak tampil di posisi atas, merusak kepercayaan dan membuang slot hasil yang terbatas.
- **FN menyebabkan peluang terlewat:** destinasi layak tidak ditonjolkan, sehingga penjualan paket terkait berkurang.

Posisi tim: untuk **slot teratas pencarian, FP lebih mahal**, sehingga presisi lebih diprioritaskan.

Temuan tambahan: mengetatkan ambang tidak otomatis menaikkan presisi. Pada k = 3 skor hanya bernilai 0, 1/3, 2/3, atau 1. Jika hanya skor 0,75 ke atas (ketiga tetangga setuju) yang dianggap layak, presisi di data uji **0,750** (tidak naik dari 0,767) sedangkan recall turun dari 0,868 menjadi **0,553**. Ini hanya diagnosis pada data uji, bukan dasar memilih ambang.

### 5. Normalisasi dan overfitting
- Tanpa normalisasi, akurasi uji k = 3 turun dari 0,746 menjadi **0,712**: harga (hingga 158.000) mendominasi jarak dan rating (2,9–5,0) nyaris diabaikan.
- Tanda overfitting: k = 1 menghafal data latih (akurasi latih **1,000**) tetapi akurasi validasi silang hanya **0,705**. Selisih itu menyempit pada k = 3 (0,831 vs 0,764). Lihat `docs/kurva_overfitting.png` (akurasi latih vs validasi silang).
- Pencegahan yang diterapkan: k lebih besar, validasi silang untuk memilih k, scaler hanya dipelajari dari data latih (di dalam pipeline), dan data uji tidak dipakai untuk memilih model.

### 6. Aturan skor → tampilan pencarian
Skor = proporsi dari 3 tetangga terdekat yang berlabel layak. Bukti pada **data uji** (skor data latih bersifat in-sample, optimistis):

| Skor | Jumlah | Benar-benar layak | Persen layak |
|---|---|---|---|
| 0,00 | 3 | 1 | 33% |
| 0,33 | 13 | 4 | 31% |
| 0,67 | 15 | 12 | 80% |
| 1,00 | 28 | 21 | 75% |

Yang terbukti membedakan adalah batas 0,5 (skor ≥ 0,5: 77% layak, n = 43; skor < 0,5: 31% layak, n = 16). Perbedaan skor 1,0 dan 0,67 tidak didukung data, sehingga aturan dibuat dua tingkat:

| ID | Jika skor | Maka | Tampilan |
|---|---|---|---|
| S1 | ≥ 0,5 | PRIORITAS | Tampil di atas (urut skor lalu rating) dan sertakan paket tur terkait |
| S2 | < 0,5 | TIDAK_DITONJOLKAN | Urutkan di bawah, tanpa promosi paket |

Contoh hasil pencarian "Pantai" ada di `docs/contoh_hasil_pencarian.json`. Contoh ini hanya memperlihatkan penerapan aturan pada skor. Penggabungan dengan paket wisata (`package_items.destination_id → tour_packages`, Squad 3) ada di kode `integrasi/`, dengan catatan ketergantungan di `integrasi/README.md`.

### 7. Keterbatasan
- Data **sintetis**; label `terverifikasi` dibangkitkan dari aturan kualitas ditambah sekitar 8% noise, sehingga angka membuktikan metode, bukan kualitas rekomendasi nyata.
- Data uji hanya 59 baris; satu kesalahan mengubah akurasi sekitar 1,7 poin persentase.
- `contoh_data_latih_dan_uji` memakai skor baris latih (in-sample) pada hasil teratas; kolom `bagian_data` menandainya, dan `contoh_data_uji` hanya memakai baris uji.
- Fitur kunjungan diwakili `jumlah_ulasan` karena tidak ada data kunjungan per destinasi (lihat `data/kamus_fitur.md`).
- Tiga fitur sesuai ketentuan dosen; atribut lain yang kuat di analisis Sprint 3 (mis. keberadaan foto) tidak dipakai model ini.

### Berkas (`Squad-1/sprint-4/`)
`notebooks/m3_fase1_siapkan_data_roro.ipynb`, `m3_fase2_model_knn_linda.ipynb`, `m3_fase3_aturan_pencarian_roro.ipynb` · `docs/evaluasi.md`, `hasil_evaluasi.csv`, `confusion_matrix_semua_k.png`, `kurva_overfitting.png`, `aturan_skor.json`, `contoh_hasil_pencarian.json` · `data/skor_semua.csv`.
