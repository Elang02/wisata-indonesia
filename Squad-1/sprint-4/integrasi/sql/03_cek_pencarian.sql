-- Pemeriksaan cepat setelah 01, 02, dan `npm run muat-skor`.
-- Jalankan:  psql "<DATABASE_URL>" -f sql/03_cek_pencarian.sql

\echo '--- Jumlah destinasi per status (hanya approved yang boleh tampil)'
SELECT status, COUNT(*) FROM destinations GROUP BY status ORDER BY status;

\echo '--- Skor termuat (harus > 0 setelah muat-skor)'
SELECT COUNT(*) AS jumlah_skor FROM destination_rekomendasi;

\echo '--- Paket per destinasi lewat package_items'
SELECT d.name, COUNT(DISTINCT pi.package_id) AS jumlah_paket
FROM destinations d
JOIN package_items pi ON pi.destination_id = d.id AND pi.item_type = 'destination'
GROUP BY d.name ORDER BY d.name;

\echo '--- Destinasi approved tanpa skor (akan berstatus BELUM_DINILAI)'
SELECT d.name FROM destinations d
LEFT JOIN destination_rekomendasi r ON r.destination_id = d.id
WHERE d.status = 'approved' AND r.destination_id IS NULL ORDER BY d.name;

\echo '--- Rencana eksekusi query inti (cari "Pantai")'
EXPLAIN (COSTS OFF)
SELECT d.id FROM destinations d WHERE d.status = 'approved' AND d.name ILIKE '%Pantai%';
