-- Menjalankan query nearby langsung di psql untuk memastikan hasilnya benar
-- sebelum dipakai oleh API.
--
-- Titik uji: Stasiun Yogyakarta (lat -7.7889, lng 110.3633)
-- Jalankan:  psql "<DATABASE_URL>" -f sql/test_nearby.sql

\set lat -7.7889
\set lng 110.3633

\echo '=== Radius 5000 m: harapannya 4 baris (Malioboro, Tugu, Keraton, Taman Sari), urut terdekat ==='
SELECT d.name,
       round(ST_Distance(d.coordinates::geography,
                         ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography)::numeric) AS distance_m
FROM destinations d
WHERE d.status = 'approved'
  AND ST_DWithin(d.coordinates::geography,
                 ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography, 5000)
ORDER BY distance_m ASC;

\echo '=== Radius 20000 m: harapannya 5 baris (ditambah Candi Prambanan) ==='
SELECT d.name,
       round(ST_Distance(d.coordinates::geography,
                         ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography)::numeric) AS distance_m
FROM destinations d
WHERE d.status = 'approved'
  AND ST_DWithin(d.coordinates::geography,
                 ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography, 20000)
ORDER BY distance_m ASC;

\echo '=== Cek indeks: rencana query harus memuat idx_destinations_geography_gist ==='
\echo '(Dengan data sedikit PostgreSQL bisa memilih Seq Scan. Matikan seqscan agar indeks terlihat.)'
SET enable_seqscan = off;
EXPLAIN
SELECT d.id FROM destinations d
WHERE ST_DWithin(d.coordinates::geography,
                 ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography, 5000);
RESET enable_seqscan;
