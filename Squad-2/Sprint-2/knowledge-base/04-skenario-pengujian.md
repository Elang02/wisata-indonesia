# 04 Skenario Pengujian (Squad 2)

Semua jarak dihitung dari koordinat memakai Haversine (R = 6.371.000 m, dibulatkan 1 desimal) oleh engine_test.py. Engine membaca 03-rules.json, menjalankan forward chaining, lalu membandingkan hasilnya dengan hasil yang diharapkan. Keluaran lengkap ada di hasil-uji.txt.

Destinasi pembanding (data contoh, bukan data asli): -7,9425 ; 112,9530. Semua jarak diukur ke titik ini. Fakta dokumen adalah checklist reviewer, karena Sprint 1 hanya menyimpan satu legal_doc_url. Skenario P9 sampai P11 memakai tipe mitra yang syarat dokumennya belum ditentukan.

## Ringkasan 18 skenario

| Kode | partner_type | Koordinat | Jarak (m) | Antrean (masukan) | Aturan menyala | Hasil | Cakupan |
|---|---|---|---|---|---|---|---|
| P1 | attraction | -7,9190 ; 112,9500 | 2.633,9 | tidak diberikan | R1, R3, R5, R11, R12 | SETUJUI | pengajuan_destinasi |
| P2 | attraction | -7,9800 ; 112,9700 | 4.570,8 | tidak diberikan | R1, R11, R13 | REVISI | dokumen_mitra |
| P3a | attraction | -7,9435 ; 112,9535 | 124,1 | tidak diberikan | R1, R3, R5, R7, R8 | MENUNGGU_KURASI | pengajuan_destinasi |
| P3b | attraction | -7,9435 ; 112,9535 | 124,1 | duplikat_terkonfirmasi | R1, R3, R5, R7, R9 | TOLAK | pengajuan_destinasi |
| P4 | attraction | -7,9300 ; 112,9450 | 1.645,6 | tidak diberikan | R1, R2, R3, R4, R5, R11, R12 | SETUJUI | pengajuan_destinasi |
| P5 | attraction | -7,9300 ; 112,9450 | 1.645,6 | tidak diberikan | R1, R3, R11, R13 | REVISI | dokumen_mitra |
| P6 | attraction | -7,9400 ; 112,9520 | 299,0 | bukan_duplikat | R1, R2, R3, R5, R7, R11, R12 | SETUJUI | pengajuan_destinasi |
| P7 | attraction | -7,9600 ; 112,9400 | 2.415,8 | tidak diberikan | R1, R3, R11, R13 | REVISI | dokumen_mitra |
| P8 | attraction | -7,9100 ; 112,9600 | 3.695,2 | tidak diberikan | R1, R3, R5, R11, R12 | SETUJUI | pengajuan_destinasi |
| P9 | tour_agent | -7,9190 ; 112,9500 | 2.633,9 | tidak diberikan | R6, R11, R14 | MENUNGGU_KURASI | dokumen_mitra |
| P10 | accommodation | -7,9400 ; 112,9520 | 299,0 | bukan_duplikat | R6, R7, R11, R14 | MENUNGGU_KURASI | dokumen_mitra |
| P11 | transport | -7,9435 ; 112,9535 | 124,1 | duplikat_terkonfirmasi | R6, R7, R9 | TOLAK | pengajuan_destinasi |
| T1 | attraction | -7,9380033920 ; 112,9530 | 500,0 | belum_ditinjau | R1, R3, R5, R7, R8 | MENUNGGU_KURASI | pengajuan_destinasi |
| T2 | attraction | -7,9380024926 ; 112,9530 | 500,1 | tidak diberikan | R1, R3, R5, R11, R12 | SETUJUI | pengajuan_destinasi |
| T3 | attraction | -7,9450 ; 112,9545 | 323,4 | perlu_bukti | R1, R3, R5, R7, R10 | REVISI | pengajuan_destinasi |
| T4 | attraction | -7,9400 ; 112,9520 | 299,0 | bukan_duplikat | R3, R7, R11, R13 | REVISI | dokumen_mitra |
| A1 | attraction | -7,9435 ; 112,9535 | 124,1 | duplikat_terkonfirmasi | R1, R3, R5, R7, R9 | TOLAK | pengajuan_destinasi |
| A2 | attraction | -7,9190 ; 112,9500 | 2.633,9 | tidak diberikan | R1, R3, R5, R11, R12 | SETUJUI | pengajuan_destinasi |

Tidak diberikan berarti masukan antrean kosong. Jika jarak 500 m atau kurang, R7 mengisinya dengan belum_ditinjau.

Yang diuji:
- Batas 500 m: T1 (500,0 m, POTENTIAL_DUPLICATE) dan T2 (500,1 m, tidak memicu).
- Potensi duplikat masuk antrean tanpa penolakan: P3a dan T1.
- Destinasi berbeda dalam 500 m lanjut: P6, P10, T4.
- Duplikat terkonfirmasi hanya menolak pengajuan destinasi: P3b, P11, A1 dan A2.
- Dokumen tidak lengkap: P2, P5, P7, T4.
- Tipe mitra dengan syarat dokumen belum ditentukan: P9, P10, P11.
- NIB dan SK Pokdarwis bersyarat (jika berlaku): P1, P4, P5, P7, P8.

## Detail skenario

### P1: Attraction lokasi jauh, KTP dan bukti pengelolaan valid, NIB dan SK tidak berlaku

| Input | Nilai |
|---|---|
| partner_type | attraction |
| nib_diperlukan, sk_pokdarwis_diperlukan | tidak, tidak |
| KTP, NIB, bukti pengelolaan, SK Pokdarwis | lolos pemeriksaan, tidak diunggah, lolos pemeriksaan, tidak diunggah |
| Koordinat dan jarak | -7,9190 ; 112,9500 ; 2.633,9 m |
| status_antrean_kurasi | tidak diberikan |

Aturan menyala: R1, R3, R5, R11, R12

Proses inferensi:
1. R1: ktp_valid = ya
2. R3: izin_pengelolaan_valid = ya
3. R5: dokumen_lengkap = ya
4. R11: lokasi_lolos = ya
5. R12: rekomendasi = SETUJUI
6. R12: cakupan = pengajuan_destinasi

Hasil yang diharapkan: SETUJUI (cakupan pengajuan_destinasi)

Penjelasan: Lokasi lolos dan dokumen lengkap. Admin dapat menyetujui: partners.is_verified = verified dan destinations.status = approved (ERD).

### P2: Attraction lokasi jauh, bukti hak pengelolaan tidak diunggah

| Input | Nilai |
|---|---|
| partner_type | attraction |
| nib_diperlukan, sk_pokdarwis_diperlukan | tidak, tidak |
| KTP, NIB, bukti pengelolaan, SK Pokdarwis | lolos pemeriksaan, tidak diunggah, tidak diunggah, tidak diunggah |
| Koordinat dan jarak | -7,9800 ; 112,9700 ; 4.570,8 m |
| status_antrean_kurasi | tidak diberikan |

Aturan menyala: R1, R11, R13

Proses inferensi:
1. R1: ktp_valid = ya
2. R11: lokasi_lolos = ya
3. R13: rekomendasi = REVISI
4. R13: cakupan = dokumen_mitra

Hasil yang diharapkan: REVISI (cakupan dokumen_mitra)

Penjelasan: Lokasi lolos tetapi ada dokumen Attraction yang belum valid. Dokumen dikembalikan ke mitra. Halaman reviewer Sprint 1 hanya memiliki VERIFIED dan REJECTED, sehingga partners.is_verified tetap pending sampai dokumen diperbaiki.

### P3a: Attraction sangat dekat (124,1 m), status antrean belum diisi sehingga default belum_ditinjau

| Input | Nilai |
|---|---|
| partner_type | attraction |
| nib_diperlukan, sk_pokdarwis_diperlukan | tidak, tidak |
| KTP, NIB, bukti pengelolaan, SK Pokdarwis | lolos pemeriksaan, tidak diunggah, lolos pemeriksaan, tidak diunggah |
| Koordinat dan jarak | -7,9435 ; 112,9535 ; 124,1 m |
| status_antrean_kurasi | tidak diberikan |

Aturan menyala: R1, R3, R5, R7, R8

Proses inferensi:
1. R1: ktp_valid = ya
2. R3: izin_pengelolaan_valid = ya
3. R5: dokumen_lengkap = ya
4. R7: status_lokasi = POTENTIAL_DUPLICATE
5. R7 default: status_antrean_kurasi = belum_ditinjau
6. R8: rekomendasi = MENUNGGU_KURASI
7. R8: cakupan = pengajuan_destinasi

Hasil yang diharapkan: MENUNGGU_KURASI (cakupan pengajuan_destinasi)

Penjelasan: Potensi duplikat belum ditinjau admin. Belum ada keputusan. Pengajuan destinasi tetap berstatus pending (destinations.status pada ERD). Flag POTENTIAL_DUPLICATE dan status antrean dicatat sebagai fakta KB. status_antrean_kurasi tidak diberikan. R7 mengisinya dengan belum_ditinjau sehingga pengajuan masuk antrean dan tidak ditolak.

### P3b: Titik yang sama dengan P3a, admin mengonfirmasi duplikat

| Input | Nilai |
|---|---|
| partner_type | attraction |
| nib_diperlukan, sk_pokdarwis_diperlukan | tidak, tidak |
| KTP, NIB, bukti pengelolaan, SK Pokdarwis | lolos pemeriksaan, tidak diunggah, lolos pemeriksaan, tidak diunggah |
| Koordinat dan jarak | -7,9435 ; 112,9535 ; 124,1 m |
| status_antrean_kurasi | duplikat_terkonfirmasi |

Aturan menyala: R1, R3, R5, R7, R9

Proses inferensi:
1. R1: ktp_valid = ya
2. R3: izin_pengelolaan_valid = ya
3. R5: dokumen_lengkap = ya
4. R7: status_lokasi = POTENTIAL_DUPLICATE
5. R9: rekomendasi = TOLAK
6. R9: cakupan = pengajuan_destinasi
7. R9: akun_mitra_terdampak = tidak

Hasil yang diharapkan: TOLAK (cakupan pengajuan_destinasi)

Penjelasan: Admin mengonfirmasi destinasi sama dengan yang sudah ada. Hanya pengajuan destinasi ini yang ditolak, akun mitra tidak terdampak. Admin dapat menolak pengajuan destinasi ini saja (destinations.status = rejected pada ERD). partners.is_verified tidak berubah. Hanya pengajuan destinasi yang ditolak. partners.is_verified tidak berubah.

### P4: Attraction lokasi jauh, NIB dan SK Pokdarwis berlaku dan keduanya valid

| Input | Nilai |
|---|---|
| partner_type | attraction |
| nib_diperlukan, sk_pokdarwis_diperlukan | ya, ya |
| KTP, NIB, bukti pengelolaan, SK Pokdarwis | lolos pemeriksaan, lolos pemeriksaan, lolos pemeriksaan, lolos pemeriksaan |
| Koordinat dan jarak | -7,9300 ; 112,9450 ; 1.645,6 m |
| status_antrean_kurasi | tidak diberikan |

Aturan menyala: R1, R2, R3, R4, R5, R11, R12

Proses inferensi:
1. R1: ktp_valid = ya
2. R2: nib_valid = ya
3. R3: izin_pengelolaan_valid = ya
4. R4: sk_pokdarwis_valid = ya
5. R5: dokumen_lengkap = ya
6. R11: lokasi_lolos = ya
7. R12: rekomendasi = SETUJUI
8. R12: cakupan = pengajuan_destinasi

Hasil yang diharapkan: SETUJUI (cakupan pengajuan_destinasi)

Penjelasan: Lokasi lolos dan dokumen lengkap. Admin dapat menyetujui: partners.is_verified = verified dan destinations.status = approved (ERD).

### P5: Attraction dikelola Pokdarwis, SK Pokdarwis tidak diunggah

| Input | Nilai |
|---|---|
| partner_type | attraction |
| nib_diperlukan, sk_pokdarwis_diperlukan | tidak, ya |
| KTP, NIB, bukti pengelolaan, SK Pokdarwis | lolos pemeriksaan, tidak diunggah, lolos pemeriksaan, tidak diunggah |
| Koordinat dan jarak | -7,9300 ; 112,9450 ; 1.645,6 m |
| status_antrean_kurasi | tidak diberikan |

Aturan menyala: R1, R3, R11, R13

Proses inferensi:
1. R1: ktp_valid = ya
2. R3: izin_pengelolaan_valid = ya
3. R11: lokasi_lolos = ya
4. R13: rekomendasi = REVISI
5. R13: cakupan = dokumen_mitra

Hasil yang diharapkan: REVISI (cakupan dokumen_mitra)

Penjelasan: Lokasi lolos tetapi ada dokumen Attraction yang belum valid. Dokumen dikembalikan ke mitra. Halaman reviewer Sprint 1 hanya memiliki VERIFIED dan REJECTED, sehingga partners.is_verified tetap pending sampai dokumen diperbaiki.

### P6: Attraction dalam 500 m, admin menyatakan destinasi berbeda (bukan_duplikat), dokumen lengkap

| Input | Nilai |
|---|---|
| partner_type | attraction |
| nib_diperlukan, sk_pokdarwis_diperlukan | ya, tidak |
| KTP, NIB, bukti pengelolaan, SK Pokdarwis | lolos pemeriksaan, lolos pemeriksaan, lolos pemeriksaan, tidak diunggah |
| Koordinat dan jarak | -7,9400 ; 112,9520 ; 299,0 m |
| status_antrean_kurasi | bukan_duplikat |

Aturan menyala: R1, R2, R3, R5, R7, R11, R12

Proses inferensi:
1. R1: ktp_valid = ya
2. R2: nib_valid = ya
3. R3: izin_pengelolaan_valid = ya
4. R5: dokumen_lengkap = ya
5. R7: status_lokasi = POTENTIAL_DUPLICATE
6. R11: lokasi_lolos = ya
7. R12: rekomendasi = SETUJUI
8. R12: cakupan = pengajuan_destinasi

Hasil yang diharapkan: SETUJUI (cakupan pengajuan_destinasi)

Penjelasan: Lokasi lolos dan dokumen lengkap. Admin dapat menyetujui: partners.is_verified = verified dan destinations.status = approved (ERD). POTENTIAL_DUPLICATE bersama SETUJUI hanya terjadi karena admin sudah menyatakan bukan_duplikat (R11). Tanpa itu hasilnya MENUNGGU_KURASI seperti P3a.

### P7: Attraction dengan NIB berlaku tetapi NIB tidak lolos pemeriksaan

| Input | Nilai |
|---|---|
| partner_type | attraction |
| nib_diperlukan, sk_pokdarwis_diperlukan | ya, tidak |
| KTP, NIB, bukti pengelolaan, SK Pokdarwis | lolos pemeriksaan, diunggah, tidak lolos, lolos pemeriksaan, tidak diunggah |
| Koordinat dan jarak | -7,9600 ; 112,9400 ; 2.415,8 m |
| status_antrean_kurasi | tidak diberikan |

Aturan menyala: R1, R3, R11, R13

Proses inferensi:
1. R1: ktp_valid = ya
2. R3: izin_pengelolaan_valid = ya
3. R11: lokasi_lolos = ya
4. R13: rekomendasi = REVISI
5. R13: cakupan = dokumen_mitra

Hasil yang diharapkan: REVISI (cakupan dokumen_mitra)

Penjelasan: Lokasi lolos tetapi ada dokumen Attraction yang belum valid. Dokumen dikembalikan ke mitra. Halaman reviewer Sprint 1 hanya memiliki VERIFIED dan REJECTED, sehingga partners.is_verified tetap pending sampai dokumen diperbaiki.

### P8: Attraction dengan NIB tidak berlaku, NIB terunggah tetapi tidak lolos, diabaikan

| Input | Nilai |
|---|---|
| partner_type | attraction |
| nib_diperlukan, sk_pokdarwis_diperlukan | tidak, tidak |
| KTP, NIB, bukti pengelolaan, SK Pokdarwis | lolos pemeriksaan, diunggah, tidak lolos, lolos pemeriksaan, tidak diunggah |
| Koordinat dan jarak | -7,9100 ; 112,9600 ; 3.695,2 m |
| status_antrean_kurasi | tidak diberikan |

Aturan menyala: R1, R3, R5, R11, R12

Proses inferensi:
1. R1: ktp_valid = ya
2. R3: izin_pengelolaan_valid = ya
3. R5: dokumen_lengkap = ya
4. R11: lokasi_lolos = ya
5. R12: rekomendasi = SETUJUI
6. R12: cakupan = pengajuan_destinasi

Hasil yang diharapkan: SETUJUI (cakupan pengajuan_destinasi)

Penjelasan: Lokasi lolos dan dokumen lengkap. Admin dapat menyetujui: partners.is_verified = verified dan destinations.status = approved (ERD). NIB tidak berlaku sehingga hasil pemeriksaan NIB diabaikan.

### P9: tour_agent lokasi jauh tanpa dokumen, syarat dokumen belum ditentukan

| Input | Nilai |
|---|---|
| partner_type | tour_agent |
| nib_diperlukan, sk_pokdarwis_diperlukan | tidak, tidak |
| KTP, NIB, bukti pengelolaan, SK Pokdarwis | tidak diunggah, tidak diunggah, tidak diunggah, tidak diunggah |
| Koordinat dan jarak | -7,9190 ; 112,9500 ; 2.633,9 m |
| status_antrean_kurasi | tidak diberikan |

Aturan menyala: R6, R11, R14

Proses inferensi:
1. R6: syarat_dokumen_status = belum_ditentukan
2. R11: lokasi_lolos = ya
3. R14: rekomendasi = MENUNGGU_KURASI
4. R14: cakupan = dokumen_mitra

Hasil yang diharapkan: MENUNGGU_KURASI (cakupan dokumen_mitra)

Penjelasan: Lokasi lolos tetapi syarat dokumen tipe mitra ini belum ditentukan. KB tidak menyetujui atau menolak, pengajuan diperiksa admin secara manual. Admin memeriksa manual. Tidak ada penolakan atau persetujuan otomatis. Syarat dokumen tour_agent belum ditentukan. Tanpa dokumen apa pun KB tidak menolak dan tidak meminta revisi.

### P10: accommodation dalam 500 m, admin menyatakan berbeda, tanpa dokumen

| Input | Nilai |
|---|---|
| partner_type | accommodation |
| nib_diperlukan, sk_pokdarwis_diperlukan | tidak, tidak |
| KTP, NIB, bukti pengelolaan, SK Pokdarwis | tidak diunggah, tidak diunggah, tidak diunggah, tidak diunggah |
| Koordinat dan jarak | -7,9400 ; 112,9520 ; 299,0 m |
| status_antrean_kurasi | bukan_duplikat |

Aturan menyala: R6, R7, R11, R14

Proses inferensi:
1. R6: syarat_dokumen_status = belum_ditentukan
2. R7: status_lokasi = POTENTIAL_DUPLICATE
3. R11: lokasi_lolos = ya
4. R14: rekomendasi = MENUNGGU_KURASI
5. R14: cakupan = dokumen_mitra

Hasil yang diharapkan: MENUNGGU_KURASI (cakupan dokumen_mitra)

Penjelasan: Lokasi lolos tetapi syarat dokumen tipe mitra ini belum ditentukan. KB tidak menyetujui atau menolak, pengajuan diperiksa admin secara manual. Admin memeriksa manual. Tidak ada penolakan atau persetujuan otomatis. Lokasi lolos karena admin menyatakan destinasi berbeda. Syarat dokumen accommodation belum ditentukan, sehingga admin memeriksa manual.

### P11: transport sangat dekat, admin mengonfirmasi duplikat, tanpa dokumen

| Input | Nilai |
|---|---|
| partner_type | transport |
| nib_diperlukan, sk_pokdarwis_diperlukan | tidak, tidak |
| KTP, NIB, bukti pengelolaan, SK Pokdarwis | tidak diunggah, tidak diunggah, tidak diunggah, tidak diunggah |
| Koordinat dan jarak | -7,9435 ; 112,9535 ; 124,1 m |
| status_antrean_kurasi | duplikat_terkonfirmasi |

Aturan menyala: R6, R7, R9

Proses inferensi:
1. R6: syarat_dokumen_status = belum_ditentukan
2. R7: status_lokasi = POTENTIAL_DUPLICATE
3. R9: rekomendasi = TOLAK
4. R9: cakupan = pengajuan_destinasi
5. R9: akun_mitra_terdampak = tidak

Hasil yang diharapkan: TOLAK (cakupan pengajuan_destinasi)

Penjelasan: Admin mengonfirmasi destinasi sama dengan yang sudah ada. Hanya pengajuan destinasi ini yang ditolak, akun mitra tidak terdampak. Admin dapat menolak pengajuan destinasi ini saja (destinations.status = rejected pada ERD). partners.is_verified tidak berubah. Penolakan duplikat tidak bergantung pada syarat dokumen. ERD tidak membatasi partner_type pada managed_by_partner_id, sehingga kasus ini menguji logika lokasi untuk tipe selain Attraction.

### T1: Batas tepat 500,0 m, belum ditinjau

| Input | Nilai |
|---|---|
| partner_type | attraction |
| nib_diperlukan, sk_pokdarwis_diperlukan | tidak, tidak |
| KTP, NIB, bukti pengelolaan, SK Pokdarwis | lolos pemeriksaan, tidak diunggah, lolos pemeriksaan, tidak diunggah |
| Koordinat dan jarak | -7,9380033920 ; 112,9530 ; 500,0 m |
| status_antrean_kurasi | belum_ditinjau |

Aturan menyala: R1, R3, R5, R7, R8

Proses inferensi:
1. R1: ktp_valid = ya
2. R3: izin_pengelolaan_valid = ya
3. R5: dokumen_lengkap = ya
4. R7: status_lokasi = POTENTIAL_DUPLICATE
5. R8: rekomendasi = MENUNGGU_KURASI
6. R8: cakupan = pengajuan_destinasi

Hasil yang diharapkan: MENUNGGU_KURASI (cakupan pengajuan_destinasi)

Penjelasan: Potensi duplikat belum ditinjau admin. Belum ada keputusan. Pengajuan destinasi tetap berstatus pending (destinations.status pada ERD). Flag POTENTIAL_DUPLICATE dan status antrean dicatat sebagai fakta KB. Jarak tepat 500,0 m harus POTENTIAL_DUPLICATE.

### T2: Batas 500,1 m

| Input | Nilai |
|---|---|
| partner_type | attraction |
| nib_diperlukan, sk_pokdarwis_diperlukan | tidak, tidak |
| KTP, NIB, bukti pengelolaan, SK Pokdarwis | lolos pemeriksaan, tidak diunggah, lolos pemeriksaan, tidak diunggah |
| Koordinat dan jarak | -7,9380024926 ; 112,9530 ; 500,1 m |
| status_antrean_kurasi | tidak diberikan |

Aturan menyala: R1, R3, R5, R11, R12

Proses inferensi:
1. R1: ktp_valid = ya
2. R3: izin_pengelolaan_valid = ya
3. R5: dokumen_lengkap = ya
4. R11: lokasi_lolos = ya
5. R12: rekomendasi = SETUJUI
6. R12: cakupan = pengajuan_destinasi

Hasil yang diharapkan: SETUJUI (cakupan pengajuan_destinasi)

Penjelasan: Lokasi lolos dan dokumen lengkap. Admin dapat menyetujui: partners.is_verified = verified dan destinations.status = approved (ERD). Jarak 500,1 m tidak memicu ambang.

### T3: Dalam 500 m, admin meminta bukti lokasi

| Input | Nilai |
|---|---|
| partner_type | attraction |
| nib_diperlukan, sk_pokdarwis_diperlukan | tidak, tidak |
| KTP, NIB, bukti pengelolaan, SK Pokdarwis | lolos pemeriksaan, tidak diunggah, lolos pemeriksaan, tidak diunggah |
| Koordinat dan jarak | -7,9450 ; 112,9545 ; 323,4 m |
| status_antrean_kurasi | perlu_bukti |

Aturan menyala: R1, R3, R5, R7, R10

Proses inferensi:
1. R1: ktp_valid = ya
2. R3: izin_pengelolaan_valid = ya
3. R5: dokumen_lengkap = ya
4. R7: status_lokasi = POTENTIAL_DUPLICATE
5. R10: rekomendasi = REVISI
6. R10: cakupan = pengajuan_destinasi

Hasil yang diharapkan: REVISI (cakupan pengajuan_destinasi)

Penjelasan: Admin meminta bukti lokasi tambahan untuk pengajuan destinasi ini. Pengajuan dikembalikan ke mitra untuk melengkapi bukti lokasi. destinations.status tetap pending sampai admin memutuskan. Admin meminta bukti lokasi sehingga hasilnya REVISI pada R10.

### T4: Dalam 500 m, admin menyatakan berbeda, tetapi KTP tidak lolos pemeriksaan

| Input | Nilai |
|---|---|
| partner_type | attraction |
| nib_diperlukan, sk_pokdarwis_diperlukan | tidak, tidak |
| KTP, NIB, bukti pengelolaan, SK Pokdarwis | diunggah, tidak lolos, tidak diunggah, lolos pemeriksaan, tidak diunggah |
| Koordinat dan jarak | -7,9400 ; 112,9520 ; 299,0 m |
| status_antrean_kurasi | bukan_duplikat |

Aturan menyala: R3, R7, R11, R13

Proses inferensi:
1. R3: izin_pengelolaan_valid = ya
2. R7: status_lokasi = POTENTIAL_DUPLICATE
3. R11: lokasi_lolos = ya
4. R13: rekomendasi = REVISI
5. R13: cakupan = dokumen_mitra

Hasil yang diharapkan: REVISI (cakupan dokumen_mitra)

Penjelasan: Lokasi lolos tetapi ada dokumen Attraction yang belum valid. Dokumen dikembalikan ke mitra. Halaman reviewer Sprint 1 hanya memiliki VERIFIED dan REJECTED, sehingga partners.is_verified tetap pending sampai dokumen diperbaiki. Lokasi lolos tetapi KTP tidak lolos pemeriksaan, jadi dokumen_lengkap tidak terbentuk dan R13 menyala.

### A1: Mitra yang sama, pengajuan destinasi pertama dikonfirmasi duplikat

| Input | Nilai |
|---|---|
| partner_type | attraction |
| nib_diperlukan, sk_pokdarwis_diperlukan | tidak, tidak |
| KTP, NIB, bukti pengelolaan, SK Pokdarwis | lolos pemeriksaan, tidak diunggah, lolos pemeriksaan, tidak diunggah |
| Koordinat dan jarak | -7,9435 ; 112,9535 ; 124,1 m |
| status_antrean_kurasi | duplikat_terkonfirmasi |

Aturan menyala: R1, R3, R5, R7, R9

Proses inferensi:
1. R1: ktp_valid = ya
2. R3: izin_pengelolaan_valid = ya
3. R5: dokumen_lengkap = ya
4. R7: status_lokasi = POTENTIAL_DUPLICATE
5. R9: rekomendasi = TOLAK
6. R9: cakupan = pengajuan_destinasi
7. R9: akun_mitra_terdampak = tidak

Hasil yang diharapkan: TOLAK (cakupan pengajuan_destinasi)

Penjelasan: Admin mengonfirmasi destinasi sama dengan yang sudah ada. Hanya pengajuan destinasi ini yang ditolak, akun mitra tidak terdampak. Admin dapat menolak pengajuan destinasi ini saja (destinations.status = rejected pada ERD). partners.is_verified tidak berubah. Mitra yang sama dengan A2. Penolakan A1 tidak memengaruhi A2.

### A2: Mitra yang sama dengan dokumen yang sama, pengajuan destinasi kedua di lokasi jauh

| Input | Nilai |
|---|---|
| partner_type | attraction |
| nib_diperlukan, sk_pokdarwis_diperlukan | tidak, tidak |
| KTP, NIB, bukti pengelolaan, SK Pokdarwis | lolos pemeriksaan, tidak diunggah, lolos pemeriksaan, tidak diunggah |
| Koordinat dan jarak | -7,9190 ; 112,9500 ; 2.633,9 m |
| status_antrean_kurasi | tidak diberikan |

Aturan menyala: R1, R3, R5, R11, R12

Proses inferensi:
1. R1: ktp_valid = ya
2. R3: izin_pengelolaan_valid = ya
3. R5: dokumen_lengkap = ya
4. R11: lokasi_lolos = ya
5. R12: rekomendasi = SETUJUI
6. R12: cakupan = pengajuan_destinasi

Hasil yang diharapkan: SETUJUI (cakupan pengajuan_destinasi)

Penjelasan: Lokasi lolos dan dokumen lengkap. Admin dapat menyetujui: partners.is_verified = verified dan destinations.status = approved (ERD). Dokumen identik dengan A1 dan hasilnya SETUJUI, sehingga penolakan hanya berlaku per pengajuan destinasi.

## Matriks cakupan aturan

| Aturan | Diuji oleh |
|---|---|
| R1 | P1, P2, P3a, P3b, P4, P5, P6, P7, P8, T1, T2, T3, A1, A2 |
| R2 | P4, P6 |
| R3 | P1, P3a, P3b, P4, P5, P6, P7, P8, T1, T2, T3, T4, A1, A2 |
| R4 | P4 |
| R5 | P1, P3a, P3b, P4, P6, P8, T1, T2, T3, A1, A2 |
| R6 | P9, P10, P11 |
| R7 | P3a, P3b, P6, P10, P11, T1, T3, T4, A1 |
| R8 | P3a, T1 |
| R9 | P3b, P11, A1 |
| R10 | T3 |
| R11 | P1, P2, P4, P5, P6, P7, P8, P9, P10, T2, T4, A2 |
| R12 | P1, P4, P6, P8, T2, A2 |
| R13 | P2, P5, P7, T4 |
| R14 | P9, P10 |

Semua 14 aturan teruji. Setiap kasus dicek bahwa tepat satu aturan akhir yang menyala.

## Uji menyeluruh

Selain skenario di atas, engine dibandingkan dengan perhitungan pembanding terpisah untuk 1792 kombinasi (4 partner_type, 16 kombinasi dokumen, 4 kombinasi NIB dan SK berlaku, 7 keadaan lokasi dan antrean). Semuanya cocok.

## Cara menjalankan ulang

Letakkan 03-rules.json, engine_test.py, dan file markdown di satu folder lalu jalankan: python3 engine_test.py
