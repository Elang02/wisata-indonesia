-- =====================================================================
-- NusantaraGo - Sprint 5 - Squad 3 (Issue #23)
-- Penulis: Vicentius Elang Krisnanto (202404560025)
-- Modul  : Bundling Paket Wisata dengan Opsi Pilihan Penginapan Lokal
--
-- Berkas SQL tunggal (Skema + View + Seed Data Idempoten).
-- Prasyarat:
--   Jalankan terlebih dahulu Squad-3/Sprint 1/SQL/nusantarago_sprint1.sql
--   agar tabel induk (tour_packages, package_items, accommodations,
--   accommodation_rooms, bookings) sudah tersedia.
-- =====================================================================

-- =====================================================================
-- BAGIAN A. SKEMA TABEL, INDEX, TRIGGER, DAN VIEW
-- =====================================================================

-- 1. Enum tier penginapan lokal pada bundling paket wisata
DO $$
BEGIN
    CREATE TYPE accommodation_tier_enum AS ENUM (
        'standard_homestay',
        'deluxe_homestay',
        'glamping_dome',
        'eco_villa'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. Tabel opsi pilihan & upgrade kamar homestay/glamping per paket wisata
CREATE TABLE IF NOT EXISTS package_accommodation_options (
    id                          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    package_id                  UUID NOT NULL REFERENCES tour_packages(id) ON DELETE CASCADE,
    room_id                     UUID NOT NULL REFERENCES accommodation_rooms(id) ON DELETE CASCADE,
    tier                        accommodation_tier_enum NOT NULL DEFAULT 'standard_homestay',
    is_default                  BOOLEAN NOT NULL DEFAULT FALSE,
    upgrade_surcharge_per_night NUMERIC(12,2) NOT NULL DEFAULT 0,
    distance_to_destination_km  NUMERIC(6,2) NOT NULL DEFAULT 1.0,
    comfort_score               NUMERIC(4,2) NOT NULL DEFAULT 7.0,
    rating_avg                  NUMERIC(3,2) NOT NULL DEFAULT 4.5,
    availability_score          NUMERIC(4,2) NOT NULL DEFAULT 7.0,
    facilities                  JSONB NOT NULL DEFAULT '[]'::jsonb,
    spk_saw_score               NUMERIC(6,4),
    spk_topsis_score            NUMERIC(6,4),
    spk_recommendation_label    VARCHAR(60),
    is_active                   BOOLEAN NOT NULL DEFAULT TRUE,
    created_at                  TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at                  TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_package_room_option UNIQUE (package_id, room_id),
    CONSTRAINT chk_upgrade_surcharge_non_neg CHECK (upgrade_surcharge_per_night >= 0),
    CONSTRAINT chk_distance_non_neg CHECK (distance_to_destination_km >= 0),
    CONSTRAINT chk_comfort_range CHECK (comfort_score >= 1.0 AND comfort_score <= 10.0),
    CONSTRAINT chk_rating_range CHECK (rating_avg >= 0.0 AND rating_avg <= 5.0),
    CONSTRAINT chk_availability_range CHECK (availability_score >= 1.0 AND availability_score <= 10.0)
);

-- Maksimal satu opsi default per paket wisata
CREATE UNIQUE INDEX IF NOT EXISTS uq_package_default_accommodation
    ON package_accommodation_options (package_id)
    WHERE is_default = TRUE;

CREATE INDEX IF NOT EXISTS idx_pkg_acc_opt_package
    ON package_accommodation_options (package_id, is_active);

-- 3. Kalender ketersediaan stok kamar harian untuk validasi bundling
CREATE TABLE IF NOT EXISTS room_availability_calendar (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id         UUID NOT NULL REFERENCES accommodation_rooms(id) ON DELETE CASCADE,
    stay_date       DATE NOT NULL,
    available_stock INT NOT NULL,
    reserved_stock  INT NOT NULL DEFAULT 0,
    updated_at      TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_room_stay_date UNIQUE (room_id, stay_date),
    CONSTRAINT chk_calendar_stock CHECK (available_stock >= 0 AND reserved_stock >= 0)
);

CREATE INDEX IF NOT EXISTS idx_room_calendar_lookup
    ON room_availability_calendar (room_id, stay_date);

-- 4. Catatan pilihan bundling kamar wisatawan saat checkout paket
CREATE TABLE IF NOT EXISTS package_bundle_selections (
    id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id            UUID REFERENCES bookings(id) ON DELETE SET NULL,
    package_id            UUID NOT NULL REFERENCES tour_packages(id) ON DELETE CASCADE,
    selected_option_id    UUID NOT NULL REFERENCES package_accommodation_options(id),
    pax_count             INT NOT NULL,
    nights                INT NOT NULL,
    rooms_needed          INT NOT NULL,
    base_package_subtotal NUMERIC(14,2) NOT NULL,
    upgrade_subtotal      NUMERIC(14,2) NOT NULL DEFAULT 0,
    bundle_discount       NUMERIC(14,2) NOT NULL DEFAULT 0,
    final_bundle_total    NUMERIC(14,2) NOT NULL,
    created_at            TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_bundle_pax CHECK (pax_count > 0),
    CONSTRAINT chk_bundle_nights CHECK (nights > 0),
    CONSTRAINT chk_bundle_rooms CHECK (rooms_needed > 0),
    CONSTRAINT chk_bundle_amounts CHECK (
        base_package_subtotal >= 0
        AND upgrade_subtotal >= 0
        AND bundle_discount >= 0
        AND final_bundle_total >= 0
    )
);

CREATE INDEX IF NOT EXISTS idx_bundle_selections_pkg
    ON package_bundle_selections (package_id, created_at DESC);

-- 5. Trigger updated_at mengikuti fungsi set_updated_at dari Sprint 1
DROP TRIGGER IF EXISTS trg_pkg_acc_options_updated_at ON package_accommodation_options;
CREATE TRIGGER trg_pkg_acc_options_updated_at
    BEFORE UPDATE ON package_accommodation_options
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 6. View ringkas untuk query opsi bundling homestay/glamping di aplikasi
CREATE OR REPLACE VIEW v_package_homestay_bundles AS
SELECT
    p.id AS package_id,
    p.title AS package_title,
    p.package_type,
    p.duration_days,
    GREATEST(p.duration_days - 1, 1) AS nights,
    p.min_pax,
    p.max_pax,
    p.base_price AS package_base_price,
    o.id AS option_id,
    o.tier,
    o.is_default,
    o.upgrade_surcharge_per_night,
    o.distance_to_destination_km,
    o.comfort_score,
    o.rating_avg,
    o.availability_score,
    o.facilities,
    o.spk_saw_score,
    o.spk_topsis_score,
    o.spk_recommendation_label,
    o.is_active,
    r.id AS room_id,
    r.room_name,
    r.capacity_pax,
    r.base_price_per_night,
    r.total_stock,
    a.id AS accommodation_id,
    a.name AS accommodation_name,
    a.property_type,
    a.address AS accommodation_address
FROM package_accommodation_options o
JOIN tour_packages p ON p.id = o.package_id
JOIN accommodation_rooms r ON r.id = o.room_id
JOIN accommodations a ON a.id = r.accommodation_id;


-- =====================================================================
-- BAGIAN B. DATA SEED IDEMPOTEN (MENYAMBUNG UUID SPRINT 1)
-- =====================================================================

-- 7. Destinasi tambahan untuk Paket Ubud & Dieng (Paket Ijen memakai UUID Sprint 1)
INSERT INTO destinations
    (id, managed_by_partner_id, name, slug, province_id, regency_id, category,
     coordinates, address, description, status)
VALUES
    ('33333333-3333-4333-8333-333333333302',
     '22222222-2222-4222-8222-222222222222',
     'Desa Wisata Tegallalang', 'desa-wisata-tegallalang', 51, 5104, 'Budaya',
     ST_SetSRID(ST_MakePoint(115.2793, -8.4312), 4326),
     'Tegallalang, Gianyar, Bali',
     'Kawasan terasering sawah subak dan desa budaya pengrajin Ubud.', 'approved'),
    ('33333333-3333-4333-8333-333333333303',
     '22222222-2222-4222-8222-222222222222',
     'Dataran Tinggi Dieng', 'dataran-tinggi-dieng', 33, 3307, 'Alam',
     ST_SetSRID(ST_MakePoint(109.9086, -7.2044), 4326),
     'Kejajar, Wonosobo, Jawa Tengah',
     'Kawasan wisata dataran tinggi dengan panorama sunrise Sikunir dan telaga vulkanik.', 'approved')
ON CONFLICT (slug) DO NOTHING;

-- 8. Dua paket wisata tambahan (Ijen Midnight Trip 2D1N sudah ada di Sprint 1)
INSERT INTO tour_packages
    (id, partner_id, title, package_type, duration_days, min_pax, max_pax,
     base_price, itinerary_details, cancellation_policy)
VALUES
    ('77777777-7777-4777-8777-777777777702',
     '22222222-2222-4222-8222-222222222222',
     'Ubud Cultural & Rice Terrace 3D2N', 'private_trip', 3, 2, 10, 1450000,
     '[{"day":1,"time":"10:00","activity":"Penyambutan & jelajah terasering Tegallalang","destination_id":"33333333-3333-4333-8333-333333333302"},
       {"day":2,"time":"08:00","activity":"Kelas membatik, kuliner desa & bersepeda subak","destination_id":"33333333-3333-4333-8333-333333333302"},
       {"day":3,"time":"09:00","activity":"Pasar seni Ubud dan pengantaran pulang","destination_id":"33333333-3333-4333-8333-333333333302"}]'::jsonb,
     'Pembatalan H-5 pengembalian penuh 100%, H-2 potong 50%'),
    ('77777777-7777-4777-8777-777777777703',
     '22222222-2222-4222-8222-222222222222',
     'Dieng Highland Sunrise 2D1N', 'open_trip', 2, 2, 15, 720000,
     '[{"day":1,"time":"13:00","activity":"Eksplorasi Telaga Warna & Kompleks Candi Arjuna","destination_id":"33333333-3333-4333-8333-333333333303"},
       {"day":2,"time":"04:30","activity":"Golden Sunrise Bukit Sikunir & Kawah Sikidang","destination_id":"33333333-3333-4333-8333-333333333303"}]'::jsonb,
     'Pembatalan H-3 potong 50%')
ON CONFLICT (id) DO NOTHING;

-- 9. Properti penginapan lokal (Homestay, Glamping, Eco Villa)
INSERT INTO accommodations (id, partner_id, name, property_type, coordinates, address)
VALUES
    -- Ijen (44444444-... Homestay Ijen View sudah ada di Sprint 1)
    ('44444444-4444-4444-8444-444444444402', '22222222-2222-4222-8222-222222222222',
     'Banyuanyar Heritage Homestay', 'homestay', ST_SetSRID(ST_MakePoint(114.2485, -8.0620), 4326), 'Tamansari, Licin, Banyuwangi'),
    ('44444444-4444-4444-8444-444444444403', '22222222-2222-4222-8222-222222222222',
     'Ijen Crater Glamping Camp', 'glamping', ST_SetSRID(ST_MakePoint(114.2440, -8.0595), 4326), 'Paltuding, Licin, Banyuwangi'),
    ('44444444-4444-4444-8444-444444444404', '22222222-2222-4222-8222-222222222222',
     'Licin Bamboo Eco Villa', 'villa', ST_SetSRID(ST_MakePoint(114.2560, -8.0660), 4326), 'Desa Licin, Banyuwangi'),

    -- Ubud
    ('44444444-4444-4444-8444-444444444501', '22222222-2222-4222-8222-222222222222',
     'Pondok Dewi Tegallalang', 'homestay', ST_SetSRID(ST_MakePoint(115.2760, -8.4350), 4326), 'Jl. Raya Tegallalang, Gianyar'),
    ('44444444-4444-4444-8444-444444444502', '22222222-2222-4222-8222-222222222222',
     'Sawah Asri Homestay', 'homestay', ST_SetSRID(ST_MakePoint(115.2780, -8.4325), 4326), 'Banjar Ceking, Tegallalang'),
    ('44444444-4444-4444-8444-444444444503', '22222222-2222-4222-8222-222222222222',
     'Ayung Riverside Glamping', 'glamping', ST_SetSRID(ST_MakePoint(115.2799, -8.4305), 4326), 'Tepi Sungai Ayung, Ubud'),
    ('44444444-4444-4444-8444-444444444504', '22222222-2222-4222-8222-222222222222',
     'Tegallalang Canopy Eco Villa', 'villa', ST_SetSRID(ST_MakePoint(115.2840, -8.4280), 4326), 'Bukit Keliki, Gianyar'),

    -- Dieng
    ('44444444-4444-4444-8444-444444444601', '22222222-2222-4222-8222-222222222222',
     'Homestay Sikunir Warga', 'homestay', ST_SetSRID(ST_MakePoint(109.9110, -7.2070), 4326), 'Desa Sembungan, Kejajar'),
    ('44444444-4444-4444-8444-444444444602', '22222222-2222-4222-8222-222222222222',
     'Arjuna Heritage Homestay', 'homestay', ST_SetSRID(ST_MakePoint(109.9095, -7.2055), 4326), 'Dieng Kulon, Banjarnegara'),
    ('44444444-4444-4444-8444-444444444603', '22222222-2222-4222-8222-222222222222',
     'Dieng Cloud Glamping', 'glamping', ST_SetSRID(ST_MakePoint(109.9090, -7.2048), 4326), 'Puncak Sikunir, Wonosobo'),
    ('44444444-4444-4444-8444-444444444604', '22222222-2222-4222-8222-222222222222',
     'Telaga Warna Pine Villa', 'villa', ST_SetSRID(ST_MakePoint(109.9140, -7.2090), 4326), 'Kawasan Telaga Warna, Wonosobo')
ON CONFLICT (id) DO NOTHING;

-- 10. Kamar untuk tiap properti (55555555-... Kamar Double sudah ada di Sprint 1)
INSERT INTO accommodation_rooms
    (id, accommodation_id, room_name, capacity_pax, base_price_per_night, total_stock)
VALUES
    -- Ijen
    ('55555555-5555-4555-8555-555555555502', '44444444-4444-4444-8444-444444444402', 'Kamar Keluarga', 3, 520000, 6),
    ('55555555-5555-4555-8555-555555555503', '44444444-4444-4444-8444-444444444403', 'Dome Tenda Panorama', 2, 780000, 4),
    ('55555555-5555-4555-8555-555555555504', '44444444-4444-4444-8444-444444444404', 'Villa Privat Kayu', 4, 1050000, 2),

    -- Ubud
    ('55555555-5555-4555-8555-555555555601', '44444444-4444-4444-8444-444444444501', 'Kamar Taman', 2, 400000, 7),
    ('55555555-5555-4555-8555-555555555602', '44444444-4444-4444-8444-444444444502', 'Suite Balkon', 2, 600000, 5),
    ('55555555-5555-4555-8555-555555555603', '44444444-4444-4444-8444-444444444503', 'Tent Deck Sungai', 2, 920000, 3),
    ('55555555-5555-4555-8555-555555555604', '44444444-4444-4444-8444-444444444504', 'Villa Kolam Pribadi', 4, 1280000, 2),

    -- Dieng
    ('55555555-5555-4555-8555-555555555701', '44444444-4444-4444-8444-444444444601', 'Kamar Standar Hangat', 2, 280000, 8),
    ('55555555-5555-4555-8555-555555555702', '44444444-4444-4444-8444-444444444602', 'Kamar Pemanas Air', 2, 440000, 6),
    ('55555555-5555-4555-8555-555555555703', '44444444-4444-4444-8444-444444444603', 'Cabin Kaca Kabut', 2, 690000, 4),
    ('55555555-5555-4555-8555-555555555704', '44444444-4444-4444-8444-444444444604', 'Villa Keluarga', 4, 940000, 3)
ON CONFLICT (id) DO NOTHING;

-- 11. Opsi Bundling & Upgrade Homestay/Glamping (12 opsi dengan skor SPK profil Seimbang)
INSERT INTO package_accommodation_options
    (id, package_id, room_id, tier, is_default, upgrade_surcharge_per_night,
     distance_to_destination_km, comfort_score, rating_avg, availability_score, facilities,
     spk_saw_score, spk_topsis_score, spk_recommendation_label)
VALUES
    -- Ijen Midnight Trip 2D1N
    ('a1111111-1111-4111-8111-111111111101', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555',
     'standard_homestay', TRUE, 0, 1.80, 6.50, 4.30, 7.00,
     '["WiFi", "Sarapan Lokal", "Air Hangat"]'::jsonb, 0.8046, 0.6804, 'Opsi Bawaan Hemat'),
    ('a1111111-1111-4111-8111-111111111102', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555502',
     'deluxe_homestay', FALSE, 170000, 1.40, 7.80, 4.60, 8.00,
     '["WiFi", "Sarapan Lokal", "Air Hangat", "Teras Kopi", "Parkir Luas"]'::jsonb, 0.8099, 0.7212, 'Alternatif Layak'),
    ('a1111111-1111-4111-8111-111111111103', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555503',
     'glamping_dome', FALSE, 430000, 0.90, 9.10, 4.80, 6.50,
     '["WiFi", "Sarapan Hangat", "Dek Api Unggun", "Selimut Termal", "Pemandangan Kawah"]'::jsonb, 0.8220, 0.5603, 'Rekomendasi Utama'),
    ('a1111111-1111-4111-8111-111111111104', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555504',
     'eco_villa', FALSE, 700000, 2.60, 9.40, 4.90, 4.50,
     '["WiFi", "Sarapan Privat", "Bathtub Air Hangat", "Dapur Mini", "Ruang Keluarga"]'::jsonb, 0.6696, 0.2385, 'Alternatif Layak'),

    -- Ubud Cultural & Rice Terrace 3D2N
    ('a2222222-2222-4222-8222-222222222201', '77777777-7777-4777-8777-777777777702', '55555555-5555-4555-8555-555555555601',
     'standard_homestay', TRUE, 0, 1.50, 6.80, 4.40, 8.50,
     '["WiFi", "Sarapan Bali", "Kipas & AC", "Teras Taman"]'::jsonb, 0.8249, 0.6931, 'Rekomendasi Utama'),
    ('a2222222-2222-4222-8222-222222222202', '77777777-7777-4777-8777-777777777702', '55555555-5555-4555-8555-555555555602',
     'deluxe_homestay', FALSE, 200000, 1.10, 8.00, 4.70, 7.50,
     '["WiFi", "Sarapan Organik", "AC", "Balkon Sawah", "Sewa Sepeda"]'::jsonb, 0.7927, 0.7204, 'Alternatif Layak'),
    ('a2222222-2222-4222-8222-222222222203', '77777777-7777-4777-8777-777777777702', '55555555-5555-4555-8555-555555555603',
     'glamping_dome', FALSE, 520000, 0.70, 9.20, 4.85, 6.00,
     '["WiFi", "Sarapan Terapung", "AC", "Dek Sungai", "Yoga Pagi"]'::jsonb, 0.8001, 0.5392, 'Upgrade Terfavorit'),
    ('a2222222-2222-4222-8222-222222222204', '77777777-7777-4777-8777-777777777702', '55555555-5555-4555-8555-555555555604',
     'eco_villa', FALSE, 880000, 1.90, 9.60, 4.95, 4.00,
     '["WiFi", "Private Pool", "Sarapan Privat", "Bathtub Batu", "Antar Jemput Lokal"]'::jsonb, 0.6540, 0.2209, 'Alternatif Layak'),

    -- Dieng Highland Sunrise 2D1N
    ('a3333333-3333-4333-8333-333333333301', '77777777-7777-4777-8777-777777777703', '55555555-5555-4555-8555-555555555701',
     'standard_homestay', TRUE, 0, 1.20, 6.20, 4.20, 9.00,
     '["WiFi", "Air Hangat", "Teh Purwaceng", "Selimut Tebal"]'::jsonb, 0.8149, 0.6858, 'Rekomendasi Utama'),
    ('a3333333-3333-4333-8333-333333333302', '77777777-7777-4777-8777-777777777703', '55555555-5555-4555-8555-555555555702',
     'deluxe_homestay', FALSE, 160000, 0.90, 7.90, 4.60, 8.00,
     '["WiFi", "Sarapan Hangat", "Water Heater", "Pemanas Ruangan", "Parkir"]'::jsonb, 0.7945, 0.7232, 'Alternatif Layak'),
    ('a3333333-3333-4333-8333-333333333303', '77777777-7777-4777-8777-777777777703', '55555555-5555-4555-8555-555555555703',
     'glamping_dome', FALSE, 410000, 0.60, 9.00, 4.80, 6.50,
     '["WiFi", "Sarapan & Kopi Dieng", "Kabin Termal", "Dek Sunrise", "Api Unggun"]'::jsonb, 0.7997, 0.5289, 'Upgrade Terfavorit'),
    ('a3333333-3333-4333-8333-333333333304', '77777777-7777-4777-8777-777777777703', '55555555-5555-4555-8555-555555555704',
     'eco_villa', FALSE, 660000, 1.60, 9.30, 4.85, 5.00,
     '["WiFi", "Sarapan Keluarga", "Perapian", "Dapur Lengkap", "Pemandangan Danau"]'::jsonb, 0.6641, 0.2466, 'Alternatif Layak')
ON CONFLICT (id) DO NOTHING;

-- 12. Kalender stok kamar contoh untuk tanggal keberangkatan Desember 2026
INSERT INTO room_availability_calendar (room_id, stay_date, available_stock, reserved_stock)
VALUES
    ('55555555-5555-4555-8555-555555555555', '2026-12-15', 5, 0),
    ('55555555-5555-4555-8555-555555555502', '2026-12-15', 6, 0),
    ('55555555-5555-4555-8555-555555555503', '2026-12-15', 4, 0),
    ('55555555-5555-4555-8555-555555555504', '2026-12-15', 2, 0),
    ('55555555-5555-4555-8555-555555555601', '2026-12-15', 7, 0),
    ('55555555-5555-4555-8555-555555555602', '2026-12-15', 5, 0),
    ('55555555-5555-4555-8555-555555555603', '2026-12-15', 3, 0),
    ('55555555-5555-4555-8555-555555555604', '2026-12-15', 2, 0),
    ('55555555-5555-4555-8555-555555555701', '2026-12-15', 8, 0),
    ('55555555-5555-4555-8555-555555555702', '2026-12-15', 6, 0),
    ('55555555-5555-4555-8555-555555555703', '2026-12-15', 4, 0),
    ('55555555-5555-4555-8555-555555555704', '2026-12-15', 3, 0)
ON CONFLICT (room_id, stay_date) DO NOTHING;

-- 13. Relasi default ke package_items untuk 2 paket tambahan
INSERT INTO package_items (id, package_id, item_type, destination_id, day_number, sort_order, notes)
VALUES
    ('88888888-8888-4888-8888-888888888802', '77777777-7777-4777-8777-777777777702', 'destination', '33333333-3333-4333-8333-333333333302', 1, 1, 'Desa Wisata Tegallalang'),
    ('88888888-8888-4888-8888-888888888803', '77777777-7777-4777-8777-777777777703', 'destination', '33333333-3333-4333-8333-333333333303', 1, 1, 'Dataran Tinggi Dieng')
ON CONFLICT (id) DO NOTHING;

INSERT INTO package_items (id, package_id, item_type, room_id, day_number, sort_order, notes)
VALUES
    ('88888888-8888-4888-8888-999999999902', '77777777-7777-4777-8777-777777777702', 'accommodation', '55555555-5555-4555-8555-555555555601', 1, 2, 'Akomodasi default paket Ubud'),
    ('88888888-8888-4888-8888-999999999903', '77777777-7777-4777-8777-777777777703', 'accommodation', '55555555-5555-4555-8555-555555555701', 1, 2, 'Akomodasi default paket Dieng')
ON CONFLICT (id) DO NOTHING;
