# Kamus Fitur — Dataset Transaksi Payment Gateway & Escrow Ledger (Squad 5)

Dataset terdiri dari **300 transaksi sintetis** NusantaraGo (Midtrans & Xendit) yang dirancang sesuai skema tabel `bookings` dan `escrow_ledgers` pada `docs/dokumen_arsitektur_dan_spesifikasi_teknis_nusantarago.md`.

| Kolom | Tipe | Deskripsi | Peran |
|---|---|---|---|
| `transaction_id` | string | ID unik transaksi (`TRX-NG-0001` s.d. `TRX-NG-0300`) | Identifier |
| `booking_id` | string | Referensi pemesanan (`BKG-2026-xxxx`) | Identifier |
| `payment_gateway` | kategori | Gateway pembayaran (`Midtrans`, `Xendit`) | Metadata |
| `payment_method` | kategori | Metode (`QRIS`, `VA_BCA`, `VA_MANDIRI`, `E_WALLET`, `CREDIT_CARD`) | Metadata |
| `gross_amount_idr` | int | Nilai kotor transaksi (Rp 150.000 – Rp 25.000.000) | Fitur mentah |
| `log_gross_amount` | float | `log1p(gross_amount_idr)` untuk menstabilkan skala nominal | **Fitur model** |
| `account_age_days` | float | Umur akun pembeli dalam hari (imputasi median jika kosong) | **Fitur model** |
| `tx_freq_24h` | int | Jumlah percobaan transaksi akun dalam 24 jam terakhir | **Fitur model** |
| `is_new_device` | biner (0/1) | `1` jika perangkat belum pernah tercatat pada akun | **Fitur model** |
| `ip_location_mismatch` | biner (0/1) | `1` jika geolokasi IP berbeda jauh dengan lokasi kartu/akun | **Fitur model** |
| `failed_attempts_1h` | float | Jumlah gagal bayar dalam 1 jam terakhir (imputasi `0` jika kosong) | **Fitur model** |
| `pax_count` | int | Jumlah peserta/tiket dalam satu pemesanan | **Fitur model** |
| `hour_of_day` | int | Jam transaksi (0–23 WIB) | Fitur mentah |
| `is_late_night` | biner (0/1) | `1` jika transaksi terjadi pukul 23:00–04:00 WIB | **Fitur model** |
| `is_credit_card` | biner (0/1) | `1` jika metode bayar `CREDIT_CARD` (risiko chargeback lebih tinggi) | **Fitur model** |
| `is_fraud` | biner (0/1) | Target label: `0` = Sah (76,3%), `1` = Fraud (23,7%) | **Target** |

## Ringkasan Preprocessing (Fase 1)
1. Penanganan 5 nilai kosong (`account_age_days` -> median; `failed_attempts_1h` -> `0`).
2. Transformasi logaritmik `log_gross_amount` dan ekstraksi fitur biner `is_late_night` serta `is_credit_card`.
3. Pembagian data terstratifikasi 70:30 (`train.csv` = 210 baris, `test.csv` = 90 baris) dengan `random_state=42` agar langsung terhubung ke Fase 2 (Upload 2).
