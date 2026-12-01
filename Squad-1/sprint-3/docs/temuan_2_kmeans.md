# Temuan 2 — Segmentasi Destinasi (K-Means)
Penulis: Cornelius Dicho Dharmawan · Data: sintetis (uji metode), 195 destinasi bersih, 9 provinsi.

## Metode
8 fitur numerik → log1p (ulasan, harga) → StandardScaler → K-Means (n_init=10). Diuji k = 2, 3, 4 dengan elbow dan silhouette.

## Pilihan k
k = 3. Inersia turun tajam dari k=2 ke k=3 lalu melandai; silhouette k=3 (0,284) setara k=4 (0,289), tetapi k=4 memecah segmen menjadi kelompok kecil tanpa arti baru. k = 2 terlalu kasar.

## Segmen
| Segmen | Ciri | Saran filter katalog | Saran KB |
|---|---|---|---|
| Populer & Lengkap Fasilitas (84) | Harga ±Rp54 rb, ulasan tinggi, dekat kota, 89% terverifikasi | Filter "Populer", urutkan teratas | Kandidat PUBLIKASI OTOMATIS |
| Alam Terpencil & Murah (51) | Murah, jauh dari kota (±78 km), rating tinggi | Filter "Petualangan/Terpencil" | Wajib cek koordinat |
| Lokal Perlu Pengembangan (60) | Sangat murah, rating rendah, ulasan sedikit, 38% terverifikasi | Tidak ditonjolkan di beranda | VERIFIKASI KURATOR |

## Usulan
1. Kolom `segmen` ditambahkan pada katalog sebagai filter ketiga (provinsi × kategori × segmen).
2. Aturan KB baru: IF segmen = "Lokal Perlu Pengembangan" THEN VERIFIKASI KURATOR.

## Keterbatasan
Data sintetis, 9 provinsi; hasil harus diulang dengan data asli.
