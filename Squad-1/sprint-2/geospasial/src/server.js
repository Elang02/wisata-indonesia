'use strict';

const http = require('node:http');
const { createNearbyHandler } = require('./nearby/handler');
const { createGeotagHandler } = require('./exif/upload-handler');
const { sendJson, sendError } = require('./http-utils');

const NEARBY_PATH = '/api/v1/destinations/nearby';
const GEOTAG_PATH = '/api/v1/destinations/geotag';

/**
 * Menyusun server. `db` adalah objek dengan method query(sql, params)
 * (pg.Pool di produksi, objek palsu di tes).
 */
function createServer({ db }) {
  const nearby = createNearbyHandler(db);
  const geotag = createGeotagHandler();

  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');

      if (req.method === 'GET' && url.pathname === '/health') {
        return sendJson(res, 200, { status: 'ok' });
      }
      if (url.pathname === NEARBY_PATH) {
        if (req.method !== 'GET') return sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Gunakan GET');
        return await nearby(req, res, url);
      }
      if (url.pathname === GEOTAG_PATH) {
        if (req.method !== 'POST') return sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Gunakan POST');
        return await geotag(req, res, url);
      }
      return sendError(res, 404, 'NOT_FOUND', 'Endpoint tidak ditemukan');
    } catch (err) {
      console.error(err);
      if (!res.headersSent) {
        return sendError(res, 500, 'INTERNAL_ERROR', 'Terjadi kesalahan pada server');
      }
      res.end();
    }
  });
}

if (require.main === module) {
  const { createPool } = require('./db');
  const port = Number(process.env.PORT) || 3000;
  const server = createServer({ db: createPool() });
  server.listen(port, () => {
    console.log(`API geospasial berjalan di http://localhost:${port}`);
  });
}

module.exports = { createServer, NEARBY_PATH, GEOTAG_PATH };
