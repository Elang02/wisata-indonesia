'use strict';

/**
 * Query pencarian destinasi terdekat.
 *
 * Kenapa pakai ::geography?
 *  - Kolom `coordinates` bertipe geometry(Point, 4326), satuannya derajat.
 *  - Dengan di-cast ke geography, ST_DWithin dan ST_Distance memakai METER
 *    (jarak permukaan bumi), jadi radius 5000 benar-benar 5 km.
 *  - Sprint 1 sudah membuat indeks GIST di ((coordinates::geography)) bernama
 *    idx_destinations_geography_gist, jadi ekspresi di bawah ini memakai indeks itu.
 *
 * Urutan argumen ST_MakePoint adalah (longitude, latitude), bukan (lat, lng).
 *
 * Parameter:
 *   $1 = lng, $2 = lat, $3 = radius (meter), $4 = limit, $5 = category_id atau NULL
 */
const NEARBY_SQL = `
SELECT
  d.id,
  d.name,
  d.slug,
  d.category_id,
  d.address,
  d.rating_avg,
  d.latitude,
  d.longitude,
  ST_Distance(d.coordinates::geography, p.geog) AS distance_m
FROM destinations d
CROSS JOIN (
  SELECT ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography AS geog
) p
WHERE d.status = 'approved'
  AND ST_DWithin(d.coordinates::geography, p.geog, $3)
  AND ($5::int IS NULL OR d.category_id = $5::int)
ORDER BY distance_m ASC, d.id ASC
LIMIT $4
`;

async function findNearby(db, { lat, lng, radius, limit, categoryId }) {
  const result = await db.query(NEARBY_SQL, [lng, lat, radius, limit, categoryId]);
  return result.rows.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    category_id: row.category_id,
    address: row.address,
    rating_avg: row.rating_avg === null ? null : Number(row.rating_avg),
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    distance_m: Math.round(Number(row.distance_m) * 10) / 10,
  }));
}

module.exports = { NEARBY_SQL, findNearby };
