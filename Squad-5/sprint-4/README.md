# Sprint 4 · Squad 5 — Model Skor Risiko Transaksi (Fraud vs Sah) Payment & Escrow

**Issue #20** · Payment gateway (Midtrans/Xendit) & escrow ledger · **M3** (Model & Evaluasi)  
**Squad 5 (Core Infrastructure, Escrow Payment & AI)** · Lead: George Blaciano Kunemara Putra

## Tujuan
Membangun dan mengevaluasi model **skor risiko transaksi (fraud vs sah)** untuk transaksi Midtrans/Xendit yang masuk ke Escrow Ledger NusantaraGo, membandingkan ≥2 konfigurasi model dengan Confusion Matrix & 4 metrik utama, serta menetapkan **ambang skor (threshold) untuk review manual**.

## Pembagian Kerja (2 Upload Saling Terhubung)
- **Upload 1 (Fase 1 — Data & Preprocessing):** `README-orang1.md` — menyiapkan dataset transaksi, pembersihan, *feature engineering*, dan stratified split (`train.csv` & `test.csv`).
- **Upload 2 (Fase 2 — Model, Evaluasi & Threshold):** `README-orang2.md` — melatih 3 konfigurasi model pada `train.csv`, mengevaluasi pada `test.csv`, menghasilkan Confusion Matrix & grafik threshold, serta merumuskan `aturan_ambang_risiko.json` dan `komentar_issue_20.md`.

## Ringkasan Hasil Perbandingan Konfigurasi (Data Uji, n = 90)

| Konfigurasi Model | Akurasi Latih | F1 CV-5 | Akurasi Uji | Presisi | Recall | F1-Score | ROC-AUC |
|---|---|---|---|---|---|---|---|
| A. Logistic Regression (`C=1.0, balanced`) | 0,9429 | 0,8605 | 0,9000 | 0,7500 | 0,8571 | 0,8000 | 0,9331 |
| **B. Random Forest (`n=100, depth=6, balanced`)** | 0,9905 | **0,8764** | **0,9333** | 0,8571 | **0,8571** | **0,8571** | 0,9148 |
| C. k-NN (`k=5, distance, scaled`) | 1,0000 | 0,8568 | 0,9333 | 0,9412 | 0,7619 | 0,8421 | 0,9244 |

**Model terpilih:** **Random Forest (`n_estimators=100, max_depth=6, class_weight='balanced'`)** karena meraih F1 validasi silang 5-lipat tertinggi (`0,8764`) dan keseimbangan terbaik pada data uji (`Akurasi 0,9333`, `Presisi 0,8571`, `Recall 0,8571`, `F1 0,8571`; `TN=66, FP=3, FN=3, TP=18`).

## Aturan Ambang Skor Risiko (`docs/aturan_ambang_risiko.json`)

| Zona | Ambang Skor | Status Escrow | Bukti Data Uji (n = 90) |
|---|---|---|---|
| **AUTO_APPROVE** | `< 0,35` | `held` (lanjut e-tiket) | n = 67 · 95,5% aktual sah (3 fraud lolos) |
| **MANUAL_REVIEW** | `0,35 – 0,69` | `held_review` (antre tim risk) | n = 7 · 57,1% aktual fraud (zona abu-abu) |
| **AUTO_REJECT** | `≥ 0,70` | `blocked` (tolak & flag) | n = 16 · 87,5% aktual fraud |
