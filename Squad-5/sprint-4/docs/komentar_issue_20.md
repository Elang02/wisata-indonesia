## Sprint 4 · M3 — Model Skor Risiko Transaksi (Fraud vs Sah) Payment & Escrow (Squad 5)

**Ringkasan:** Model skor risiko transaksi dibangun untuk menyaring transaksi Midtrans/Xendit sebelum dana dicatat ke `escrow_ledgers` (`#20`). Dataset: 300 transaksi sintetis (9 fitur: `log_gross_amount`, `account_age_days`, `tx_freq_24h`, `is_new_device`, `ip_location_mismatch`, `failed_attempts_1h`, `pax_count`, `is_late_night`, `is_credit_card`), dibagi secara terstratifikasi 210 latih : 90 uji (`random_state=42`). Kelas positif (`1`) = transaksi **Fraud**.

### 1. Perbandingan 3 Konfigurasi Model

| Konfigurasi Model | Akurasi Latih | Akurasi CV-5 | F1 CV-5 | Akurasi Uji | Presisi Uji | Recall Uji | F1 Uji | ROC-AUC |
|---|---|---|---|---|---|---|---|---|
| A. Logistic Regression (`C=1.0, balanced`) | 0,9429 | 0,9286 | 0,8605 | 0,9000 | 0,7500 | 0,8571 | 0,8000 | 0,9331 |
| **B. Random Forest (`n=100, depth=6, balanced`)** | 0,9905 | **0,9429** | **0,8764** | **0,9333** | 0,8571 | **0,8571** | **0,8571** | 0,9148 |
| C. k-NN (`k=5, distance, scaled`) | 1,0000 | 0,9333 | 0,8568 | 0,9333 | 0,9412 | 0,7619 | 0,8421 | 0,9244 |

*Validasi silang 5-lipat dihitung pada data latih (210 baris); 4 metrik evaluasi dihitung pada data uji (90 baris).*

### 2. Konfigurasi Terpilih: Random Forest (`n_estimators=100, max_depth=6, class_weight='balanced'`)
Dipilih karena meraih **F1 CV-5 tertinggi (0,8764)** dan **F1 uji tertinggi (0,8571)** sekaligus menghindari kelemahan k-NN (`Recall = 0,7619`, 5 fraud lolos) maupun Logistic Regression (`Presisi = 0,7500`, 6 transaksi sah salah diblokir).

### 3. Confusion Matrix Model Terpilih (Data Uji, n = 90, threshold = 0,50)

| | Prediksi: Sah (0) | Prediksi: Fraud (1) |
|---|---|---|
| **Aktual: Sah (0)** | **66 (TN)** | **3 (FP)** |
| **Aktual: Fraud (1)** | **3 (FN)** | **18 (TP)** |

- **Akurasi:** `0,9333` (93,33%)
- **Presisi:** `0,8571` (85,71%)
- **Recall:** `0,8571` (85,71%)
- **F1-Score:** `0,8571` (85,71%)

### 4. Analisis Kesalahan (FN vs FP) & Penetapan Ambang Review Manual
Pada sistem payment/escrow, **FN (fraud lolos)** jauh lebih mahal karena menimbulkan risiko *chargeback* dan pencairan dana escrow ke pihak tidak sah, sedangkan **FP (transaksi sah tertolak)** merusak konversi wisatawan. Oleh karena itu, sistem tidak hanya memakai satu ambang biner `0,50`, melainkan **3 zona keputusan** (`docs/aturan_ambang_risiko.json`):

| ID | Ambang Skor | Keputusan | Status Escrow | Bukti pada Data Uji (n = 90) |
|---|---|---|---|---|
| **R1** | `< 0,35` | `AUTO_APPROVE` | `held` (terbit e-tiket) | n = 67 · 64 sah (95,5%), 3 fraud |
| **R2** | `0,35 – 0,69` | `MANUAL_REVIEW` | `held_review` (cek tim risk) | n = 7 (7,8% volume) · 4 fraud (57,1%), 3 sah |
| **R3** | `≥ 0,70` | `AUTO_REJECT` | `blocked` (tolak & flag) | n = 16 · 14 fraud (87,5%), 2 sah |

Dengan ambang review manual **0,35 – 0,69**, hanya **7,8% transaksi** yang perlu diperiksa manual oleh admin/kurator, sementara 87,5% transaksi berisiko ekstrem (`≥ 0,70`) langsung diblokir otomatis.

### 5. Berkas (`Squad-5/sprint-4/`)
- **Upload 1 (Fase 1 — Data & Preprocessing):** `notebooks/m3_fase1_siapkan_data.ipynb`, `data/dataset_transaksi_raw.csv`, `data/dataset_transaksi_clean.csv`, `data/train.csv`, `data/test.csv`, `data/kamus_fitur.md`, `README-orang1.md`
- **Upload 2 (Fase 2 — Model, Evaluasi & Threshold):** `notebooks/m3_fase2_model_evaluasi_threshold.ipynb`, `data/skor_risiko_semua.csv`, `docs/hasil_evaluasi.csv`, `docs/hasil_analisis_threshold.csv`, `docs/confusion_matrix_perbandingan.png`, `docs/analisis_threshold_risiko.png`, `docs/aturan_ambang_risiko.json`, `docs/contoh_keputusan_escrow.json`, `docs/evaluasi.md`, `docs/komentar_issue_20.md`, `README.md`, `README-orang2.md`
