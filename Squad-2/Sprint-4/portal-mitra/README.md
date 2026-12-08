# Portal Mitra — Tampilan Reservasi Tiket Rombongan (Issue #17, Sprint 4)

Halaman untuk pengelola destinasi melihat reservasi tiket dari booking paket tur yang sudah dibayar:
kode booking, paket, agen, destinasi, jenis tiket, tanggal/jam kunjungan, jumlah tiket, dan status.
Ini bagian tampilan dari Issue #17; backend ada di `../production-api` (dan prototipe di `../demo`).

App ini berdiri sendiri (punya `package.json` sendiri) dan memakai gaya yang sama dengan portal Sprint 3.

## Menjalankan
```bash
cd Squad-2/Sprint-4/portal-mitra
npm ci
npm run dev                 # buka http://localhost:3000  (otomatis ke /partner/reservations)
npm run typecheck && npm run lint && npm test
```
Di mode development ada tautan contoh `?state=empty` dan `?state=error`.

## Memakai API produksi
Salin `.env.example` menjadi `.env.local`, lalu isi:
```
RESERVATIONS_SOURCE=api
RESERVATIONS_API_URL=http://localhost:3100/api/v1
RESERVATIONS_PARTNER_ID=<UUID mitra pengelola>
```
Hanya `lib/reservation-service.ts` dan `lib/reservation-mapper.ts` yang perlu disentuh.

## Struktur
| Folder | Isi |
|---|---|
| `app/partner/reservations/` | halaman, loading, gaya |
| `components/reservations/` | daftar reservasi dan label status |
| `lib/` | tipe, adapter data, pemeta respons API, format tanggal, label status, mock |
| `tests/` | tes mapper, format, dan tampilan |

## Catatan integrasi
- Endpoint produksi: `GET /api/v1/partners/{partnerId}/ticket-reservations` (respons `{ items: [...] }`). Demo API memakai `/partners/:id/reservations` (array), jadi tidak bisa langsung dipakai dengan `RESERVATIONS_SOURCE=api`.
- API belum mengirim `payment_status` dan `confirmed_at`. Mapper menurunkan pembayaran dari `status` (paid/confirmed) dan membiarkan waktu konfirmasi kosong (tampil `—`).
- `visit_time` boleh null; format jam final belum disepakati (mapper memotong ke HH:mm).
- Tampilan per baris tiket/tanggal, belum dikelompokkan per booking.
- Belum ada tombol persetujuan/penolakan. Autentikasi mitra masih PENDING-DECISION (lihat `app/partner/layout.tsx`); ID mitra sementara dari env.
