'use strict';

const { parseNearbyParams } = require('./validate');
const { findNearby } = require('./query');
const { sendJson, sendError } = require('../http-utils');

/**
 * GET /api/v1/destinations/nearby?lat=-7.78&lng=110.36&radius=5000&limit=20
 * Mengembalikan destinasi berstatus approved dalam radius (meter),
 * diurutkan dari yang paling dekat.
 */
function createNearbyHandler(db) {
  return async function nearbyHandler(req, res, url) {
    const parsed = parseNearbyParams(url.searchParams);
    if (!parsed.ok) {
      return sendError(res, 400, 'INVALID_PARAMS', 'Parameter tidak valid', parsed.details);
    }

    const params = parsed.value;
    const data = await findNearby(db, params);
    return sendJson(res, 200, {
      data,
      meta: {
        origin: { lat: params.lat, lng: params.lng },
        radius_m: params.radius,
        count: data.length,
      },
    });
  };
}

module.exports = { createNearbyHandler };
