# Upload 2 (Fase 2) — Pelatihan Model, Evaluasi & Ambang Review Manual

**Squad 5 · Infra, Payment & AI** · **Issue #20**  
**Bagian:** Upload 2 (Orang 2 — Model Skor Risiko, Confusion Matrix, 4 Metrik & Threshold Escrow)

## Keterhubungan dari Upload 1 (Fase 1)
Notebook `notebooks/m3_fase2_model_evaluasi_threshold.ipynb` mengonsumsi langsung `data/train.csv` (210 baris) dan `data/test.csv` (90 baris) hasil Upload 1.

## Berkas pada Upload 2
| Berkas | Keterangan |
|---|---|
| `notebooks/m3_fase2_model_evaluasi_threshold.ipynb` | Pelatihan 3 konfigurasi model, evaluasi CV5 & data uji, serta analisis threshold |
| `data/skor_risiko_semua.csv` | Skor risiko (`risk_score`) dan keputusan escrow untuk seluruh 300 transaksi |
| `docs/hasil_evaluasi.csv` | Tabel metrik lengkap 3 konfigurasi model |
| `docs/hasil_analisis_threshold.csv` | Tabel trade-off Precision, Recall, F1 pada berbagai ambang skor |
| `docs/confusion_matrix_perbandingan.png` | Visualisasi Confusion Matrix 3 konfigurasi pada data uji |
| `docs/analisis_threshold_risiko.png` | Kurva Precision/Recall/F1 dan penetapan 3 zona risiko |
| `docs/aturan_ambang_risiko.json` | Konfigurasi ambang skor siap pakai untuk webhook `/api/v1/payments/webhook` |
| `docs/contoh_keputusan_escrow.json` | Contoh 9 transaksi data uji (3 per zona) lengkap dengan skor & keputusan |
| `docs/evaluasi.md` | Ringkasan hasil evaluasi dan alasan pemilihan model |
| `docs/komentar_issue_20.md` | Teks siap tempel sebagai komentar pada GitHub Issue #20 |
