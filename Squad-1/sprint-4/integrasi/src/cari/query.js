'use strict';

const { AMBANG_PRIORITAS } = require('./rules');

/**
 * Pencarian destinasi + paket wisata + skor rekomendasi (Issue #16).
 *
 * Relasi: destinations <- package_items (item_type = 'destination') -> tour_packages -> partners.
 * Satu paket bisa memuat destinasi yang sama di beberapa hari, maka paket di-DISTINCT per destinasi.
 *
 * Parameter: $1 kata kunci nama (sudah di-escape untuk LIKE, atau NULL), $2 ambang PRIORITAS,
 *            $3 limit, $4 offset, $5 hanya destinasi yang punya paket.
 */
const SEARCH_SQL = `
WITH kandidat AS (
  SELECT d.id, d.name, d.slug, d.rating_avg, d.review_count, d.latitude, d.longitude,
         r.skor, r.model_version, r.bagian_data,
         CASE WHEN r.skor IS NULL THEN 'BELUM_DINILAI'
              WHEN r.skor >= $2::numeric THEN 'PRIORITAS'
              ELSE 'TIDAK_DITONJOLKAN' END AS tingkat,
         COALESCE(pk.jumlah_paket, 0) AS jumlah_paket,
         COALESCE(pk.paket, '[]'::json) AS paket
  FROM destinations d
  LEFT JOIN destination_rekomendasi r ON r.destination_id = d.id
  LEFT JOIN LATERAL (
    SELECT COUNT(*)::int AS jumlah_paket,
           json_agg(json_build_object(
             'package_id',    x.id,
             'title',         x.title,
             'package_type',  x.package_type,
             'duration_days', x.duration_days,
             'min_pax',       x.min_pax,
             'max_pax',       x.max_pax,
             'base_price',    x.base_price::float8,
             'partner_name',  x.business_name
           ) ORDER BY x.base_price, x.title) AS paket
    FROM (
      SELECT DISTINCT tp.id, tp.title, tp.package_type, tp.duration_days,
             tp.min_pax, tp.max_pax, tp.base_price, pa.business_name
      FROM package_items pi
      JOIN tour_packages tp ON tp.id = pi.package_id
      LEFT JOIN partners pa ON pa.id = tp.partner_id
      WHERE pi.destination_id = d.id
        AND pi.item_type = 'destination'
    ) x
  ) pk ON TRUE
  WHERE d.status = 'approved'
    AND ($1::text IS NULL OR d.name ILIKE '%' || $1::text || '%')
)
SELECT *, COUNT(*) OVER () AS total
FROM kandidat
WHERE (NOT $5::boolean OR jumlah_paket > 0)
ORDER BY CASE tingkat WHEN 'PRIORITAS' THEN 0 WHEN 'BELUM_DINILAI' THEN 1 ELSE 2 END,
         skor DESC NULLS LAST,
         rating_avg DESC NULLS LAST,
         name ASC
LIMIT $3::int OFFSET $4::int
`;

/** Escape karakter khusus LIKE (\\, %, _) agar kata kunci dicari apa adanya. */
function escapeLike(text) {
  return text.replace(/[\\%_]/g, (c) => `\\${c}`);
}

function buildSearchQuery({ q, page, limit, onlyWithPackages }) {
  return {
    text: SEARCH_SQL,
    values: [q === null ? null : escapeLike(q), AMBANG_PRIORITAS, limit, (page - 1) * limit, onlyWithPackages],
  };
}

async function searchDestinations(db, params) {
  const { text, values } = buildSearchQuery(params);
  const { rows } = await db.query(text, values);
  return rows;
}

module.exports = { SEARCH_SQL, escapeLike, buildSearchQuery, searchDestinations };
