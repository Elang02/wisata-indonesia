'use strict';

const { parseSearchParams } = require('./validate');
const { searchDestinations } = require('./query');
const { AMBANG_PRIORITAS } = require('./rules');
const { sendJson, sendError } = require('../http-utils');

const toNumber = (v) => (v === null || v === undefined ? null : Number(v));

/**
 * Bentuk satu hasil. Aturan S2 (TIDAK_DITONJOLKAN): paket tidak dipromosikan,
 * tetapi jumlahnya tetap diberitahukan supaya antarmuka bisa memutuskan.
 */
function toItem(row) {
  const tersembunyi = row.tingkat === 'TIDAK_DITONJOLKAN';
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    rating_avg: toNumber(row.rating_avg),
    review_count: toNumber(row.review_count),
    latitude: toNumber(row.latitude),
    longitude: toNumber(row.longitude),
    rekomendasi: {
      skor: toNumber(row.skor),
      tingkat: row.tingkat,
      model_version: row.model_version ?? null,
      bagian_data: row.bagian_data ?? null,
    },
    jumlah_paket: Number(row.jumlah_paket),
    paket: tersembunyi ? [] : row.paket,
  };
}

function createSearchHandler(db) {
  return async (req, res, url) => {
    const parsed = parseSearchParams(url.searchParams);
    if (!parsed.ok) {
      return sendError(res, 400, 'INVALID_PARAMS', 'Parameter tidak valid', parsed.details);
    }
    const rows = await searchDestinations(db, parsed.value);
    const total = rows.length > 0 ? Number(rows[0].total) : 0;
    return sendJson(res, 200, {
      data: rows.map(toItem),
      meta: {
        page: parsed.value.page,
        limit: parsed.value.limit,
        total,
        q: parsed.value.q,
        ambang_prioritas: AMBANG_PRIORITAS,
      },
    });
  };
}

module.exports = { createSearchHandler, toItem };
