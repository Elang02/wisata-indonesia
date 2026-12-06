# Kamus Fitur — Data Latih/Uji k-NN (Sprint 4 · M3 · Issue #16)

Sumber: `Squad-1/sprint-3/destinasi_bersih.csv` (195 destinasi, hasil preprocessing Sprint 3).
> **Data sintetis.** Nama, provinsi, dan subkategori berasal dari sumber PDF; rating, ulasan, harga, dan label dibangkitkan untuk menguji metode. Angka metrik karenanya membuktikan metode berjalan, bukan kualitas rekomendasi di dunia nyata.

## Berkas

| Berkas | Isi | Baris |
|---|---|---|
| `dataset_knn.csv` | Seluruh data dengan kolom yang dipakai model | 195 |
| `train.csv` | Data latih (70%) | 136 |
| `test.csv` | Data uji (30%) | 59 |

## Kolom

| Kolom | Peran | Arti | Rentang | Padanan di `schema.sql` |
|---|---|---|---|---|
| `id` | Pengenal | Kode destinasi (D001, D002, ...) | - | - |
| `nama` | Pengenal | Nama destinasi | - | `destinations.name` |
| `rating` | **Fitur** | Rating rata-rata 1-5 | 2,9 - 5,0 (median 4,4) | `destinations.rating_avg` |
| `jumlah_ulasan` | Pembantu | Jumlah ulasan, pengganti "kunjungan" | 10 - 13.731 (median 357) | `destinations.review_count` |
| `log_ulasan` | **Fitur** | `log(1 + jumlah_ulasan)` | 2,40 - 9,53 (median 5,88) | - |
| `harga_tiket` | **Fitur** | Harga tiket dewasa (rupiah), 0 = gratis | 0 - 158.000 (median 16.000) | `destination_tickets` (Squad 2) |
| `label` | **Target** | 1 = layak direkomendasikan, 0 = belum | 1: 127, 0: 68 | berasal dari `terverifikasi` |

Model memakai tiga fitur: **rating, log_ulasan, harga_tiket** (sesuai ketentuan dosen: rating x kunjungan x harga).

## Keputusan preprocessing dan alasannya

| Keputusan | Alasan |
|---|---|
| Label dari `terverifikasi` (Ya = 1, Tidak = 0) | Sudah tersedia di data Sprint 3, dan artinya dekat dengan "layak tampil di rekomendasi". |
| Kolom `status` **tidak dipakai** | Bocor ke label: `approved` pasti terverifikasi, sedangkan `draft`, `pending`, `rejected` pasti belum. (Catatan yang sama ada di README Oda Sprint 3.) |
| `jumlah_ulasan` diubah dengan `log1p` | Sangat miring: median 357 tetapi maksimum 13.731. Tanpa log, beberapa destinasi sangat ramai mendominasi jarak k-NN. |
| Tidak ada nilai kosong yang perlu diisi | Sudah ditangani di preprocessing Sprint 3 (median per kategori). |
| Pembagian 70:30, terstratifikasi, `random_state=42` | Proporsi label sama di data latih dan uji (latih 89:47, uji 38:21), dan pembagian bisa diulang. |
| **Normalisasi tidak dilakukan di tahap ini** | Scaler harus dipelajari hanya dari data latih. Jika dipelajari dari seluruh data, informasi data uji bocor ke latihan (kebocoran data). Normalisasi dikerjakan di Fase 2 lewat pipeline model. |

## Catatan keterbatasan
- Label `terverifikasi` dibangkitkan dari aturan kualitas ditambah sekitar 8% noise (lihat kamus kolom Sprint 3), sehingga model sebagian "menebak ulang" aturan itu.
- Pembagian hanya menghasilkan 59 data uji, jadi satu kesalahan prediksi mengubah akurasi sekitar 1,7 poin persentase. Hasil evaluasi perlu dibaca dengan hati-hati.

## Catatan fitur "kunjungan"

Ketentuan P13 menyebut fitur *rating × kunjungan × harga*. Data destinasi Sprint 3 **tidak memiliki kunjungan per destinasi**.
Seluruh CSV di repo sudah diperiksa: satu-satunya kolom kunjungan ada di `Squad 4/Sprint-3/` (`kunjungan_wni`, `kunjungan_wna`, `total_kunjungan`),
berupa deret harian 120 hari (1 Jun – 28 Sep 2026) untuk satu lokasi tanpa kolom destinasi, sehingga tidak bisa digabung ke 195 destinasi ini.

Karena itu `jumlah_ulasan` dipakai sebagai **pengganti (proxy) kunjungan**, diubah dengan `log1p`. Alasannya: jumlah ulasan umumnya naik seiring jumlah pengunjung.
Batasannya: ulasan bukan kunjungan sebenarnya (tidak semua pengunjung mengulas), jadi hasil model tidak boleh dibaca sebagai pengaruh kunjungan.

Kontribusi tiap fitur (k = 3, data latih/uji yang sama; akurasi CV = validasi silang 5-lipat pada data latih):

| Fitur yang dipakai | Akurasi CV | Akurasi uji | Presisi uji | Recall uji |
|---|---|---|---|---|
| rating + log_ulasan + harga (**dipakai**) | 0,764 | 0,746 | 0,767 | 0,868 |
| tanpa log_ulasan (rating + harga) | 0,743 | 0,695 | 0,692 | 0,947 |
| tanpa harga (rating + log_ulasan) | 0,720 | 0,729 | 0,750 | 0,868 |
| tanpa rating (log_ulasan + harga) | 0,669 | 0,661 | 0,696 | 0,842 |

Fitur pengganti kunjungan memberi tambahan akurasi uji sekitar 5 poin (0,695 → 0,746), jadi tidak sia-sia, tetapi selisih pada 59 data uji tetap kecil.
Jika kelak tersedia data kunjungan per destinasi, ganti kolom `jumlah_ulasan` pada Fase 1 lalu jalankan ulang Fase 1 sampai 3. Penggantian ini perlu dikonfirmasi ke Squad Lead dan dosen.
