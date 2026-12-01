# Kamus Kolom — dummy_destinasi_m2.csv

| kolom               | arti                                                               | tipe   | contoh                    | padanan di schema.sql                 |
|:--------------------|:-------------------------------------------------------------------|:-------|:--------------------------|:--------------------------------------|
| id                  | Kode baris                                                         | teks   | D001                      | Dibuat ulang setelah duplikat dihapus |
| nama                | Nama destinasi (ASLI dari Database_Wisata)                         | teks   | Pulau Derawan             | destinations.name                     |
| provinsi            | Provinsi (ASLI)                                                    | teks   | Kalimantan Timur          | provinces.name                        |
| kabupaten_kota      | Kabupaten/kota (ASLI, sebagian dari lokasi sumber)                 | teks   | Berau                     | regencies.name                        |
| kategori            | Kategori utama, diseragamkan ke 7 kelompok                         | teks   | Alam                      | categories.name                       |
| subkategori         | Kategori asli dari sumber                                          | teks   | Pulau, snorkeling, diving | subcategories.name                    |
| harga_tiket         | HTM dewasa (SINTETIS), rupiah; 0 = gratis                          | angka  | 25000                     | destination_tickets (Squad 2)         |
| rating              | Rating rata-rata 1-5 (SINTETIS)                                    | angka  | 4.5                       | destinations.rating_avg               |
| jumlah_ulasan       | Jumlah ulasan (SINTETIS)                                           | angka  | 320                       | destinations.review_count             |
| jumlah_fasilitas    | Jumlah fasilitas tersedia (SINTETIS)                               | angka  | 5                         | jumlah item destinations.facilities   |
| jam_buka            | Jam buka HH:MM (SINTETIS)                                          | teks   | 08:00                     | destinations.operating_hours          |
| jam_tutup           | Jam tutup HH:MM (SINTETIS)                                         | teks   | 17:00                     | destinations.operating_hours          |
| ada_pengelola_resmi | 1 = dikelola resmi (SINTETIS)                                      | 0/1    | 1                         | -                                     |
| ada_foto            | 1 = entri punya foto (SINTETIS)                                    | 0/1    | 1                         | -                                     |
| ramah_disabilitas   | 1 = akses disabilitas (SINTETIS)                                   | 0/1    | 0                         | facilities                            |
| jarak_pusat_kota_km | Jarak ke pusat kab/kota, km (SINTETIS)                             | angka  | 12.5                      | -                                     |
| latitude            | Lintang WGS84 (SINTETIS, acak dalam kotak batas provinsi)          | angka  | -6.2                      | destinations.coordinates              |
| longitude           | Bujur WGS84 (SINTETIS)                                             | angka  | 106.8                     | destinations.coordinates              |
| terverifikasi       | Label target: Ya/Tidak (SINTETIS, dari aturan kualitas + 8% noise) | teks   | Ya                        | target information gain               |
| status              | Status moderasi                                                    | teks   | approved                  | destinations.status                   |

**SINTETIS** = dibangkitkan acak untuk uji metode.
