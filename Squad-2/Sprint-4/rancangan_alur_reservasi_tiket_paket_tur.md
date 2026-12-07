# Draft Rancangan: Reservasi Tiket dari Booking Paket Tur

**Issue:** [#17 — Sistem Kuota Rombongan Tur & Konfirmasi Booking Tiket Masuk](https://github.com/pustahalab/wisata-indonesia/issues/17)  
**Pemilik fitur:** Squad 2  
**Status dokumen:** Draft untuk dibahas; keputusan terbuka ditandai di bagian akhir.

## 1. Tujuan fitur

Setelah pembayaran paket tur berhasil, sistem mencatat tiket masuk yang diperlukan rombongan. Pengelola destinasi dapat melihat konfirmasi reservasi itu di portal mitra. Kuota tiket yang tersedia untuk tanggal kunjungan ikut berkurang dalam perhitungan sistem.

Draft ini memakai skema yang sudah ada di blueprint sebagai dasar. Draft ini tidak mengasumsikan database lokal atau server database baru.

## 2. Bedakan paket, isi paket, booking, dan tiket

| Data | Tabel | Maksudnya |
|---|---|---|
| Paket yang dijual agen | `tour_packages` | Produk paket, seperti judul, agen pemilik, tipe trip, durasi, rentang peserta, harga dasar, dan itinerary. |
| Destinasi/layanan yang menyusun paket | `package_items` | Tabel pivot yang menghubungkan paket dengan destinasi, kamar, dan transportasi. SQL awal Squad 3 menambahkan `day_number` dan `sort_order`; blueprint tingkat tinggi tidak merinci kolom tersebut. |
| Transaksi pembelian | `bookings` | Satu transaksi dengan `booking_code` dan `status`, misalnya `unpaid`, `paid`, atau `confirmed`. Status berada di booking induk. |
| Item dalam transaksi | `booking_items` | Baris yang menghubungkan transaksi dengan paket, tiket, atau layanan melalui `booking_id`, `item_type`, dan `item_reference_id`. Tabel ini sendiri tidak memiliki kolom status. |
| Jenis tiket untuk suatu destinasi | `destination_tickets` | Tiket spesifik, misalnya tiket domestik weekday, dengan harga dan kapasitas `daily_quota`. |

**Relasi utamanya:** `booking_items.item_reference_id` berisi ID `tour_packages` ketika `item_type = 'package'`. `package_items.package_id` menunjuk ke paket tersebut. Setelah tiket rombongan disiapkan, baris `booking_items` bertipe `ticket` menunjuk ke ID `destination_tickets`.

Jadi, `booking_items` tidak menyimpan `package_items.id` pada alur dasar ini. Ia menyimpan item yang dibeli dalam booking. `package_items` dipakai untuk membaca destinasi yang terkandung dalam paket.

## 3. Contoh data sebelum dan sesudah pembayaran

Misalkan paket `PKG-1` milik agen `AGENT-2` mengunjungi `DEST-1` pada hari pertama. Booking `BOOK-9` adalah untuk rombongan 12 orang dengan tanggal mulai 20 Desember 2026.

### Definisi paket

```text
tour_packages
  id=PKG-1, partner_id=AGENT-2, title=Wisata Contoh 2 Hari,
  duration_days=2, base_price=..., itinerary_details=...

package_items
  package_id=PKG-1, item_type=destination,
  destination_id=DEST-1, day_number=1, sort_order=1
```

### Booking sebelum dibayar

```text
bookings
  id=BOOK-9, booking_code=NG-0009, status=unpaid

booking_items
  booking_id=BOOK-9, item_type=package,
  item_reference_id=PKG-1, visit_date=2026-12-20, quantity=12
```

Untuk contoh ini, `quantity=12` diasumsikan sebagai jumlah peserta pada item paket. Blueprint belum menjelaskan secara eksplisit apakah `quantity` untuk item bertipe `package` berarti jumlah paket atau jumlah peserta. Ini perlu dikonfirmasi.

### Saat checkout sebelum pembayaran

Dokumen arsitektur meminta Redis Redlock dengan TTL 15 menit dan memberi contoh pencegahan race condition untuk kuota tiket/kamar. Blueprint alur bundling juga meminta lock sementara untuk inventaris seperti kamar, kursi transportasi, dan kuota paket. Untuk issue ini, penggunaan lock pada tiket dan tanggal kunjungan selaras dengan rancangan arsitektur, tetapi penerapannya perlu dikoordinasikan dengan Squad 5. Lock mencegah dua rombongan mengambil kuota terakhir bersamaan; lock sementara belum dihitung sebagai tiket terjual.

### Setelah Squad 5 mengonfirmasi pembayaran

Squad 5 mengirim event pembayaran yang membawa `booking_id`:

```json
{
  "event_type": "payment.succeeded",
  "event_id": "EVENT-501",
  "booking_id": "BOOK-9",
  "payment_id": "PAYMENT-40",
  "paid_at": "2026-12-10T14:32:00+07:00"
}
```

Squad 2 memakai `booking_id` untuk mencari booking, item paket, itinerary, tanggal mulai, dan jumlah peserta. Setelah pembayaran berhasil dan kuota dikonfirmasi, untuk setiap kunjungan yang memerlukan tiket masuk sistem membuat item tiket:

```text
booking_items
  booking_id=BOOK-9, item_type=ticket,
  item_reference_id=TICKET-5, visit_date=2026-12-20, quantity=12
```

`TICKET-5` harus merupakan ID baris di `destination_tickets`, bukan ID destinasi. Bila itinerary memakai nomor hari, tanggal kunjungan dapat dihitung dari tanggal mulai booking dan `day_number`; aturan inklusif tanggal mulai perlu dikonfirmasi.

Jika pembayaran gagal atau kedaluwarsa, booking tidak menjadi `paid`/`confirmed`, tidak dihitung sebagai tiket terjual, dan lock sementara dilepas. Item `booking_items` tidak memiliki status sendiri; status transaksi dibaca dari `bookings.status`.

## 4. Cara menghitung kuota

`destination_tickets.daily_quota` diperlakukan sebagai **kapasitas**, misalnya 100 tiket. Sistem menghitung tiket terpakai dari jumlah item `ticket` untuk ID tiket dan tanggal kunjungan yang sama pada booking berstatus `paid` atau `confirmed`.

```text
sisa kuota = daily_quota - jumlah tiket terpakai pada tanggal tersebut
```

Contoh: kapasitas `TICKET-5` adalah 100, lalu ada booking berbayar untuk 12 tiket pada 20 Desember. Kuota yang tersedia untuk tiket dan tanggal itu menjadi 88. Nilai kapasitas `daily_quota` tidak perlu diganti menjadi 88.

Rumus dan status yang dihitung mengikuti contoh kuota dalam dokumen arsitektur. Query sebaiknya memastikan `booking_items.item_type = 'ticket'`, agar yang dijumlahkan memang baris tiket. Pembaruan status booking dan pencatatan item tiket harus dilakukan dengan aman agar event pembayaran yang dikirim ulang tidak menggandakan tiket.

Dokumen arsitektur meminta Redis Redlock dengan TTL 15 menit serta transaksi database `SERIALIZABLE` untuk menghindari race condition. Lock melindungi checkout sementara; baris tiket pada booking berstatus `paid`/`confirmed` menjadi catatan tiket terjual.

## 5. Data yang ditampilkan ke pengelola

Portal mitra menampilkan satu baris per tiket/destinasi/tanggal, atau mengelompokkan baris-baris itu di bawah kode booking. Minimal informasinya:

- kode booking dan nama paket;
- nama agen perjalanan;
- destinasi dan nama/jenis tiket;
- tanggal kunjungan;
- jam kunjungan jika tersedia;
- jumlah tiket;
- status booking (`paid`/`confirmed`); blueprint tidak mendefinisikan status terpisah pada `booking_items`.

Data dapat dibentuk dengan membaca item tiket di `booking_items`, status pada `bookings`, tiket dan destinasi dari `destination_tickets`/`destinations`, serta paket dan agen dari item paket di booking → `tour_packages` → `partners`.

Issue #17 meminta pengelola menerima konfirmasi. Tombol persetujuan manual, penolakan, atau alur notifikasi eksternal belum termasuk keputusan draft ini.

## 6. Batas integrasi antar-squad

### Yang dibutuhkan dari Squad 3

- `booking_id` yang merujuk ke transaksi pembelian paket;
- cara menemukan `package_id` dari `booking_items`;
- jumlah peserta booking dan tanggal mulai kunjungan;
- itinerary konsisten berisi destinasi, hari, dan jam;
- cara menentukan tiket `destination_tickets.id` untuk setiap destinasi paket yang menyertakan tiket masuk.

Blueprint awal memiliki itinerary JSONB pada `tour_packages.itinerary_details`, sekaligus relasi destinasi melalui `package_items`. Squad 3 perlu menyatakan sumber utama data destinasi/jadwal agar Squad 2 tidak membaca dua salinan yang berbeda.

### Yang dibutuhkan dari Squad 5

Format event di bawah ini adalah usulan integrasi internal, bukan format yang ditentukan blueprint. Blueprint menetapkan webhook payment gateway di `/api/v1/payments/webhook`; Squad 5 perlu mengonfirmasi bagaimana hasil webhook terverifikasi diteruskan ke Squad 2.

- Event `payment.succeeded` atau `payment.failed`;
- `event_id` unik dan `booking_id`;
- event sukses hanya dikirim setelah status pembayaran terverifikasi;
- perilaku retry/idempotensi supaya event yang terkirim ulang tidak membuat reservasi ganda;
- koordinasi penggunaan lock inventaris sementara 15 menit dan pelepasannya jika pembayaran gagal/kedaluwarsa, sesuai alur blueprint.

Jika semua squad mengakses database bersama, `booking_id` cukup menjadi kunci rujukan event, selama detail booking sudah tersimpan dan dapat dibaca Squad 2.

### Yang dikerjakan Squad 2

- membaca booking berbayar dan detail paket;
- menentukan tiket dan tanggal berdasarkan itinerary serta aturan ticket mapping;
- membuat catatan item tiket yang menjadi dasar penghitungan kuota;
- menyediakan data reservasi untuk portal mitra;
- mencegah pemrosesan event ganda dan kuota melebihi kapasitas.

## 7. Hal yang perlu diputuskan sebelum implementasi final

1. Apakah `booking_items.quantity` pada item paket berarti jumlah peserta atau jumlah paket? Jika bukan jumlah peserta, di mana pax disimpan?
2. Apakah tiket masuk selalu termasuk dalam harga paket? Jika iya, bagaimana pencatatan item tiket menghindari harga booking dihitung dua kali? Kolom harga pada `booking_items` bersifat wajib.
3. Bagaimana itinerary destinasi dipetakan ke `destination_tickets.id` jika satu destinasi memiliki beberapa jenis tiket?
4. Mana sumber utama itinerary: `tour_packages.itinerary_details` atau `package_items`?
5. Apakah `day_number = 1` berarti tanggal mulai booking? Apakah jam itinerary adalah jam masuk tiket atau jam aktivitas paket?
6. Apakah status booking setelah tiket berhasil dicatat tetap `paid` atau berubah menjadi `confirmed`, dan siapa yang mengubahnya?
7. Apa aturan saat booking direfund/dibatalkan setelah tiket tercatat: apakah kuota dilepas kembali?
8. Apakah pengelola hanya melihat reservasi atau perlu menyetujui/menolak?
9. Jika pembayaran sukses setelah lock 15 menit kedaluwarsa, bagaimana sistem memastikan tiket masih tersedia sebelum mengonfirmasi booking?

## 8. Acuan lokal

- [Blueprint produk](../../blueprint_pengembangan_aplikasi_wisata_nusantarango.md)
- [Dokumen arsitektur dan skema database](../../docs/dokumen_arsitektur_dan_spesifikasi_teknis_nusantarago.md)
- [SQL skema awal Squad 3](../../Squad-3/Sprint%201/SQL/nusantarago_sprint1.sql)
- [Issue #17 Squad 2](https://github.com/pustahalab/wisata-indonesia/issues/17)
- [Issue #18 Squad 3](https://github.com/pustahalab/wisata-indonesia/issues/18)
