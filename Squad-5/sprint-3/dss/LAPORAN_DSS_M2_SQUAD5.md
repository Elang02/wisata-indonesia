# 📊 Laporan DSS M2 (Data & Mining) — Squad 5
**Proyek:** Ekosistem Super-App Pariwisata Nasional Indonesia (NusantaraGo)  
**Sprint / Milestone:** Sprint 3 (Issue #15)  
**Squad:** Squad 5 — Core Infrastructure, Escrow Payment & AI Smart Services  
**Lead:** George Blaciano Kunemara Putra  
**Fokus Kasus Keputusan:** Pola Scan Valid vs Gagal (Jam, Gerbang, Perangkat) → Dasar Aturan Validasi QR & Deteksi Kecurangan Tiket

---

## 📁 1. Informasi Dataset Log Pemindaian Tiket
* **Nama File:** `dataset_log_pemindaian_tiket.csv`
* **Jumlah Baris:** 120 entri log (memenuhi kriteria $\ge 100$)
* **Lokasi File:** `Squad-5/sprint-3/dss/dataset_log_pemindaian_tiket.csv`
* **Target Keputusan (Label):** `hasil_scan` (`VALID` vs `GAGAL`)

### Kamus Kolom (Data Dictionary)

| No | Nama Kolom | Tipe Data | Nilai / Kategori | Keterangan |
|---|---|---|---|---|
| 1 | `scan_id` | String | `SCN-001` s.d. `SCN-120` | ID unik tiap pemindaian |
| 2 | `ticket_id` | String | `TKT-xxx` | Nomor referensi e-tiket |
| 3 | `destination_id` | String | `DEST-BOROBUDUR`, `DEST-BROMO`, `DEST-KELIMUTU`, `DEST-TOBA` | Lokasi wisata tujuan |
| 4 | `jam_scan` | String | Format `HH:MM` | Waktu aktual pemindaian |
| 5 | `kategori_waktu` | String | `Pagi`, `Siang_Sore`, `Malam_Tutup` | Segmentasi waktu operasional |
| 6 | `gerbang` | String | `Gerbang_Utama`, `Gerbang_Timur`, `Gerbang_Barat`, `Gerbang_VIP` | Pintu masuk scanner |
| 7 | `tipe_perangkat` | String | `Handheld_Scanner`, `Turnstile_Gate`, `Mobile_Petugas`, `Aplikasi_Tidak_Dikenal` | Jenis alat pemindai |
| 8 | `validitas_hmac` | String | `VALID`, `INVALID` | Hasil verifikasi kriptografi HMAC-SHA256 |
| 9 | `status_tiket_db` | String | `ACTIVE`, `USED`, `EXPIRED`, `NOT_FOUND` | Status tiket di database sebelum scan |
| 10 | `kesesuaian_lokasi` | String | `SESUAI`, `SALAH_LOKASI` | Kecocokan gerbang dengan destinasi tiket |
| 11 | `interval_scan` | String | `Cepat_Kurang_1_mnt`, `Normal_1_sd_60_mnt`, `Pertama_Hari_Ini` | Jarak waktu dari scan sebelumnya |
| 12 | `hasil_scan` | String | `VALID`, `GAGAL` | **Label Kelas Target** |
| 13 | `keterangan` | String | `NONE`, `TAMPERED_HMAC`, `ALREADY_USED`, `EXPIRED_DATE`, `WRONG_GATE`, `DEVICE_UNAUTHORIZED` | Detail status / alasan penolakan |

### Langkah Pembersihan Data (Data Cleaning)
1. **Handling Missing Value:** Memastikan tidak ada nilai `null` atau `NaN` pada kolom identifikasi krusial (`validitas_hmac`, `status_tiket_db`, dan `kesesuaian_lokasi`).
2. **Kategorisasi Jam:** Mengonversi jam mentah (`HH:MM`) menjadi fitur diskret (`Pagi`: 06.00–11.59, `Siang_Sore`: 12.00–17.59, `Malam_Tutup`: 18.00–05.59).
3. **Normalisasi Status:** Memetakan status string agar seragam huruf kapital sesuai standar API backend.

---

## 🧮 2. Perhitungan Entropy & Information Gain (Seleksi Atribut M2)

### Perhitungan Entropy Total Dataset $H(S)$
* Total Data ($S$) = 120 entri
* Jumlah `VALID` = 70 ($p_1 = \frac{70}{120} \approx 0.5833$)
* Jumlah `GAGAL` = 50 ($p_2 = \frac{50}{120} \approx 0.4167$)

$$H(S) = - (0.5833 \log_2 0.5833 + 0.4167 \log_2 0.4167) = \mathbf{0.9799}$$

### Tabel Peringkat Information Gain per Atribut

$$Gain(S, A) = H(S) - \sum_{v \in Values(A)} \frac{|S_v|}{|S|} H(S_v)$$

| Peringkat | Atribut | Entropy Kondisional $H(S, A)$ | Information Gain | Keterangan Signifikansi |
|:---:|---|:---:|:---:|---|
| **1** | `status_tiket_db` | 0.5910 | **0.3889** | **Tertinggi (Kondisi Utama KB)** |
| **2** | `interval_scan` | 0.5951 | **0.3848** | **Indikator Serangan Screenshot / Duplikat** |
| **3** | `kesesuaian_lokasi`| 0.7628 | **0.2171** | **Filter Geospasial Gerbang Masuk** |
| **4** | `validitas_hmac` | 0.8166 | **0.1633** | **Filter Kriptografi Anti-Tampering** |
| **5** | `kategori_waktu` | 0.8338 | **0.1461** | Anomali Jam Operasional Objek Wisata |
| **6** | `tipe_perangkat` | 0.8555 | **0.1244** | Otoritas Perangkat Scanner Gerbang |
| **7** | `gerbang` | 0.8661 | **0.1137** | Titik Pintu Masuk Fisik |

---

## 🧩 3. Analisis Segmen Kluster (Pola Pemindaian & Kecurangan)

Berdasarkan hasil mining terhadap 120 entri log, pola pemindaian terbagi menjadi **4 kluster segmen**:

### 🟢 Kluster 1: Normal Visitor Check-in (Pola Sah)
* **Proporsi:** 70 data (**58.3%**)
* **Karakteristik:** Terjadi pada jam buka (`Pagi` & `Siang_Sore`), dipindai menggunakan alat resmi (`Turnstile_Gate`, `Handheld_Scanner`), `validitas_hmac = VALID`, `status_tiket_db = ACTIVE`, dan gerbang sesuai destinasi.
* **Hasil:** `VALID` (Akses diberikan / `ACCESS_GRANTED`).

### 🔴 Kluster 2: Replay / Screenshot Sharing Fraud (Kecurangan Tiket Ganda)
* **Proporsi:** 16 data (**13.3%**)
* **Karakteristik:** `validitas_hmac` tetap bernilai `VALID` (karena QR berasal dari tiket asli), namun `status_tiket_db = USED` dan `interval_scan = Cepat_Kurang_1_mnt`.
* **Interpretasi:** Upaya pengunjung membagikan tangkapan layar (screenshot) QR ke teman/rombongan untuk masuk bersamaan dalam hitungan detik.
* **Hasil:** `GAGAL` (`ALREADY_USED`).

### 🟡 Kluster 3: Forged / Tampered Ticket (Pemalsuan Signature QR)
* **Proporsi:** 17 data (**14.2%**)
* **Karakteristik:** `validitas_hmac = INVALID` (14 entri) atau perangkat tidak dikenal/di luar jam (3 entri). Dominan terjadi pada `Malam_Tutup` (12 entri) dan menggunakan `Aplikasi_Tidak_Dikenal` (8 entri).
* **Interpretasi:** Percobaan peretasan/modifikasi isi payload QR (mengubah tanggal, kuota, atau nama) atau scan di luar jam gerbang.
* **Hasil:** `GAGAL` (`TAMPERED_HMAC` / `DEVICE_UNAUTHORIZED`).

### 🔵 Kluster 4: Misdirection / Human Error (Salah Gerbang & Expired)
* **Proporsi:** 17 data (**14.2%**)
* **Karakteristik:** `validitas_hmac = VALID` dan perangkat resmi, namun `kesesuaian_lokasi = SALAH_LOKASI` (10 entri) atau tanggal kunjungan sudah lewat `status_tiket_db = EXPIRED` (7 entri).
* **Interpretasi:** Kesalahan manusia murni (wisatawan salah mengantre gerbang atau salah membaca tanggal tiket), bukan penipuan terencana.
* **Hasil:** `GAGAL` (`WRONG_GATE` / `EXPIRED_DATE`).

---

## 💡 4. Tiga (3) Temuan Utama (Key Insights)

1. **Temuan 1 (Ancaman Utama adalah Replay Screenshot, Bukan Pembobolan Kriptografi):**  
   Atribut `status_tiket_db` dan `interval_scan` memiliki nilai Information Gain tertinggi ($IG > 0.38$). Hal ini membuktikan bahwa penipuan tiket paling lazim di lapangan adalah **pemakaian berulang tiket yang sama (screenshot sharing)**, bukan pemalsuan algoritma HMAC. Sistem *single-use flag* atomik dan pencatatan riwayat `scannedAt` adalah benteng terpenting.
2. **Temuan 2 (Korelasi Kuat antara QR Palsu dengan Jam Tutup & Perangkat Tak Dikenal):**  
   Sebesar **70.5%** dari percobaan scan dengan HMAC palsu atau tidak sah terjadi pada kategori `Malam_Tutup` dan berasal dari `Aplikasi_Tidak_Dikenal`. Ini mengindikasikan bahwa percobaan rekayasa tiket biasanya diuji coba di luar jam operasional resmi.
3. **Temuan 3 (14.2% Kegagalan Scan Murni Akibat Salah Paham Pengunjung):**  
   Tidak semua scan gagal adalah kejahatan; sebanyak 14.2% kasus adalah turis yang tersesat di gerbang yang salah (misal: memegang tiket Danau Kelimutu namun mengantre di gerbang Bromo) atau tiketnya kadaluwarsa. Oleh karena itu, UX pada aplikasi scanner harus menampilkan pesan pemandu lokasi yang informatif, bukan pesan error yang menuduh.

---

## 📜 5. Rekomendasi Kondisi Aturan KB Squad 5 (Konsisten dengan M1)

Atribut terkuat dari hasil Data Mining M2 diintegrasikan ke Knowledge Base (KB) validasi:

* **Aturan R1 (Deteksi QR Palsu):**  
  `IF validitas_hmac == 'INVALID' THEN AKSI = 'TOLAK_PALSU'`
* **Aturan R2 (Deteksi Replay Fraud Tiket Ganda):**  
  `IF validitas_hmac == 'VALID' AND status_tiket_db == 'USED' THEN AKSI = 'TOLAK_DUPLIKAT'`
* **Aturan R3 (Deteksi Tiket Hangus):**  
  `IF validitas_hmac == 'VALID' AND status_tiket_db == 'EXPIRED' THEN AKSI = 'TOLAK_KADALUWARSA'`
* **Aturan R4 (Deteksi Salah Gerbang):**  
  `IF validitas_hmac == 'VALID' AND kesesuaian_lokasi == 'SALAH_LOKASI' THEN AKSI = 'ARAHKAN_GERBANG'`
* **Aturan R5 (Akses Resmi / Pintu Terbuka):**  
  `IF validitas_hmac == 'VALID' AND status_tiket_db == 'ACTIVE' AND kesesuaian_lokasi == 'SESUAI' THEN AKSI = 'IZINKAN_MASUK_VALID'`
