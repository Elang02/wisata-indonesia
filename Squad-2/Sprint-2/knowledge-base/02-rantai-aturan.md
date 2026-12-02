# 02 Rantai Aturan dan Pohon Keputusan (Squad 2)

## Metode

Mesin inferensi memakai forward chaining. Fakta masuk ke working memory, lalu aturan yang syaratnya terpenuhi menyala dan menambah kesimpulan baru sampai tidak ada aturan baru. Aturan dievaluasi urut ID. R13 membaca dokumen_lengkap sehingga harus setelah R5. Penelusuran mundur (dari kesimpulan ke fakta) dipakai explanation facility untuk menunjukkan aturan yang mendasari rekomendasi. Contoh keluaran di bawah diambil dari engine_test.py.

## Dua tingkat keputusan

| Tingkat | Yang dinilai | Aturan |
|---|---|---|
| Dokumen akun mitra | partner_type dan dokumen | R1 sampai R6 |
| Pengajuan destinasi | Jarak, antrean kurasi, hasil | R7 sampai R14 |

TOLAK hanya berlaku untuk satu pengajuan destinasi (R9). partners.is_verified dan destinasi lain tidak terdampak.

## Fakta awal

| Kelompok | Fakta |
|---|---|
| Tipe mitra | partner_type (partners.partner_type, Sprint 1) |
| Penanda bersyarat | nib_diperlukan, sk_pokdarwis_diperlukan |
| Checklist reviewer | ktp_diunggah, ktp_lolos_periksa, nib_diunggah, nib_lolos_periksa, izin_pengelolaan_diunggah, izin_pengelolaan_lolos_periksa, sk_pokdarwis_diunggah, sk_pokdarwis_lolos_periksa |
| Lokasi | jarak_terdekat_m (Haversine dari destinations.coordinates) |
| Tinjauan admin | status_antrean_kurasi (belum_ditinjau saat R7 menandai potensi duplikat) |

## Kesimpulan antara

ktp_valid (R1), nib_valid (R2), izin_pengelolaan_valid (R3), sk_pokdarwis_valid (R4), dokumen_lengkap (R5), syarat_dokumen_status = belum_ditentukan (R6), status_lokasi = POTENTIAL_DUPLICATE (R7), lokasi_lolos (R11).

## Aturan jembatan

Kesimpulan satu aturan menjadi syarat aturan lain:
- R1 sampai R4 menjembatani checklist menuju R5
- R5 menjembatani dokumen menuju R12 dan R13
- R6 menjembatani tipe mitra menuju R14
- R7 menjembatani jarak menuju R8 sampai R11
- R11 menjembatani lokasi menuju R12, R13, dan R14

## Rantai inferensi

```
ktp_diunggah, ktp_lolos_periksa ───────R1──> ktp_valid ───────────┐
nib_diunggah, nib_lolos_periksa ───────R2──> nib_valid ───────────┤ (nib_diperlukan)
izin_pengelolaan_* ────────────────────R3──> izin_pengelolaan_valid ┼─R5 (attraction)──> dokumen_lengkap
sk_pokdarwis_* ────────────────────────R4──> sk_pokdarwis_valid ──┘ (sk_pokdarwis_diperlukan)

partner_type: tour_agent, accommodation, transport ──R6──> syarat_dokumen_status = belum_ditentukan

jarak_terdekat_m <= 500 ──R7──> status_lokasi = POTENTIAL_DUPLICATE (+ antrean belum_ditinjau jika kosong)
      belum_ditinjau ───────────R8──> MENUNGGU_KURASI (pengajuan_destinasi)
      duplikat_terkonfirmasi ───R9──> TOLAK (hanya pengajuan destinasi)
      perlu_bukti ──────────────R10─> REVISI (bukti lokasi)
      bukan_duplikat ───────────R11─┐
jarak_terdekat_m > 500 ─────────R11─┴─> lokasi_lolos
                                            │
          lokasi_lolos + dokumen_lengkap ───R12──> SETUJUI
          lokasi_lolos + attraction + dokumen belum lengkap ──R13──> REVISI (dokumen_mitra)
          lokasi_lolos + syarat belum ditentukan ────────────R14──> MENUNGGU_KURASI (periksa manual)
```

Rantai terpanjang ada 4 tingkat. Contoh: ktp_lolos_periksa menghasilkan ktp_valid (R1), lalu dokumen_lengkap (R5), lalu lokasi_lolos (R11) dan rekomendasi (R12).

## Kesimpulan akhir

| Aturan | Rekomendasi | Cakupan | Keterangan |
|---|---|---|---|
| R8 | MENUNGGU_KURASI | pengajuan_destinasi | Menunggu tinjauan admin, belum keputusan |
| R9 | TOLAK | pengajuan_destinasi | Hanya setelah admin mengonfirmasi duplikat |
| R10 | REVISI | pengajuan_destinasi | Admin meminta bukti lokasi |
| R12 | SETUJUI | pengajuan_destinasi | Lokasi lolos dan dokumen lengkap |
| R13 | REVISI | dokumen_mitra | Dokumen Attraction belum valid |
| R14 | MENUNGGU_KURASI | dokumen_mitra | Syarat dokumen belum ditentukan, admin memeriksa manual |

## Alur dua tahap dengan admin kurator

1. KB berjalan. Jika jarak 500 m atau kurang, R7 menandai POTENTIAL_DUPLICATE dan R8 menaruh pengajuan di antrean. Tidak ada penolakan otomatis.
2. Admin kurator meninjau lalu mengisi status_antrean_kurasi.
3. KB berjalan lagi dengan status baru. Hasilnya TOLAK untuk pengajuan itu saja (R9), REVISI bukti lokasi (R10), atau lanjut ke pengecekan dokumen (R11 sampai R14).

SETUJUI bersama POTENTIAL_DUPLICATE hanya muncul jika admin sudah menyatakan bukan_duplikat (lihat P6 di 04-skenario-pengujian.md).

## Pohon keputusan (per pengajuan destinasi)

```
Pengajuan destinasi masuk
│
├─ Jarak Haversine ke destinasi terdekat?
│   ├─ <= 500 m ──> POTENTIAL_DUPLICATE (R7), hanya ditandai
│   │   └─ status_antrean_kurasi (diisi admin)?
│   │       ├─ belum_ditinjau ─────────> MENUNGGU_KURASI (R8)
│   │       ├─ duplikat_terkonfirmasi ─> TOLAK pengajuan ini saja (R9)
│   │       ├─ perlu_bukti ────────────> REVISI bukti lokasi (R10)
│   │       └─ bukan_duplikat ─────────> lokasi lolos (R11), lanjut ke dokumen
│   └─ > 500 m ──> lokasi lolos (R11), lanjut ke dokumen
│
└─ partner_type?
    ├─ attraction ──> dokumen lengkap? (R1 sampai R5)
    │       ├─ YA ───> SETUJUI (R12)
    │       └─ TIDAK ─> REVISI dokumen (R13)
    └─ tour_agent, accommodation, transport ──> syarat belum ditentukan (R6)
            └─────────> MENUNGGU_KURASI, admin memeriksa manual (R14)
```

Pengecekan dokumen hanya menentukan hasil akhir jika lokasi sudah lolos.

## Working memory

Working memory berisi fakta masukan dan kesimpulan yang dicatat berurutan beserta aturan yang menghasilkannya. Contoh untuk P3b (attraction, 124,1 m, admin mengonfirmasi duplikat):

```
  1. [input] ktp_diunggah = ya
  2. [input] ktp_lolos_periksa = ya
  3. [input] nib_diunggah = tidak
  4. [input] nib_lolos_periksa = tidak
  5. [input] izin_pengelolaan_diunggah = ya
  6. [input] izin_pengelolaan_lolos_periksa = ya
  7. [input] sk_pokdarwis_diunggah = tidak
  8. [input] sk_pokdarwis_lolos_periksa = tidak
  9. [input] partner_type = attraction
  10. [input] nib_diperlukan = tidak
  11. [input] sk_pokdarwis_diperlukan = tidak
  12. [input] jarak_terdekat_m = 124.1
  13. [input] status_antrean_kurasi = duplikat_terkonfirmasi
  14. [R1] ktp_valid = ya
  15. [R3] izin_pengelolaan_valid = ya
  16. [R5] dokumen_lengkap = ya
  17. [R7] status_lokasi = POTENTIAL_DUPLICATE
  18. [R9] rekomendasi = TOLAK
  19. [R9] cakupan = pengajuan_destinasi
  20. [R9] akun_mitra_terdampak = tidak
```

## Certainty Factor

CF biner. Setiap aturan cf = 1.0 dan setiap kesimpulan yang muncul bernilai 1.0. Tidak ada nilai di antara 0 dan 1 karena tidak ada fakta yang bersifat tidak pasti.

## Explanation facility

Engine mencetak aturan yang menyala, kondisi dengan nilai sebenarnya, kesimpulan, alasan, sumber, dan keterangan database. Contoh P6, yaitu SETUJUI dengan POTENTIAL_DUPLICATE karena admin sudah menyatakan bukan_duplikat:

```
Rekomendasi KB : SETUJUI (cakupan: pengajuan_destinasi, CF 1.0 biner)
Status lokasi  : POTENTIAL_DUPLICATE
Aturan menyala : R1, R2, R3, R5, R7, R11, R12
Fakta awal     : ktp_diunggah = ya; ktp_lolos_periksa = ya; nib_diunggah = ya; nib_lolos_periksa = ya; izin_pengelolaan_diunggah = ya; izin_pengelolaan_lolos_periksa = ya; sk_pokdarwis_diunggah = tidak; sk_pokdarwis_lolos_periksa = tidak; partner_type = attraction; nib_diperlukan = ya; sk_pokdarwis_diperlukan = tidak; jarak_terdekat_m = 299.0; status_antrean_kurasi = bukan_duplikat
Kesimpulan berurutan di working memory:
  1. [R1] ktp_valid = ya
  2. [R2] nib_valid = ya
  3. [R3] izin_pengelolaan_valid = ya
  4. [R5] dokumen_lengkap = ya
  5. [R7] status_lokasi = POTENTIAL_DUPLICATE
  6. [R11] lokasi_lolos = ya
  7. [R12] rekomendasi = SETUJUI
  8. [R12] cakupan = pengajuan_destinasi
Penjelasan aturan:
  [R1] KTP penanggung jawab valid (CF 1.0, sumber S4)
      JIKA  (ktp_diunggah = ya [OK] DAN ktp_lolos_periksa = ya [OK])
      MAKA  ktp_valid = ya
      ALASAN KTP penanggung jawab sudah diunggah dan lolos pemeriksaan reviewer
  [R2] NIB valid (CF 1.0, sumber S4)
      JIKA  (nib_diunggah = ya [OK] DAN nib_lolos_periksa = ya [OK])
      MAKA  nib_valid = ya
      ALASAN NIB sudah diunggah dan lolos pemeriksaan reviewer
  [R3] Bukti hak pengelolaan atau izin objek wisata valid (CF 1.0, sumber S4)
      JIKA  (izin_pengelolaan_diunggah = ya [OK] DAN izin_pengelolaan_lolos_periksa = ya [OK])
      MAKA  izin_pengelolaan_valid = ya
      ALASAN Bukti hak pengelolaan atau izin objek wisata sudah diunggah dan lolos pemeriksaan reviewer
  [R5] Dokumen Attraction lengkap (CF 1.0, sumber S1, S2, S4, S7)
      JIKA  (partner_type = attraction [OK] DAN ktp_valid = ya [OK] DAN izin_pengelolaan_valid = ya [OK] DAN (nib_diperlukan = ya, syarat bukan ya [X] ATAU nib_valid = ya [OK]) DAN (sk_pokdarwis_diperlukan = tidak, syarat bukan ya [OK] ATAU sk_pokdarwis_valid = tidak ada [X]))
      MAKA  dokumen_lengkap = ya
      ALASAN KTP dan bukti pengelolaan valid, NIB valid jika berlaku, SK Pokdarwis valid jika berlaku
  [R7] Potensi duplikat lokasi (CF 1.0, sumber S3, S5)
      JIKA  jarak_terdekat_m = 299.0, syarat <= 500 [OK]
      MAKA  status_lokasi = POTENTIAL_DUPLICATE
      ALASAN Jarak ke destinasi terdekat 500 m atau kurang. Hanya ditandai POTENTIAL_DUPLICATE dan masuk antrean admin, belum duplikat terkonfirmasi
  [R11] Lokasi lolos (CF 1.0, sumber S3)
      JIKA  (jarak_terdekat_m = 299.0, syarat > 500 [X] ATAU (status_lokasi = POTENTIAL_DUPLICATE [OK] DAN status_antrean_kurasi = bukan_duplikat [OK]))
      MAKA  lokasi_lolos = ya
      ALASAN Jarak lebih dari 500 m, atau admin menyatakan destinasi berbeda dan tanda duplikat dilepas
  [R12] Setujui (CF 1.0, sumber S1, S2)
      JIKA  (lokasi_lolos = ya [OK] DAN dokumen_lengkap = ya [OK])
      MAKA  rekomendasi = SETUJUI; cakupan = pengajuan_destinasi
      ALASAN Lokasi lolos dan dokumen lengkap
Catatan database (Sprint 1): Admin dapat menyetujui: partners.is_verified = verified dan destinations.status = approved (ERD)
Rekomendasi ini bukan status database. Keputusan akhir ada di admin kurator.
```
