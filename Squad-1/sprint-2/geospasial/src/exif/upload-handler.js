'use strict';
const { sendError } = require('../http-utils');

// SEMENTARA: isi sebenarnya dikerjakan Roro (Skenario 2, ekstraksi EXIF).
function createGeotagHandler() {
  return async (req, res) => sendError(res, 501, 'NOT_IMPLEMENTED', 'Ekstraksi EXIF belum tersedia');
}
module.exports = { createGeotagHandler };