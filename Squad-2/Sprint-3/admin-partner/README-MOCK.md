# Issue #12 — Panduan Mock Backend lokal

Aplikasi pada `apps/admin-partner` memiliki frontend yang terhubung ke Mock Backend lokal melalui Next.js Server Actions. Backend ini hanya untuk demo dan **bukan** backend produksi.

## Menjalankan

```powershell
cd apps/admin-partner
npm ci
Copy-Item .env.example .env.local
npm run dev
```

`.env.local` harus berisi `KYC_DEMO=true`. Buka URL localhost yang dicetak Next.js. Demo otomatis nonaktif jika `NODE_ENV=production`. Jangan gunakan jaringan publik atau dokumen KYC asli.

## Alur demo

1. Buka `/partner/register`, pilih jenis mitra, isi data usaha, unggah dokumen yang diminta, setujui pernyataan, lalu kirim.
2. Pengajuan disimpan oleh server ke `.mock-data/kyc.json`; status awal adalah `pending`. Data rekening hanya divalidasi dan tidak disimpan.
3. Buka `/admin/reviews`, pilih pengajuan, dan buka dokumen yang tersedia.
4. Reviewer dapat memilih `verified` atau `rejected`. Penolakan wajib disertai alasan.
5. Status final tersimpan dan tetap ada setelah refresh. Keputusan final tidak dapat diubah lewat demo.
6. Pemohon dapat melihat status pengajuan terakhir melalui `/partner/status` pada browser yang sama.

## File dan validasi

- File asli disimpan sebagai Base64 di `.mock-data/kyc.json`, bersama metadata nama dan MIME yang ditentukan server.
- Batas ukuran adalah 200 KB per file. File kosong, MIME yang tidak cocok dengan signature format yang dikenali ditolak. Format tak dikenal tetap disimpan sebagai `application/octet-stream` dan hanya diunduh sebagai lampiran.
- PDF, PNG, JPEG, GIF, dan WebP dikenali untuk preview. Format lain, termasuk SVG dan HTML, tetap dapat disimpan sebagai unduhan generik dan tidak pernah dirender inline.
- PDF dan gambar yang dikenali dapat ditampilkan inline. Endpoint menggunakan `X-Content-Type-Options: nosniff` dan `Cache-Control: no-store`; format lain tidak dirender inline.
- Record lama yang tidak memiliki `fileMeta` tetap dapat disajikan; nama file dibuat dari kunci dokumen dan ekstensi yang dideteksi dari byte.

## Lokasi penyimpanan

`lib/mock/repository.ts` menyimpan data di `.mock-data/kyc.json` pada mesin lokal. Folder ini diabaikan Git. Jangan menghapus folder tersebut bila data demo masih diperlukan. Jangan memasukkan folder itu ke ZIP GitHub.

## Persyaratan jenis mitra

Aturan yang berjalan saat ini berada di `lib/partner-types.ts`: Attraction mewajibkan KTP dan bukti hak pengelolaan/izin, dengan NIB dan SK Pokdarwis opsional. Tour Agent, Accommodation, dan Transport pada implementasi demo mewajibkan KTP, NIB, dan izin operasional sesuai jenis. Aturan untuk tiga tipe terakhir serta keberlakuan dokumen tertentu tetap perlu persetujuan MS/PO; aturan demo bukan keputusan hukum final.

Status KYC tidak sama dengan status kurasi destinasi. Belum ada workflow REVISI, checklist per dokumen, pengajuan ulang, atau kurasi destinasi.

## Batas keamanan

Tidak ada autentikasi atau otorisasi admin. Server Actions dan endpoint dokumen bukan sistem akses privat. Siapa pun yang dapat mengakses instance demo berpotensi melihat data dan melakukan keputusan. Gunakan hanya localhost dan data dummy.

Sebelum produksi, implementasikan login, role-based authorization yang diperiksa di server pada setiap aksi/endpoint, penyimpanan dokumen privat, audit log, rate limiting, kebijakan retensi, dan backend/database produksi yang disetujui. Jangan menganggap demo ini siap produksi.

## Pemeriksaan otomatis

```bash
npm run test
npm run typecheck
npm run lint
npm run build
```
