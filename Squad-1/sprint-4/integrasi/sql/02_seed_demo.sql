-- Data DEMO untuk menguji pencarian destinasi + paket wisata (Issue #16).
-- Prasyarat, urut:
--   1. Squad-1/sprint-1/schema.sql          (destinations, partners, users, PostGIS)
--   2. DDL Squad 3 (tour_packages, package_items), lihat README bagian "Menyiapkan database"
--   3. sql/01_destination_rekomendasi.sql
-- Aman dijalankan berulang kali (ON CONFLICT DO NOTHING).
--
-- ASAL DATA
--   * 7 destinasi "Pantai ...": nama, koordinat, rating, ulasan, status disalin dari
--     Squad-1/sprint-3/destinasi_bersih.csv (data sintetis). Kode wilayah mengikuti Kemendagri,
--     periksa lagi sebelum dipakai di luar demo.
--   * Kawah Ijen + paket "Ijen Midnight Trip 2D1N": SATU-SATUNYA paket contoh dari Squad 3
--     (Squad-3/Sprint 1/SQL/nusantarago_sprint1.sql), disalin apa adanya ke skema destinations Squad 1.
--   * Paket berawalan "[DEMO]": DIBUAT untuk pengujian ini, bukan data Squad 3.
--
-- Jalankan:  psql "<DATABASE_URL>" -f sql/02_seed_demo.sql

BEGIN;

INSERT INTO provinces (id, name) VALUES
  (31, 'DKI Jakarta'),
  (33, 'Jawa Tengah'),
  (35, 'Jawa Timur'),
  (53, 'Nusa Tenggara Timur'),
  (63, 'Kalimantan Selatan'),
  (64, 'Kalimantan Timur')
ON CONFLICT DO NOTHING;

INSERT INTO regencies (id, province_id, name) VALUES
  (3172, 31, 'Kota Administrasi Jakarta Utara'),
  (3312, 33, 'Kabupaten Wonogiri'),
  (3510, 35, 'Kabupaten Banyuwangi'),
  (5303, 53, 'Kabupaten Timor Tengah Selatan'),
  (6301, 63, 'Kabupaten Tanah Laut'),
  (6310, 63, 'Kabupaten Tanah Bumbu'),
  (6471, 64, 'Kota Balikpapan')
ON CONFLICT DO NOTHING;

INSERT INTO categories (name, slug) VALUES
  ('Alam', 'alam'),
  ('Buatan', 'buatan')
ON CONFLICT DO NOTHING;

-- Mitra contoh dari Squad 3 (pemilik semua paket di bawah)
INSERT INTO users (id, role, name, email, password_hash, kyc_status)
VALUES ('11111111-1111-4111-8111-111111111111', 'partner', 'Budi Mitra',
        'budi@nusantarago.test', 'contoh-hash', 'verified')
ON CONFLICT DO NOTHING;

INSERT INTO partners (id, user_id, business_name, partner_type, bank_account_info, is_verified)
VALUES ('22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111',
        'Budi Tour & Travel', 'tour_agent',
        '{"bank_name":"BCA","account_number":"1234567890","account_holder":"Budi"}'::jsonb, TRUE)
ON CONFLICT (id) DO NOTHING;

-- Destinasi dari dataset Sprint 3. Pantai Sembukan berstatus draft: TIDAK boleh muncul di pencarian.
INSERT INTO destinations (name, slug, province_id, regency_id, category_id, coordinates, status, rating_avg, review_count)
SELECT v.name, v.slug, r.province_id, r.id, c.id,
       ST_SetSRID(ST_MakePoint(v.lng, v.lat), 4326),
       v.status::destination_status, v.rating, v.ulasan
FROM (VALUES
  ('Pantai Takisung', 'pantai-takisung', 6301, 'buatan', 114.998878, -2.98047, 'approved', 4.4, 1996),
  ('Pantai Manggar Segarasari', 'pantai-manggar-segarasari', 6471, 'alam', 115.882829, -0.888624, 'approved', 4.5, 589),
  ('Pantai Carnaval Ancol', 'pantai-carnaval-ancol', 3172, 'buatan', 106.717913, -6.348726, 'approved', 4.7, 6118),
  ('Pantai Lamaru', 'pantai-lamaru', 6471, 'buatan', 117.695692, 0.530111, 'approved', 3.6, 58),
  ('Pantai Oetune', 'pantai-oetune', 5303, 'alam', 121.133721, -9.053506, 'approved', 4.6, 291),
  ('Pantai Angsana', 'pantai-angsana', 6310, 'alam', 115.082908, -2.773584, 'approved', 4.5, 1364),
  ('Pantai Sembukan', 'pantai-sembukan', 3312, 'alam', 109.827299, -7.122565, 'draft', 4.5, 666)
) AS v(name, slug, regency_id, cat_slug, lng, lat, status, rating, ulasan)
JOIN regencies r ON r.id = v.regency_id
JOIN categories c ON c.slug = v.cat_slug
ON CONFLICT (slug) DO NOTHING;

-- Kawah Ijen (dari Squad 3). Tidak ada di dataset k-NN, jadi tidak punya skor (BELUM_DINILAI).
INSERT INTO destinations (id, name, slug, province_id, regency_id, category_id, coordinates, status, address)
SELECT '33333333-3333-4333-8333-333333333333', 'Kawah Ijen', 'kawah-ijen', 35, 3510, c.id,
       ST_SetSRID(ST_MakePoint(114.2422, -8.0583), 4326), 'approved', 'Banyuwangi, Jawa Timur'
FROM categories c WHERE c.slug = 'alam'
ON CONFLICT (slug) DO NOTHING;

-- Paket asli Squad 3 (disalin apa adanya)
INSERT INTO tour_packages (id, partner_id, title, package_type, duration_days, min_pax, max_pax,
                           base_price, itinerary_details, cancellation_policy)
VALUES ('77777777-7777-4777-8777-777777777777', '22222222-2222-4222-8222-222222222222',
        'Ijen Midnight Trip 2D1N', 'open_trip', 2, 2, 12, 850000,
        '[{"day":1,"time":"23:00","activity":"Penjemputan dan perjalanan ke Paltuding","destination_id":"33333333-3333-4333-8333-333333333333"},
          {"day":2,"time":"02:00","activity":"Trekking ke kawah","destination_id":"33333333-3333-4333-8333-333333333333"}]'::jsonb,
        'Pembatalan H-3 potong 50 persen')
ON CONFLICT (id) DO NOTHING;

INSERT INTO package_items (id, package_id, item_type, destination_id, day_number, sort_order, notes)
VALUES ('88888888-8888-4888-8888-888888888888', '77777777-7777-4777-8777-777777777777',
        'destination', '33333333-3333-4333-8333-333333333333', 1, 1, 'Kawah Ijen')
ON CONFLICT (id) DO NOTHING;

-- Paket [DEMO]: dibuat untuk pengujian (bukan data Squad 3)
INSERT INTO tour_packages (id, partner_id, title, package_type, duration_days, min_pax, max_pax, base_price)
VALUES
  ('7a000000-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222',
   '[DEMO] Open Trip Pantai Takisung 1 Hari',   'open_trip',    1, 2, 15,  350000),
  ('7a000000-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222',
   '[DEMO] Private Trip Balikpapan 2D1N',       'private_trip', 2, 1,  6, 1800000),
  ('7a000000-0000-4000-8000-000000000003', '22222222-2222-4222-8222-222222222222',
   '[DEMO] Balikpapan Coastal Hopping 1 Hari',  'open_trip',    1, 2, 10,  420000),
  ('7a000000-0000-4000-8000-000000000004', '22222222-2222-4222-8222-222222222222',
   '[DEMO] Jakarta Utara Day Trip',             'open_trip',    1, 2, 20,  250000)
ON CONFLICT (id) DO NOTHING;

-- Isi paket. Paket 2 memuat Pantai Manggar pada dua hari (menguji DISTINCT).
-- Paket 3 memuat dua destinasi (Manggar dan Lamaru).
INSERT INTO package_items (package_id, item_type, destination_id, day_number, sort_order)
SELECT v.package_id::uuid, 'destination', d.id, v.day_number, v.sort_order
FROM (VALUES
  ('7a000000-0000-4000-8000-000000000001', 'pantai-takisung',          1, 1),
  ('7a000000-0000-4000-8000-000000000002', 'pantai-manggar-segarasari', 1, 1),
  ('7a000000-0000-4000-8000-000000000002', 'pantai-manggar-segarasari', 2, 1),
  ('7a000000-0000-4000-8000-000000000003', 'pantai-manggar-segarasari', 1, 1),
  ('7a000000-0000-4000-8000-000000000003', 'pantai-lamaru',             1, 2),
  ('7a000000-0000-4000-8000-000000000004', 'pantai-carnaval-ancol',     1, 1)
) AS v(package_id, slug, day_number, sort_order)
JOIN destinations d ON d.slug = v.slug
WHERE NOT EXISTS (
  SELECT 1 FROM package_items pi
  WHERE pi.package_id = v.package_id::uuid AND pi.destination_id = d.id AND pi.day_number = v.day_number
);

COMMIT;
