-- Data contoh untuk menguji endpoint /api/v1/destinations/nearby
-- Prasyarat: schema.sql Sprint 1 sudah dijalankan (PostGIS aktif).
-- Aman dijalankan berulang kali (ON CONFLICT DO NOTHING).
--
-- Jalankan:  psql "<DATABASE_URL>" -f sql/seed_sample.sql

BEGIN;

INSERT INTO provinces (id, name) VALUES
  (33, 'Jawa Tengah'),
  (34, 'DI Yogyakarta')
ON CONFLICT DO NOTHING;

INSERT INTO regencies (id, province_id, name) VALUES
  (3308, 33, 'Kabupaten Magelang'),
  (3402, 34, 'Kabupaten Bantul'),
  (3404, 34, 'Kabupaten Sleman'),
  (3471, 34, 'Kota Yogyakarta')
ON CONFLICT DO NOTHING;

INSERT INTO categories (name, slug) VALUES
  ('Wisata Budaya', 'wisata-budaya'),
  ('Wisata Alam', 'wisata-alam')
ON CONFLICT DO NOTHING;

-- (nama, slug, regency, kategori, longitude, latitude, status)
INSERT INTO destinations (name, slug, province_id, regency_id, category_id, coordinates, status, address)
SELECT v.name, v.slug, r.province_id, r.id, c.id,
       ST_SetSRID(ST_MakePoint(v.lng, v.lat), 4326),
       v.status::destination_status, v.address
FROM (VALUES
  ('Tugu Yogyakarta',        'tugu-yogyakarta',        3471, 'wisata-budaya', 110.36708, -7.78278, 'approved', 'Jl. Jenderal Sudirman, Yogyakarta'),
  ('Jalan Malioboro',        'jalan-malioboro',        3471, 'wisata-budaya', 110.36581, -7.79264, 'approved', 'Jl. Malioboro, Yogyakarta'),
  ('Keraton Yogyakarta',     'keraton-yogyakarta',     3471, 'wisata-budaya', 110.36424, -7.80530, 'approved', 'Jl. Rotowijayan Blok No. 1, Yogyakarta'),
  ('Taman Sari',             'taman-sari',             3471, 'wisata-budaya', 110.35940, -7.81000, 'approved', 'Patehan, Kraton, Yogyakarta'),
  ('Candi Prambanan',        'candi-prambanan',        3404, 'wisata-budaya', 110.49150, -7.75200, 'approved', 'Jl. Raya Solo - Yogyakarta, Sleman'),
  ('Pantai Parangtritis',    'pantai-parangtritis',    3402, 'wisata-alam',   110.32940, -8.02560, 'approved', 'Parangtritis, Kretek, Bantul'),
  ('Candi Borobudur',        'candi-borobudur',        3308, 'wisata-budaya', 110.20380, -7.60790, 'approved', 'Borobudur, Magelang'),
  -- Berstatus pending: TIDAK boleh muncul di hasil pencarian (hanya approved yang tampil)
  ('Usulan Warga Dekat Stasiun', 'usulan-warga-dekat-stasiun', 3471, 'wisata-budaya', 110.36400, -7.79000, 'pending', NULL)
) AS v(name, slug, regency_id, cat_slug, lng, lat, status, address)
JOIN regencies r ON r.id = v.regency_id
JOIN categories c ON c.slug = v.cat_slug
ON CONFLICT (slug) DO NOTHING;

COMMIT;
