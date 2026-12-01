### Hasil K-Means (Temuan 2) — Cornelius
Data: 195 destinasi bersih, 9 provinsi (data sintetis untuk uji metode). Fitur: harga_tiket, rating, jumlah_ulasan, jumlah_fasilitas, jarak_pusat_kota_km, ada_pengelola_resmi, ada_foto, ramah_disabilitas; log1p + StandardScaler.

|   k |   inersia |   silhouette |
|----:|----------:|-------------:|
|   2 |  1046.96  |        0.302 |
|   3 |   883.661 |        0.284 |
|   4 |   792.118 |        0.289 |

**k terpilih = 3** (siku elbow, silhouette stabil, segmen bermakna).

| nama_segmen                 |   jumlah |   harga_tiket |   rating |   jumlah_ulasan |   jarak_pusat_kota_km |   persen_terverifikasi |
|:----------------------------|---------:|--------------:|---------:|----------------:|----------------------:|-----------------------:|
| Alam Terpencil & Murah      |       51 |      14656.9  |     4.43 |          267.29 |                 78.46 |                  56.86 |
| Lokal Perlu Pengembangan    |       60 |       7116.67 |     3.95 |          115.29 |                 25.71 |                  38.33 |
| Populer & Lengkap Fasilitas |       84 |      53952.4  |     4.48 |         2700.73 |                  8.46 |                  89.29 |

**Saran filter katalog:** tambahkan filter `segmen` di samping provinsi & kategori.
