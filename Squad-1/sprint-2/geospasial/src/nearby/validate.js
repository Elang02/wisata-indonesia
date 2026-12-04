'use strict';

// Batas parameter pencarian. Diletakkan di satu tempat supaya mudah diubah.
const DEFAULT_RADIUS_M = 5000;
const MAX_RADIUS_M = 50000;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

function toNumber(raw) {
  if (raw === null || raw === undefined || raw.trim() === '') return NaN;
  return Number(raw);
}

/**
 * Membaca dan memeriksa query string dari /api/v1/destinations/nearby.
 * Mengembalikan { ok: true, value } atau { ok: false, details: [...] }.
 *
 * lat      wajib, -90..90
 * lng      wajib, -180..180
 * radius   opsional, meter, 1..50000 (default 5000)
 * limit    opsional, 1..100 (default 20)
 * category_id opsional, bilangan bulat positif
 */
function parseNearbyParams(searchParams) {
  const details = [];

  const lat = toNumber(searchParams.get('lat'));
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    details.push({ field: 'lat', message: 'lat wajib diisi, angka antara -90 dan 90' });
  }

  const lng = toNumber(searchParams.get('lng'));
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    details.push({ field: 'lng', message: 'lng wajib diisi, angka antara -180 dan 180' });
  }

  let radius = DEFAULT_RADIUS_M;
  if (searchParams.has('radius')) {
    radius = toNumber(searchParams.get('radius'));
    if (!Number.isFinite(radius) || radius < 1 || radius > MAX_RADIUS_M) {
      details.push({
        field: 'radius',
        message: `radius (meter) harus angka antara 1 dan ${MAX_RADIUS_M}`,
      });
    }
  }

  let limit = DEFAULT_LIMIT;
  if (searchParams.has('limit')) {
    limit = toNumber(searchParams.get('limit'));
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
      details.push({ field: 'limit', message: `limit harus bilangan bulat antara 1 dan ${MAX_LIMIT}` });
    }
  }

  let categoryId = null;
  if (searchParams.has('category_id')) {
    categoryId = toNumber(searchParams.get('category_id'));
    if (!Number.isInteger(categoryId) || categoryId < 1) {
      details.push({ field: 'category_id', message: 'category_id harus bilangan bulat positif' });
    }
  }

  if (details.length > 0) return { ok: false, details };
  return { ok: true, value: { lat, lng, radius, limit, categoryId } };
}

module.exports = { parseNearbyParams, DEFAULT_RADIUS_M, MAX_RADIUS_M, DEFAULT_LIMIT, MAX_LIMIT };
