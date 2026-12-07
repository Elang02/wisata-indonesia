# Upload 1 (Fase 1) — Persiapan Data & Preprocessing Transaksi Payment/Escrow

**Squad 5 · Infra, Payment & AI** · **Issue #20**  
**Bagian:** Upload 1 (Orang 1 — Data, Preprocessing & Stratified Split)

## Berkas pada Upload 1
| Berkas | Keterangan |
|---|---|
| `notebooks/m3_fase1_siapkan_data.ipynb` | Notebook pembersihan data, *feature engineering*, dan stratified split |
| `data/dataset_transaksi_raw.csv` | 300 transaksi mentah Midtrans/Xendit + Escrow (termasuk 5 missing values) |
| `data/dataset_transaksi_clean.csv` | 300 transaksi bersih dengan 9 fitur siap latih |
| `data/train.csv` | 210 baris data latih (50 fraud, 160 sah) |
| `data/test.csv` | 90 baris data uji (21 fraud, 69 sah) |
| `data/kamus_fitur.md` | Kamus kolom & dokumentasi preprocessing |

## Keterhubungan ke Upload 2 (Fase 2)
Berkas `data/train.csv` dan `data/test.csv` dari Upload 1 ini **dibaca langsung** oleh `notebooks/m3_fase2_model_evaluasi_threshold.ipynb` pada Upload 2 tanpa membagi ulang data (`random_state=42` dikunci).
