### 📋 Laporan Serah Terima DSS M2 (Data & Mining) — Squad 5

**Merujuk:** Issue #15 (QR e-tiket terenkripsi & scanner gerbang)  
**Berkas Terlampir di PR:** `Squad-5/sprint-3/dss/dataset_log_pemindaian_tiket.csv` (120 entri log) & `Squad-5/sprint-3/dss/LAPORAN_DSS_M2_SQUAD5.md`

---

#### 1. Ringkasan Dataset & Target

- **Total Log:** 120 entri (70 `VALID` / 50 `GAGAL`)
- **Kamus Kolom Inti:**
  - `scan_id`, `ticket_id`, `destination_id`: Identitas log & objek wisata
  - `jam_scan` & `kategori_waktu`: `Pagi`, `Siang_Sore`, `Malam_Tutup`
  - `tipe_perangkat`: `Handheld_Scanner`, `Turnstile_Gate`, `Mobile_Petugas`, `Aplikasi_Tidak_Dikenal`
  - `validitas_hmac`: `VALID` vs `INVALID` (verifikasi HMAC-SHA256)
  - `status_tiket_db`: `ACTIVE`, `USED`, `EXPIRED`, `NOT_FOUND`
  - `kesesuaian_lokasi`: `SESUAI` vs `SALAH_LOKASI`
  - `interval_scan`: `Cepat_Kurang_1_mnt`, `Normal_1_sd_60_mnt`, `Pertama_Hari_Ini`
  - `hasil_scan` (Target): `VALID` vs `GAGAL`

---

#### 2. Hasil Perhitungan Information Gain per Atribut

_Entropy Total H(S) = 0.9799_

| Peringkat | Atribut             | Kondisional Entropy | Information Gain | Keterangan                           |
| :-------: | ------------------- | :-----------------: | :--------------: | ------------------------------------ |
|   **1**   | `status_tiket_db`   |       0.5910        |    **0.3889**    | Atribut pembeda terkuat              |
|   **2**   | `interval_scan`     |       0.5951        |    **0.3848**    | Deteksi serangan screenshot cepat    |
|   **3**   | `kesesuaian_lokasi` |       0.7628        |    **0.2171**    | Validasi kesesuaian destinasi        |
|   **4**   | `validitas_hmac`    |       0.8166        |    **0.1633**    | Verifikasi tanda tangan digital      |
|   **5**   | `kategori_waktu`    |       0.8338        |    **0.1461**    | Deteksi scan di luar jam operasional |
|   **6**   | `tipe_perangkat`    |       0.8555        |    **0.1244**    | Otoritas perangkat scanner           |
|   **7**   | `gerbang`           |       0.8661        |    **0.1137**    | Titik pintu masuk fisik              |

---

#### 3. Hasil Segmen Kluster (Pola Pemindaian & Deteksi Kecurangan)

1. **Kluster 1 — Normal Visitor Check-in (58.3% / 70 data):** Tiket resmi, HMAC valid, status DB active, lokasi gerbang sesuai, dipindai pada jam buka oleh scanner resmi. Status: `VALID`.
2. **Kluster 2 — Replay / Screenshot Sharing Fraud (13.3% / 16 data):** HMAC valid (tiket asli), namun status DB `USED` dan interval scan `< 1 menit` (upaya masuk berulang dengan screenshot QR). Status: `GAGAL (ALREADY_USED)`.
3. **Kluster 3 — Forged / Tampered Ticket (14.2% / 17 data):** HMAC invalid (payload dimanipulasi) atau scan dari aplikasi tak dikenal pada jam tutup malam hari. Status: `GAGAL (TAMPERED_HMAC)`.
4. **Kluster 4 — Misdirection / Human Error (14.2% / 17 data):** HMAC valid, namun salah antre gerbang/destinasi atau tanggal kunjungan sudah terlewat. Status: `GAGAL (WRONG_GATE / EXPIRED)`.

---

#### 4. Tiga (3) Temuan Utama

1. **Atribut `status_tiket_db` dan `interval_scan` adalah prediktor kegagalan/fraud paling dominan ($IG > 0.38$):** Ancaman kecurangan terbanyak di lapangan adalah replikasi tangkapan layar (screenshot sharing), bukan pembobolan kriptografi.
2. **Percobaan tiket palsu (`TAMPERED_HMAC`) berkorelasi kuat dengan jam malam (70.5%) dan perangkat tidak dikenal:** Mengindikasikan percobaan manipulasi QR di luar jam operasional.
3. **14.2% penolakan tiket murni human error (salah gerbang / expired):** UI scanner gerbang perlu menampilkan panduan arah gerbang yang ramah kepada wisatawan alih-alih menuduh pengunjung.

---

#### 5. Kondisi Aturan Knowledge Base (KB) Squad 5 (Konsisten M1)

- $R_1$: `validitas_hmac == INVALID` $\rightarrow$ `TOLAK_PALSU`
- $R_2$: `status_tiket_db == USED` $\rightarrow$ `TOLAK_DUPLIKAT`
- $R_3$: `status_tiket_db == EXPIRED` $\rightarrow$ `TOLAK_KADALUWARSA`
- $R_4$: `kesesuaian_lokasi == SALAH_LOKASI` $\rightarrow$ `ARAHKAN_GERBANG`
- $R_5$: `validitas_hmac == VALID ∧ status_tiket_db == ACTIVE ∧ kesesuaian_lokasi == SESUAI` $\rightarrow$ `IZINKAN_MASUK`
