# Ringkasan Evaluasi Model Skor Risiko Transaksi — Squad 5

## 1. Perbandingan 3 Konfigurasi Model
Validasi silang 5-lipat (*Stratified 5-Fold CV*) dijalankan pada `data/train.csv` (210 transaksi), lalu evaluasi akhir dilakukan pada `data/test.csv` (90 transaksi).

| Konfigurasi | Akurasi Latih | Akurasi CV-5 | F1 CV-5 | Akurasi Uji | Presisi Uji | Recall Uji | F1 Uji | ROC-AUC | TN | FP | FN | TP |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Logistic Regression (`C=1.0, balanced`) | 0,9429 | 0,9286 | 0,8605 | 0,9000 | 0,7500 | 0,8571 | 0,8000 | 0,9331 | 63 | 6 | 3 | 18 |
| **Random Forest (`n=100, depth=6, balanced`)** | 0,9905 | **0,9429** | **0,8764** | **0,9333** | 0,8571 | **0,8571** | **0,8571** | 0,9148 | 66 | 3 | 3 | 18 |
| k-NN (`k=5, distance, scaled`) | 1,0000 | 0,9333 | 0,8568 | 0,9333 | 0,9412 | 0,7619 | 0,8421 | 0,9244 | 68 | 1 | 5 | 16 |

## 2. Alasan Pemilihan Random Forest
- **Kinerja CV-5 Terbaik:** Random Forest unggul di *F1 CV-5* (`0,8764`) dan *Akurasi CV-5* (`0,9429`), menunjukkan generalisasi paling stabil.
- **Keseimbangan FP dan FN:** Pada data uji, Random Forest menghasilkan `FP = 3` dan `FN = 3`. Bandingkan dengan k-NN yang memiliki `FN = 5` (terlalu banyak fraud lolos ke escrow) dan Logistic Regression yang memiliki `FP = 6` (terlalu banyak pelanggan sah terhambat).
- **Bebas Ketergantungan Skala:** Random Forest menangkap interaksi non-linear antar fitur (misalnya kombinasi `ip_location_mismatch` + `is_new_device` + `log_gross_amount` tinggi pada jam dini hari).

## 3. Penetapan Ambang Skor untuk Review Manual
Berdasarkan kurva trade-off pada `docs/analisis_threshold_risiko.png`:
- `< 0,35` (**AUTO_APPROVE**): 67 transaksi uji masuk zona ini dengan tingkat transaksi sah **95,5%**.
- `0,35 <= skor < 0,70` (**MANUAL_REVIEW**): hanya 7 transaksi uji (7,8% dari total volume) yang masuk antrean review manual — beban kerja tim operasional tetap ringan, namun berhasil menangkap zona abu-abu (57,1% di antaranya benar-benar fraud).
- `>= 0,70` (**AUTO_REJECT**): 16 transaksi uji dengan tingkat kepastian fraud **87,5%**.
