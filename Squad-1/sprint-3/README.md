# Sprint 3 — M2 Data (Issue #11) - CORNELIUS
Katalog Destinasi Terverifikasi & Filter Multi-Dimensi. Modul P12 (data mining).

| Folder | Isi |
|---|---|
| `data/` | Dataset, kamus kolom, hasil segmentasi |
| `notebooks/` | Notebook Colab (k-means, information gain) |
| `docs/` | Log preprocessing, temuan, komentar issue |

> **Catatan data:** `dummy_destinasi_m2.csv` adalah DATA SINTETIS untuk menguji metode. Nama, provinsi, kabupaten/kota, dan subkategori diambil dari sumber PDF; atribut numerik, koordinat, dan label dibangkitkan acak. Akan diganti data asli pada sprint berikutnya.
 
## Information Gain: Atribut Pembeda Destinasi Terverifikasi - ODA

### Tujuan
Mencari atribut yang paling membedakan destinasi **terverifikasi** dari yang **belum terverifikasi**, sebagai dasar filter multi-dimensi katalog.

### Data & Preprocessing
- Dataset: `dummy_destinasi_m2.csv`, 199 baris awal, 9 provinsi (data simulasi). Setelah duplikat dibuang tersisa **195 destinasi**.
- Target: `terverifikasi` (127 Ya, 68 Tidak). Entropy target = **0,9329 bit**.
- Pembersihan:
  - **Duplikat dibuang:** 4 baris (D081, D133, D139, D170) yang namanya sama dengan baris lain tetapi berbeda huruf besar/kecil atau spasi, dan seluruh isi kolom lainnya identik. Baris dengan id terkecil dipertahankan.
  - `harga_tiket` "Rp 8.000" dan "Gratis" diubah menjadi angka.
  - Format jam "09.00" diseragamkan menjadi "09:00".
  - Rating tidak valid (6,2 dan 0,0) dianggap kosong.
  - Missing value numerik diisi median per kategori, kab/kota kosong diisi "Tidak diketahui". Setelah cleaning, sisa missing = 0.
- Atribut numerik didiskretisasi menjadi 4 kuantil sebelum dihitung.
- Kolom `status` **tidak dipakai** karena bocor (leakage): `approved` pasti terverifikasi, sedangkan `draft`, `pending`, dan `rejected` pasti belum. Kolom `id`, `nama`, `subkategori`, dan `kabupaten_kota` juga dibuang karena terlalu banyak nilai unik.

### Metode
Information Gain: `IG(Y, X) = H(Y) − H(Y|X)`.
Gain Ratio ditambahkan untuk mengoreksi bias atribut dengan banyak nilai. Hasil IG manual divalidasi dengan `mutual_info_classif` (sklearn).

### Hasil

| Rank | Atribut | IG (bit) | Gain Ratio | % dari entropy |
|---|---|---|---|---|
| 1 | jumlah_ulasan | 0,1697 | 0,0849 | 18,2% |
| 2 | ada_foto | 0,1652 | 0,1843 | 17,7% |
| 3 | rating | 0,1282 | 0,0661 | 13,7% |
| 4 | harga_tiket | 0,1010 | 0,0505 | 10,8% |
| 5 | jarak_pusat_kota_km | 0,0878 | 0,0439 | 9,4% |
| 6 | jumlah_fasilitas | 0,0816 | 0,0415 | 8,7% |
| 7 | ada_pengelola_resmi | 0,0568 | 0,0603 | 6,1% |
| 8 | kategori | 0,0516 | 0,0234 | 5,5% |
| 9 | provinsi | 0,0512 | 0,0176 | 5,5% |
| 10 | ramah_disabilitas | 0,0185 | 0,0186 | 2,0% |
| 11 | durasi_buka_jam | 0,0107 | 0,0054 | 1,1% |
| 12 | buka_24_jam | 0,0052 | 0,0112 | 0,6% |

![Information Gain](information_gain.png)

### 3 Temuan
1. **Jumlah ulasan** adalah pembeda terkuat berdasarkan IG. Destinasi dengan ulasan terbanyak (kuartil teratas) 88% terverifikasi, sedangkan yang paling sedikit ulasan hanya 31%.
2. **Ada foto** adalah pembeda terkuat berdasarkan Gain Ratio (0,1843) dan peringkat 2 berdasarkan IG. Destinasi dengan foto 81% terverifikasi, tanpa foto 31%.
3. **Rating** menempati peringkat 3. Rating tertinggi (di atas 4,55) 86% terverifikasi, rating terendah (4,1 ke bawah) 35%.

Atribut seperti `provinsi`, `kategori`, `ramah_disabilitas`, dan jam buka relatif lemah sebagai pembeda.

### Implikasi untuk Katalog
Filter dan indikator kelengkapan data sebaiknya memprioritaskan **jumlah ulasan, ketersediaan foto, dan rating**. Atribut top-5 juga dapat menjadi kandidat fitur untuk segmentasi k-means.

### Catatan
- Hasil berasal dari **data dummy** dan akan dihitung ulang saat data asli tersedia.
- Temuan menunjukkan asosiasi, bukan sebab-akibat (destinasi yang sudah terverifikasi bisa saja memang lebih ramai).
- Sasaran "terverifikasi/**unggulan**" baru dicakup untuk `terverifikasi`. Definisi unggulan perlu disepakati dengan lead sebelum dihitung.

### Keluaran
`destinasi_bersih.csv` · `information_gain_per_atribut.csv` · `information_gain.png` · notebook `Information_Gain_Squad1.ipynb`
