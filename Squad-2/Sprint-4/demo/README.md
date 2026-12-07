# Demo API Reservasi Tiket Paket Tur

Demo lokal untuk memperlihatkan alur Issue #17 sesuai cakupan Sprint 4: menerima konfirmasi booking paket tur, mengecek sisa kuota per tanggal, memotong kuota (membuat baris tiket), dan menampilkannya di portal pengelola destinasi.

Server memakai Node.js bawaan tanpa dependency tambahan. Data contoh disimpan di memory dan kembali ke awal saat server restart.

## Jalankan

Dari PowerShell, masuk ke folder `demo` lalu jalankan:

```powershell
node server.js
```

Buka <http://localhost:4174/checkout> untuk simulasi konfirmasi/pembatalan booking paket tur, lalu buka <http://localhost:4174> untuk melihat daftar reservasi di portal pengelola.

Contoh booking:

- `BOOK-001` berisi 12 peserta untuk 20 Desember 2026. Klik **Simulasikan pembayaran sukses** untuk mengecek dan memotong 12 kuota `TICKET-01`, lalu cek portal pengelola.
- `BOOK-002` berisi 4 peserta. Klik **Simulasikan pembayaran gagal** untuk membatalkan booking tanpa memotong kuota tiket.

## API demo

### Daftar booking contoh

```http
GET /api/v1/demo/bookings
```

### Konfirmasi booking & potong kuota tiket

```http
POST /api/v1/bookings/BOOK-001/confirm-tickets
Content-Type: application/json

{
  "payment_ref": "PAY-001"
}
```

### Batalkan booking (pembayaran gagal)

```http
POST /api/v1/bookings/BOOK-002/cancel
```

### Daftar reservasi untuk portal mitra

```http
GET /api/v1/partners/PARTNER-DEST-01/reservations
```

### Sisa kuota untuk tiket dan tanggal

```http
GET /api/v1/tickets/TICKET-01/availability?visit_date=2026-12-20
```

## Susunan file

- `server.js` — memulai HTTP server.
- `src/data/store.js` — data contoh in-memory (`bookings`, `bookingItems`, `tourPackages`, `tickets`, `destinations`, `partners`).
- `src/services/package-booking.js` — membaca paket dan menghitung kebutuhan tiket per tanggal kunjungan.
- `src/services/inventory.js` — menghitung kuota terjual dan sisa kuota per tiket dan tanggal.
- `src/services/confirm-tickets.js` — konfirmasi booking (cek + potong kuota secara idempoten) dan pembatalan booking.
- `src/services/partner-reservations.js` — menyaring reservasi yang tampil untuk mitra destinasi.
- `src/http/app.js` — routing REST API dan file statis.
- `test/confirm-tickets.test.js` — unit test alur konfirmasi, idempotensi, out-of-stock, pembatalan, dan filter mitra.

## Tes & cek sintaks

```powershell
node --test
node --check server.js
```
