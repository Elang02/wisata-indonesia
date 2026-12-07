# Squad 2 Sprint 4 — Reservation REST API

REST API terpisah dari `demo/` untuk integrasi modul konfirmasi kuota tiket rombongan (Issue #17) ke backend NusantaraGo. API memakai NestJS dan PostgreSQL sesuai skema blueprint.

> Fitur inventory hold sementara 15 menit (Redis Redlock) merupakan target **Sprint 5** (Issue #30) dan sengaja belum dimasukkan di sini agar implementasi Sprint 4 tetap fokus pada penerimaan konfirmasi, pengecekan kuota, dan pemotongan kuota tiket.

## Status dan batas integrasi

Ini adalah modul siap integrasi terhadap PostgreSQL NusantaraGo (tabel `bookings`, `booking_items`, `tour_packages`, `package_items`, `destination_tickets`, `destinations`, `partners`). Saat diintegrasikan ke monolit/gateway utama, autentikasi JWT dan otorisasi `partner_id` dipasang di layer gateway/auth modul bersama.

## Menjalankan

Gunakan Node.js 20 atau lebih baru. Salin `.env.example` menjadi `.env`, isi `DATABASE_URL`, lalu jalankan:

```powershell
npm install
npm run build
npm run start:dev
```

Health check: `GET http://localhost:3100/api/v1/health`.

## REST contract

Semua tanggal memakai `YYYY-MM-DD`; semua ID memakai UUID database NusantaraGo.

### 1. Konfirmasi tiket rombongan & potong kuota

`POST /api/v1/bookings/{booking_id}/confirm-tickets`

```json
{
  "payment_ref": "PAY-MIDTRANS-001",
  "items": [
    { "ticket_id": "UUID-destination-ticket", "visit_date": "2026-12-20", "quantity": 12 }
  ]
}
```

Proses dalam satu transaksi PostgreSQL:
1. Mengunci baris `bookings` (`FOR UPDATE`). Jika sudah `confirmed`, mengembalikan hasil idempoten tanpa memotong kuota ulang.
2. Memvalidasi bahwa tiket aktif sesuai destinasi dan tanggal itinerary dari `package_items`.
3. Mengunci baris `destination_tickets` (`ORDER BY id FOR UPDATE`) lalu mengecek `daily_quota - SUM(sold) >= quantity` pada tanggal kunjungan tersebut.
4. Menulis baris `booking_items` bertipe `ticket` (`price_per_unit = 0`, `subtotal = 0` agar harga paket tidak ditagih dua kali) dan mengubah status `bookings` menjadi `confirmed`.

### 2. Cek sisa kuota tiket

`GET /api/v1/tickets/{ticket_id}/availability?visit_date=2026-12-20`

Mengembalikan `daily_quota`, `sold`, dan `available`. Nilai `daily_quota` tidak dimutasi.

### 3. Daftar reservasi untuk portal mitra pengelola

`GET /api/v1/partners/{partner_id}/ticket-reservations?from=2026-12-01&to=2026-12-31`

Mengembalikan reservasi tiket berstatus `paid`/`confirmed` untuk destinasi dengan `destinations.managed_by_partner_id = partner_id`, lengkap dengan kode booking, nama paket, nama agen, jenis tiket, tanggal/jam kunjungan, dan jumlah tiket.

## Tes & cek sintaks

```powershell
npm run typecheck
npm run build
```
