# Log Preprocessing (k-means)

| masalah                           |   jumlah | tindakan                                   | alasan                                                 |
|:----------------------------------|---------:|:-------------------------------------------|:-------------------------------------------------------|
| Duplikat (beda huruf besar/spasi) |        4 | Hapus baris kedua                          | Satu destinasi tidak boleh tampil dua kali di katalog  |
| Format harga teks (Rp/Gratis)     |        5 | Ubah ke angka rupiah, Gratis = 0           | K-means butuh angka                                    |
| Format jam pakai titik            |        2 | Seragamkan ke HH:MM                        | Sesuai format operating_hours di schema                |
| Rating di luar skala 1-5          |        2 | Jadikan kosong lalu diisi median           | Nilai mustahil = salah input                           |
| Koordinat di luar provinsi        |        2 | Kosongkan, tandai perlu verifikasi kurator | Titik salah merusak pencarian radius ST_DWithin        |
| Nilai kosong: harga_tiket         |        5 | Isi median per kategori                    | Median tahan outlier; per kategori lebih mirip aslinya |
| Nilai kosong: rating              |        8 | Isi median per kategori                    | Median tahan outlier; per kategori lebih mirip aslinya |
| Nilai kosong: jumlah_ulasan       |        4 | Isi median per kategori                    | Median tahan outlier; per kategori lebih mirip aslinya |
