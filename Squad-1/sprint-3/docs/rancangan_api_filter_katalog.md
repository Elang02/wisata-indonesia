# Rancangan API Filter Katalog Destinasi (Issue #11)
Penulis: Cornelius Dicho Dharmawan (Backend) · Status: rancangan, belum diimplementasi
Acuan skema: `Squad-1/sprint-1/schema.sql`

## 1. Tujuan
Wisatawan menjelajahi **destinasi terverifikasi** dari 38 provinsi dengan filter multi-dimensi:
**provinsi × kategori × subkategori × segmen (hasil k-means) × rating × fasilitas**.

"Terverifikasi" = `destinations.status = 'approved'` (keputusan PUBLIKASI OTOMATIS / lolos kurator di KB sprint 2).

## 2. Perubahan skema yang diusulkan
Hasil k-means belum punya tempat di `schema.sql`. Diusulkan tabel terpisah supaya segmen bisa dihitung ulang tanpa mengubah `destinations`:

```sql
CREATE TABLE public.destination_segments (
    destination_id uuid PRIMARY KEY REFERENCES public.destinations(id) ON DELETE CASCADE,
    segment_code   varchar(40) NOT NULL,   -- 'populer', 'alam_terpencil', 'lokal_berkembang'
    segment_name   varchar(80) NOT NULL,   -- 'Populer & Lengkap Fasilitas'
    model_version  varchar(20) NOT NULL,   -- 'kmeans-k3-2026-12'
    computed_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_destination_segments_code ON public.destination_segments(segment_code);
```

Indeks pendukung filter:
```sql
CREATE INDEX idx_destinations_filter ON public.destinations(status, province_id, category_id);
CREATE INDEX idx_destinations_facilities ON public.destinations USING GIN (facilities);
```

## 3. Endpoint

### 3.1 `GET /api/v1/destinations` — daftar katalog
| Parameter | Tipe | Contoh | Keterangan |
|---|---|---|---|
| `province_id` | int, boleh banyak | `33,53` | Kode provinsi Kemendagri |
| `category` | slug, boleh banyak | `alam,sejarah` | `categories.slug` |
| `subcategory` | slug | `pantai` | `subcategories.slug` |
| `segment` | kode | `populer` | Hasil k-means |
| `min_rating` | angka 0–5 | `4.2` | `rating_avg >=` |
| `facilities` | teks, boleh banyak | `parkir,toilet` | Semua harus ada (`facilities ?&`) |
| `q` | teks | `pantai` | Cari di nama (sementara; Elasticsearch menyusul) |
| `sort` | enum | `rating`, `popular`, `name` | Default `popular` (review_count) |
| `page`, `limit` | int | `1`, `20` | Maks `limit` 50 |

Contoh: `GET /api/v1/destinations?province_id=53&category=alam&segment=alam_terpencil&min_rating=4&sort=rating`

Respons `200`:
```json
{
  "data": [
    {
      "id": "6f1c...", "name": "Pantai Ina Burak", "slug": "pantai-ina-burak",
      "province": {"id": 53, "name": "Nusa Tenggara Timur"},
      "regency": {"id": 5306, "name": "Kab. Flores Timur"},
      "category": {"slug": "alam", "name": "Alam"},
      "segment": {"code": "alam_terpencil", "name": "Alam Terpencil & Murah"},
      "rating_avg": 4.5, "review_count": 210,
      "latitude": -8.29, "longitude": 123.25
    }
  ],
  "meta": {"page": 1, "limit": 20, "total": 37},
  "applied_filters": {"province_id": [53], "category": ["alam"], "segment": "alam_terpencil", "min_rating": 4}
}
```

### 3.2 `GET /api/v1/destinations/filters` — opsi filter + jumlah
Untuk mengisi dropdown/chip di frontend (Roro) dan mobile (Anastasya). Jumlah menyesuaikan filter yang sedang aktif.
```json
{
  "provinces":  [{"id": 33, "name": "Jawa Tengah", "count": 40}],
  "categories": [{"slug": "alam", "name": "Alam", "count": 87}],
  "segments":   [{"code": "populer", "name": "Populer & Lengkap Fasilitas", "count": 84}]
}
```

### 3.3 `GET /api/v1/destinations/{slug}` — detail
Hanya `status = 'approved'`; selain itu `404`.

## 4. Query SQL inti
```sql
SELECT d.id, d.name, d.slug, d.rating_avg, d.review_count, d.latitude, d.longitude,
       p.id AS province_id, p.name AS province_name,
       r.id AS regency_id,  r.name AS regency_name,
       c.slug AS category_slug, c.name AS category_name,
       s.segment_code, s.segment_name,
       COUNT(*) OVER () AS total
FROM destinations d
JOIN provinces  p ON p.id = d.province_id
JOIN regencies  r ON r.id = d.regency_id
JOIN categories c ON c.id = d.category_id
LEFT JOIN subcategories sc ON sc.id = d.subcategory_id
LEFT JOIN destination_segments s ON s.destination_id = d.id
WHERE d.status = 'approved'
  AND ($1::int[]  IS NULL OR d.province_id = ANY($1))
  AND ($2::text[] IS NULL OR c.slug = ANY($2))
  AND ($3::text   IS NULL OR sc.slug = $3)
  AND ($4::text   IS NULL OR s.segment_code = $4)
  AND ($5::numeric IS NULL OR d.rating_avg >= $5)
  AND ($6::text[] IS NULL OR d.facilities ?& $6)
  AND ($7::text   IS NULL OR d.name ILIKE '%' || $7 || '%')
ORDER BY d.review_count DESC, d.name      -- diganti sesuai `sort` (whitelist, bukan string mentah)
LIMIT $8 OFFSET $9;
```
Semua nilai lewat parameter (`$1..$9`) untuk mencegah SQL injection; kolom `ORDER BY` dipilih dari whitelist.

## 5. Validasi & error
| Kondisi | Status | Pesan |
|---|---|---|
| `province_id` bukan angka / tidak ada | 400 | `province_id tidak valid` |
| `category`/`segment` tidak dikenal | 400 | `kategori/segmen tidak dikenal` |
| `min_rating` di luar 0–5 | 400 | `min_rating harus 0-5` |
| `limit` > 50 | 400 | `limit maksimal 50` |
| Hasil kosong | 200 | `data: []` (bukan error) |

## 6. Kriteria uji (untuk QA, Linda)
1. Tanpa filter → hanya destinasi `approved`.
2. `province_id=33` → semua hasil di Jawa Tengah.
3. Kombinasi `province_id + category + segment` → irisan ketiganya.
4. `facilities=parkir,toilet` → hanya yang punya keduanya.
5. Respons < 500 ms untuk 10.000 destinasi (indeks pada bagian 2).

## 7. Keterkaitan
- Segmen berasal dari `notebooks/m2_kmeans_squad1.ipynb` (Temuan 2); hasil diimpor ke `destination_segments`.
- Harga tiket ada di `destination_tickets` (Squad 2), belum jadi filter di versi ini.
- Pencarian teks penuh (Elasticsearch) dan radius `ST_DWithin` (#6, #21) di luar cakupan endpoint ini.
