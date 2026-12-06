-- Skor rekomendasi k-NN per destinasi (Issue #16, Sprint 4).
-- Tabel terpisah (bukan kolom di destinations) agar skor bisa dihitung ulang tanpa mengubah
-- data inti, mengikuti pola destination_segments di Squad-1/sprint-3/docs/rancangan_api_filter_katalog.md.
--
-- Prasyarat: tabel destinations dari Squad-1/sprint-1/schema.sql.
-- Jalankan:  psql "<DATABASE_URL>" -f sql/01_destination_rekomendasi.sql

CREATE TABLE IF NOT EXISTS destination_rekomendasi (
    destination_id uuid PRIMARY KEY REFERENCES destinations(id) ON DELETE CASCADE,
    skor           numeric(4,3) NOT NULL CHECK (skor >= 0 AND skor <= 1),
    model_version  varchar(40)  NOT NULL,
    bagian_data    varchar(10),                 -- 'latih' / 'uji' (hanya untuk audit), NULL untuk destinasi baru
    computed_at    timestamptz  NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_destination_rekomendasi_skor
    ON destination_rekomendasi (skor DESC);

COMMENT ON TABLE destination_rekomendasi IS
    'Skor kelayakan k-NN (proporsi 3 tetangga terdekat berlabel layak). Ambang tampilan: docs/aturan_skor.json';
COMMENT ON COLUMN destination_rekomendasi.bagian_data IS
    'latih = skor in-sample (optimistis); uji = skor di luar data latih. Hanya untuk audit.';
