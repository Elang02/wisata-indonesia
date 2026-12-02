# 01 Tabel Aturan: KB Kelayakan Mitra dan Anti-Duplikasi Lokasi

Squad 2 Sprint 2, Issue #7 Anti-Duplikasi Haversine 500 m dan Antrean Kurasi Admin, P11 Milestone M1.

KB ini memberi rekomendasi kurasi (SETUJUI, REVISI, TOLAK) berdasarkan kelengkapan dokumen mitra dan jarak lokasi destinasi. Rekomendasi KB bukan status database. Keputusan akhir ada di admin kurator.

## Sumber

| Kode | Sumber |
|---|---|
| S1 | P11 Pertemuan 11 DSS.SIP117 (tabel tugas Squad 2), dennyjcs.com/dss/pertemuan-11.html |
| S2 | Brief Proyek Capstone SIP117, dennyjcs.com/dss/project.html |
| S3 | GitHub Issue #7, pustahalab/wisata-indonesia |
| S4 | Sprint 1: partner-registration-wireflow/wireflow.png (dokumen Attraction, halaman reviewer VERIFIED/REJECTED) |
| S5 | Sprint 1: mitra-destination_tickets-database/erd/README.md dan erd-nusantarago-mitra-tiket.png (tabel destinations, coordinates POINT, status) |
| S6 | Sprint 1: schema.sql dan mitra-destination_tickets-schema.md (partners, partner_type, legal_doc_url, is_verified) |
| S7 | Diskusi tim Squad 2: syarat dokumen berbeda per kategori mitra |
| S8 | Diskusi tim Squad 2: duplikat terkonfirmasi hanya menolak pengajuan destinasi, bukan akun mitra |

## Dasar dari Sprint 1

Kategori mitra memakai `partner_type` Sprint 1: attraction, tour_agent, accommodation, transport. Field partners yang dipakai: id, user_id, business_name, partner_type, legal_doc_url, bank_account_info, is_verified (pending, verified, rejected), created_at. Tidak ada field baru yang ditambahkan. Jarak dihitung dari destinations.coordinates (POINT) yang tercantum pada ERD Sprint 1.

### Dokumen KYC

Wireflow menyatakan bahwa dokumen disesuaikan dengan jenis usaha yang dipilih. Halaman dokumen yang digambarkan hanya milik Attraction.

| Dokumen Attraction di wireflow | Penanda di wireflow | Dipakai KB sebagai | Aturan |
|---|---|---|---|
| KTP penanggung jawab | tanpa tanda "jika" | wajib | R1, R5 |
| NIB | (jika berlaku) | wajib jika nib_diperlukan = ya | R2, R5 |
| Bukti Hak Pengelolaan / Izin Objek Wisata | tanpa tanda "jika" | wajib | R3, R5 |
| SK Pokdarwis | (jika berlaku), yaitu jika dikelola Kelompok Sadar Wisata | wajib jika sk_pokdarwis_diperlukan = ya | R4, R5 |

Untuk tour_agent, accommodation, dan transport syarat dokumen belum ditentukan. KB tidak menilai kelengkapan dokumen tipe ini dan tidak menolak karena dokumen. Setelah lokasi lolos, pengajuan diserahkan ke admin untuk diperiksa manual (R6 dan R14).

## Istilah status

| Istilah | Nilai | Arti |
|---|---|---|
| status_antrean_kurasi | belum_ditinjau, bukan_duplikat, duplikat_terkonfirmasi, perlu_bukti | Masukan KB. Hasil tinjauan admin atas pengajuan yang ditandai POTENTIAL_DUPLICATE |
| Rekomendasi KB | SETUJUI, REVISI, TOLAK, MENUNGGU_KURASI | Keluaran KB. Tiga yang pertama adalah saran keputusan. MENUNGGU_KURASI berarti KB belum memberi keputusan karena pengajuan menunggu admin |
| Status database | partners.is_verified (pending, verified, rejected), destinations.status (pending, approved, rejected) | Status di database, hanya diubah oleh admin |

Hubungan status antrean kurasi dengan rekomendasi KB:

| Jarak ke destinasi terdekat | status_antrean_kurasi | Rekomendasi KB |
|---|---|---|
| 500 m atau kurang | belum_ditinjau (default saat ditandai) | MENUNGGU_KURASI (R8) |
| 500 m atau kurang | duplikat_terkonfirmasi | TOLAK, hanya pengajuan destinasi ini (R9) |
| 500 m atau kurang | perlu_bukti | REVISI bukti lokasi (R10) |
| 500 m atau kurang | bukan_duplikat | Lokasi lolos, hasil ditentukan dokumen (R12, R13, R14) |
| Lebih dari 500 m | tidak dipakai | Lokasi lolos, hasil ditentukan dokumen (R12, R13, R14) |

Pemetaan rekomendasi ke database:

| Aturan | Rekomendasi | Cakupan | Keterangan |
|---|---|---|---|
| R8 | MENUNGGU_KURASI | pengajuan_destinasi | Pengajuan destinasi tetap berstatus pending (destinations.status pada ERD). Flag POTENTIAL_DUPLICATE dan status antrean dicatat sebagai fakta KB |
| R9 | TOLAK | pengajuan_destinasi | Admin dapat menolak pengajuan destinasi ini saja (destinations.status = rejected pada ERD). partners.is_verified tidak berubah |
| R10 | REVISI | pengajuan_destinasi | Pengajuan dikembalikan ke mitra untuk melengkapi bukti lokasi. destinations.status tetap pending sampai admin memutuskan |
| R12 | SETUJUI | pengajuan_destinasi | Admin dapat menyetujui: partners.is_verified = verified dan destinations.status = approved (ERD) |
| R13 | REVISI | dokumen_mitra | Dokumen dikembalikan ke mitra. Halaman reviewer Sprint 1 hanya memiliki VERIFIED dan REJECTED, sehingga partners.is_verified tetap pending sampai dokumen diperbaiki |
| R14 | MENUNGGU_KURASI | dokumen_mitra | Admin memeriksa manual. Tidak ada penolakan atau persetujuan otomatis |

## Unit keputusan

| Tingkat | Yang dinilai | Aturan |
|---|---|---|
| Dokumen akun mitra (KYC) | partner_type dan dokumen | R1 sampai R6 |
| Pengajuan destinasi | Jarak lokasi, antrean kurasi, hasil | R7 sampai R14 |

TOLAK hanya berlaku untuk satu pengajuan destinasi. partners.is_verified dan destinasi lain milik mitra yang sama tidak terdampak.

## Fakta masukan

| Fakta | Tipe | Nilai | Asal |
|---|---|---|---|
| partner_type | teks | attraction, tour_agent, accommodation, transport | partners.partner_type (Sprint 1) |
| nib_diperlukan | boolean | ya atau tidak | penanda (jika berlaku) pada NIB di wireflow, diisi reviewer |
| sk_pokdarwis_diperlukan | boolean | ya atau tidak | penanda (jika berlaku) pada SK Pokdarwis, yaitu jika dikelola Kelompok Sadar Wisata, diisi reviewer |
| ktp_diunggah | boolean | ya atau tidak | checklist reviewer |
| ktp_lolos_periksa | boolean | ya atau tidak | checklist reviewer |
| nib_diunggah | boolean | ya atau tidak | checklist reviewer |
| nib_lolos_periksa | boolean | ya atau tidak | checklist reviewer |
| izin_pengelolaan_diunggah | boolean | ya atau tidak | checklist reviewer |
| izin_pengelolaan_lolos_periksa | boolean | ya atau tidak | checklist reviewer |
| sk_pokdarwis_diunggah | boolean | ya atau tidak | checklist reviewer |
| sk_pokdarwis_lolos_periksa | boolean | ya atau tidak | checklist reviewer |
| jarak_terdekat_m | angka | meter, dibulatkan 1 desimal | Haversine dari destinations.coordinates (ERD Sprint 1) |
| status_antrean_kurasi | teks | belum_ditinjau, bukan_duplikat, duplikat_terkonfirmasi, perlu_bukti | diisi admin kurator saat meninjau potensi duplikat |

Fakta turunan: ktp_valid, nib_valid, izin_pengelolaan_valid, sk_pokdarwis_valid, dokumen_lengkap, syarat_dokumen_status, status_lokasi, lokasi_lolos, rekomendasi, cakupan, akun_mitra_terdampak.

## Aturan IF-THEN (14 aturan)

| ID | IF | THEN | Jenis | Sumber |
|---|---|---|---|---|
| R1 | ktp_diunggah DAN ktp_lolos_periksa | ktp_valid = ya | Antara | S4 |
| R2 | nib_diunggah DAN nib_lolos_periksa | nib_valid = ya | Antara | S4 |
| R3 | izin_pengelolaan_diunggah DAN izin_pengelolaan_lolos_periksa | izin_pengelolaan_valid = ya | Antara | S4 |
| R4 | sk_pokdarwis_diunggah DAN sk_pokdarwis_lolos_periksa | sk_pokdarwis_valid = ya | Antara | S4 |
| R5 | partner_type = attraction DAN ktp_valid DAN izin_pengelolaan_valid DAN (nib_diperlukan bukan ya ATAU nib_valid) DAN (sk_pokdarwis_diperlukan bukan ya ATAU sk_pokdarwis_valid) | dokumen_lengkap = ya | Antara | S1, S2, S4, S7 |
| R6 | partner_type salah satu dari (tour_agent, accommodation, transport) | syarat_dokumen_status = belum_ditentukan | Antara | S4, S6, S7 |
| R7 | jarak_terdekat_m <= 500 | status_lokasi = POTENTIAL_DUPLICATE; status_antrean_kurasi = belum_ditinjau jika belum diisi admin | Antara | S3, S5 |
| R8 | status_lokasi = POTENTIAL_DUPLICATE DAN status_antrean_kurasi = belum_ditinjau | rekomendasi = MENUNGGU_KURASI; cakupan = pengajuan_destinasi | Akhir | S1, S3 |
| R9 | status_lokasi = POTENTIAL_DUPLICATE DAN status_antrean_kurasi = duplikat_terkonfirmasi | rekomendasi = TOLAK; cakupan = pengajuan_destinasi; akun_mitra_terdampak = tidak | Akhir | S1, S3, S5, S8 |
| R10 | status_lokasi = POTENTIAL_DUPLICATE DAN status_antrean_kurasi = perlu_bukti | rekomendasi = REVISI; cakupan = pengajuan_destinasi | Akhir | S3 |
| R11 | jarak_terdekat_m > 500 ATAU (status_lokasi = POTENTIAL_DUPLICATE DAN status_antrean_kurasi = bukan_duplikat) | lokasi_lolos = ya | Antara | S3 |
| R12 | lokasi_lolos DAN dokumen_lengkap | rekomendasi = SETUJUI; cakupan = pengajuan_destinasi | Akhir | S1, S2 |
| R13 | lokasi_lolos DAN partner_type = attraction DAN dokumen_lengkap bukan ya | rekomendasi = REVISI; cakupan = dokumen_mitra | Akhir | S1, S2, S4 |
| R14 | lokasi_lolos DAN syarat_dokumen_status = belum_ditentukan | rekomendasi = MENUNGGU_KURASI; cakupan = dokumen_mitra | Akhir | S4, S6 |

- Jarak 500 m atau kurang hanya menandai POTENTIAL_DUPLICATE (R7) dan menaruh pengajuan di antrean (R8). Tidak ada penolakan otomatis karena jarak.
- bukan_duplikat berarti admin menilai destinasi berbeda. Tanda dilepas dan pengajuan lanjut (R11).
- business_name dan kemiripan nama tidak dipakai sebagai syarat penolakan.
- Jenis Antara menghasilkan kesimpulan sementara. Jenis Akhir menghasilkan rekomendasi.

## Hasil rekomendasi dan cakupannya

| Hasil | Penyebab (aturan) | Cakupan | Arti |
|---|---|---|---|
| SETUJUI | Lokasi lolos dan dokumen Attraction lengkap (R12) | pengajuan_destinasi | Admin dapat menyetujui |
| REVISI | Dokumen Attraction belum valid (R13) | dokumen_mitra | Mitra melengkapi dokumen |
| REVISI | Admin meminta bukti lokasi (R10) | pengajuan_destinasi | Mitra memperbaiki pengajuan itu |
| TOLAK | Admin mengonfirmasi duplikat (R9) | pengajuan_destinasi | Hanya pengajuan itu, akun mitra tidak terdampak |
| MENUNGGU_KURASI | Potensi duplikat belum ditinjau (R8) | pengajuan_destinasi | Menunggu tinjauan admin, belum keputusan |
| MENUNGGU_KURASI | Syarat dokumen tipe mitra belum ditentukan (R14) | dokumen_mitra | Admin memeriksa manual |

## Certainty Factor

CF biner. Setiap aturan punya cf = 1.0 dan setiap kesimpulan yang muncul bernilai 1.0, karena fakta dan aturan bersifat pasti (menyala atau tidak).

## Rumus Haversine

d = 2 x R x arcsin( akar( sin kuadrat(Δφ/2) + cos φ1 x cos φ2 x sin kuadrat(Δλ/2) ) )

R = 6.371.000 m. φ adalah lintang dan λ adalah bujur dalam radian. Hasil dibulatkan 1 desimal. Jarak tepat 500,0 m termasuk POTENTIAL_DUPLICATE. Nilai jarak_terdekat_m = 999999 dipakai jika belum ada destinasi pembanding.

## Asumsi desain

1. Kelengkapan dokumen dinilai dari checklist reviewer (ktp_diunggah, ktp_lolos_periksa, dan seterusnya) karena Sprint 1 hanya menyimpan satu legal_doc_url.
2. KTP penanggung jawab dan bukti hak pengelolaan atau izin objek wisata dibaca sebagai dokumen wajib Attraction karena tidak bertanda jika berlaku di wireflow. Penanda nib_diperlukan dan sk_pokdarwis_diperlukan diisi reviewer.
3. Jarak dihitung terhadap destinasi yang sudah ada di tabel destinations (ERD Sprint 1).
