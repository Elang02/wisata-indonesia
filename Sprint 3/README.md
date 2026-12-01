# NusantaraGo — Partner Registration & Curator Dashboard (Issue #12)

Aplikasi Next.js App Router untuk demo lokal pendaftaran mitra, pengumpulan dokumen, dan pemeriksaan KYC oleh admin/kurator. Frontend **sudah terhubung ke Mock Backend lokal** melalui Next.js Server Actions dan endpoint dokumen. Aplikasi ini **belum terhubung ke backend produksi, Supabase, PostgreSQL, MySQL, atau layanan penyimpanan cloud**.

## Teknologi dan kebutuhan

- Next.js 16.4.6 (App Router), React 19, TypeScript
- Tailwind CSS
- Vitest, Testing Library, ESLint
- Node.js **22.22.2 atau lebih baru** (kebutuhan gabungan dependency Next.js dan tool pengujian; Next.js sendiri membutuhkan minimal 20.9)
- npm

## Instalasi dan menjalankan demo

Jalankan perintah dari direktori `apps/admin-partner`:

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Di PowerShell, gunakan `Copy-Item .env.example .env.local` untuk membuat file environment lokal. Pastikan `.env.local` berisi:

```dotenv
KYC_DEMO=true
```

Buka `http://localhost:3000`. Demo hanya diaktifkan jika `KYC_DEMO=true` dan `NODE_ENV` bukan `production`. Jangan mengekspos server demo ke jaringan publik dan gunakan data/dokumen dummy saja.

## Cara kerja aplikasi

| Route | Fungsi |
|---|---|
| `/` | Halaman awal |
| `/partner/register` | Wizard pendaftaran mitra |
| `/partner/status` | Status pengajuan terbaru pada browser pemohon |
| `/admin/reviews` | Daftar dan filter pengajuan |
| `/admin/reviews/[id]` | Detail dokumen dan keputusan reviewer |

### Mock Backend lokal

- `lib/partner-service.ts` adalah adapter frontend yang memanggil fungsi di `lib/mock/actions.ts`.
- Pendaftaran divalidasi ulang di server, kemudian disimpan ke `.mock-data/kyc.json`. Nama usaha, jenis mitra, status, waktu, alasan penolakan, daftar dokumen, byte dokumen, dan metadata file disimpan; data rekening hanya divalidasi dan tidak disimpan.
- File disimpan sebagai Base64 bersama metadata nama file dan MIME yang sudah dideteksi dari signature byte. File aktual tidak diganti dengan dummy content.
- Penulisan file JSON menggunakan file sementara dan rename. Cookie `kyc_demo_id` menghubungkan browser pemohon dengan pengajuan terakhir.
- Dokumen disajikan melalui `GET /api/mock/documents/[id]/[key]`. PDF, PNG, JPEG, GIF, dan WebP yang signature-nya dikenali dapat dibuka inline. SVG, HTML, dan format tak dikenal disajikan sebagai `application/octet-stream` dan selalu diunduh sebagai lampiran; MIME dari browser tidak dipercaya untuk format tersebut. Response memakai `nosniff` dan `no-store`.
- Batas demo: maksimum 200 KB per dokumen; file kosong dan MIME yang tidak cocok dengan signature format yang dikenali ditolak. Format tak dikenal tetap dapat diunggah, tetapi hanya disajikan sebagai unduhan generik (`application/octet-stream`), bukan dipratinjau. Nama file disanitasi dan ekstensi disesuaikan dengan tipe aktual.
- Reviewer dapat menetapkan `verified` atau `rejected`; alasan penolakan wajib diisi. Keputusan final tidak dapat diubah melalui demo.

### Penyimpanan dokumen dan data

Data pengajuan dan dokumen berada di file lokal `.mock-data/kyc.json` pada mesin yang menjalankan aplikasi. Folder tersebut otomatis dibuat saat data pertama disimpan dan sudah masuk `.gitignore`. Ini bukan object storage atau database produksi. Base64 hanya berada di penyimpanan lokal server dan tidak disertakan pada respons daftar/detail pengajuan publik.

## Aturan jenis mitra

Aturan berikut adalah **aturan demo yang saat ini tertanam di `lib/partner-types.ts`**, bukan konfirmasi aturan hukum atau kebijakan final:

| Jenis mitra | Dokumen wajib pada demo | Dokumen opsional pada demo |
|---|---|---|
| Attraction | KTP penanggung jawab; bukti hak pengelolaan/izin objek wisata | NIB; SK Pokdarwis |
| Tour Agent | KTP; NIB; izin operasional agen perjalanan | — |
| Accommodation | KTP; NIB; izin operasional akomodasi | — |
| Transport | KTP; NIB; izin operasional transportasi | — |

Persyaratan untuk Tour Agent, Accommodation, dan Transport, serta status keberlakuan NIB/SK Pokdarwis perlu dikonfirmasi MS/PO. Jangan menganggap tabel demo sebagai keputusan bisnis atau nasihat hukum.

**KYC dan kurasi destinasi adalah hal berbeda.** Issue #12 saat ini menyediakan status pemeriksaan KYC (`pending`, `verified`, `rejected`). Sistem tidak mengimplementasikan status kurasi destinasi, alur REVISI, checklist persetujuan per dokumen, atau pengajuan ulang.

## Environment dan keamanan

- `.env.example` hanya memuat `KYC_DEMO=true` sebagai contoh konfigurasi lokal.
- `.env.local` bersifat lokal, diabaikan Git, dan tidak boleh dimasukkan ke ZIP untuk GitHub.
- Demo otomatis dinonaktifkan ketika `NODE_ENV=production`.
- Saat ini **belum ada autentikasi dan otorisasi** untuk area admin, Server Actions, maupun endpoint dokumen. Menyembunyikan tombol atau menampilkan peringatan UI bukan kontrol akses.
- Karena itu, setiap orang yang dapat mengakses instance demo berpotensi membaca pengajuan/dokumen dan memanggil keputusan admin. Jalankan hanya di localhost dengan data dummy.
- Sebelum produksi, wajib menambahkan autentikasi, pemeriksaan role/otorisasi di setiap Server Action dan endpoint, penyimpanan dokumen privat dengan kontrol akses, audit log, rate limiting, kebijakan retensi, serta backend/database produksi yang disetujui. Lakukan threat modeling dan pengujian keamanan sebelum deployment.

## Perintah pemeriksaan

```bash
npm run test       # Unit tests
npm run typecheck  # TypeScript
npm run lint       # ESLint
npm run build      # Production build
```

## Struktur utama

```text
app/                    App Router, halaman, dan API dokumen
components/             Wizard registrasi, dashboard, status, dan UI
lib/partner-types.ts    Tipe data dan persyaratan dokumen demo
lib/partner-service.ts  Adapter service frontend
lib/mock/actions.ts     Server Actions Mock Backend
lib/mock/repository.ts  Penyimpanan JSON lokal
lib/mock/document-meta.ts Deteksi signature dan sanitasi nama dokumen
tests/                  Unit tests dan pengujian endpoint
README-MOCK.md          Panduan ringkas demo lokal
```

## Batasan dan status implementasi

Belum tersedia backend produksi, database terkelola, login/role admin, otorisasi, penyimpanan cloud, verifikasi keabsahan dokumen otomatis, REVISI, pengajuan ulang, checklist per dokumen, atau workflow kurasi destinasi. `lib/pending-decisions.ts` mencatat beberapa keputusan yang masih menunggu konfirmasi tim.
