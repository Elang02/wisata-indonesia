'use strict';

const http = require('node:http');
const { createSearchHandler } = require('./cari/handler');
const { sendJson, sendError } = require('./http-utils');

const SEARCH_PATH = '/api/v1/destinations/search';

/** `db` = objek dengan method query(sql, params) (pg.Pool di produksi, objek palsu di tes). */
function createServer({ db }) {
  const search = createSearchHandler(db);

  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');

      if (req.method === 'GET' && url.pathname === '/health') {
        return sendJson(res, 200, { status: 'ok' });
      }
      if (url.pathname === SEARCH_PATH) {
        if (req.method !== 'GET') return sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Gunakan GET');
        return await search(req, res, url);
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
  const port = Number(process.env.PORT) || 3100;
  createServer({ db: createPool() }).listen(port, () => {
    console.log(`API pencarian destinasi + paket berjalan di http://localhost:${port}`);
  });
}

module.exports = { createServer, SEARCH_PATH };
