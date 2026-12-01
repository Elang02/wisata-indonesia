# Laporan Analisis KYC — Squad 2 Sprint 3

> Dataset sintetis 150 pengajuan; bukan data aktual NusantaraGo.

## Preprocessing Summary
| Pemeriksaan | Hasil |
| --- | --- |
| Jumlah baris awal | 154 |
| Jumlah kolom awal | 8 |
| Missing value awal | 35 |
| Duplikasi baris awal | 4 |
| Duplikasi submission_id awal | 4 |
| Jumlah baris akhir | 150 |
| Total missing value akhir | 0 |

## Preprocessing Log
| step | affected_rows | action | reason |
| --- | --- | --- | --- |
| Normalize partner_type | 7 | trim whitespace and lowercase | Menyamakan format kategori agar konsisten. |
| Normalize ktp_document_status | 7 | trim whitespace and lowercase | Menyamakan format kategori agar konsisten. |
| Normalize nib_document_status | 7 | trim whitespace and lowercase | Menyamakan format kategori agar konsisten. |
| Normalize sk_document_status | 8 | trim whitespace and lowercase | Menyamakan format kategori agar konsisten. |
| Normalize duplicate_location_status | 7 | trim whitespace and lowercase | Menyamakan format kategori agar konsisten. |
| Normalize curation_decision | 7 | trim whitespace and lowercase | Menyamakan format kategori agar konsisten. |
| Validate distance | 3 | replace negative/sentinel distances with missing | Jarak tidak boleh negatif; nilai 999999 merupakan sentinel tidak realistis dan akan mengganggu skala analisis. |
| Remove exact duplicate rows | 4 | drop_duplicates | Mencegah satu pengajuan identik dihitung lebih dari sekali. |
| Remove duplicate submission_id | 0 | keep first occurrence | Satu ID harus merepresentasikan satu pengajuan. |
| Validate partner_type | 0 | replace unknown categories with missing | Menjaga kategori tetap sesuai kamus data. |
| Validate ktp_document_status | 0 | replace unknown categories with missing | Menjaga kategori tetap sesuai kamus data. |
| Validate nib_document_status | 0 | replace unknown categories with missing | Menjaga kategori tetap sesuai kamus data. |
| Validate sk_document_status | 0 | replace unknown categories with missing | Menjaga kategori tetap sesuai kamus data. |
| Validate duplicate_location_status | 0 | replace unknown categories with missing | Menjaga kategori tetap sesuai kamus data. |
| Validate curation_decision | 0 | replace unknown categories with missing | Menjaga kategori tetap sesuai kamus data. |
| Impute partner_type | 3 | fill missing with mode: attraction | Mengisi kategori kosong agar baris dapat dianalisis; dicatat sebagai keputusan preprocessing. |
| Impute ktp_document_status | 6 | fill missing with mode: uploaded | Mengisi kategori kosong agar baris dapat dianalisis; dicatat sebagai keputusan preprocessing. |
| Impute nib_document_status | 7 | fill missing with mode: uploaded | Mengisi kategori kosong agar baris dapat dianalisis; dicatat sebagai keputusan preprocessing. |
| Impute sk_document_status | 6 | fill missing with mode: uploaded | Mengisi kategori kosong agar baris dapat dianalisis; dicatat sebagai keputusan preprocessing. |
| Impute duplicate_location_status | 4 | fill missing with mode: no_potential_duplicate | Mengisi kategori kosong agar baris dapat dianalisis; dicatat sebagai keputusan preprocessing. |
| Impute curation_decision | 3 | fill missing with mode: revision | Mengisi kategori kosong agar baris dapat dianalisis; dicatat sebagai keputusan preprocessing. |
| Impute distance | 9 | fill missing with median: 1071.3 | Median lebih tahan terhadap nilai ekstrem dibanding rata-rata. |
| Recalculate duplicate status | 3 | derive from distance <= 500 m | Status duplikasi harus konsisten dengan ambang Haversine 500 meter. |

## Tiga Temuan Awal EDA
1. Jenis mitra terbanyak adalah attraction (63 dari 150 pengajuan; 42.0%).
2. Dokumen yang paling sering berstatus missing adalah SK (49 pengajuan; 32.7%).
3. Keputusan yang paling banyak muncul adalah revision (88 pengajuan; 58.7%). Selain itu, 53 pengajuan (35.3%) terindikasi berjarak <=500 meter dari destinasi terdaftar.

## Information Gain
| attribute | information_gain |
| --- | --- |
| sk_document_status | 0.23846473600786022 |
| nib_document_status | 0.1240532117870421 |
| ktp_document_status | 0.08104841437779564 |
| partner_type | 0.05569618962239686 |
| duplicate_location_status | 0.040653188895866776 |

**Kandidat akar ID3:** `sk_document_status`

## Evaluasi K-Means
| k | inertia | silhouette_score |
| --- | --- | --- |
| 2 | 282.33003461388455 | 0.2588124123758896 |
| 3 | 237.5804984262686 | 0.2576144630684527 |
| 4 | 211.1061512349593 | 0.254111483599481 |

**Jumlah cluster terpilih:** 2 (dipilih dari kandidat tanpa cluster sangat kecil, dengan silhouette score tertinggi).

## Diagnostik ukuran cluster
| k | smallest_cluster | largest_cluster | has_tiny_cluster | silhouette_score |
| --- | --- | --- | --- | --- |
| 2 | 72 | 78 | False | 0.2588124123758896 |
| 3 | 39 | 58 | False | 0.2576144630684527 |
| 4 | 21 | 51 | False | 0.254111483599481 |

## Profil jarak per cluster
| cluster | count | mean | median | min | max |
| --- | --- | --- | --- | --- | --- |
| 0 | 72 | 371.01 | 282.1 | 32.5 | 1102.9 |
| 1 | 78 | 1717.28 | 1765.8 | 1024.6 | 2494.0 |


## Batasan
- Dataset sintetis, bukan data aktual.
- Label keputusan simulasi.
- Potensi duplikasi bukan keputusan penolakan otomatis.