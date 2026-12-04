'use strict';

const { extractGps, ExifError } = require('./parse-gps');
const { isValidWgs84, isNullIsland, isWithinIndonesia } = require('./geo-check');
const { sendJson, sendError } = require('../http-utils');

const MAX_PHOTO_BYTES = 10 * 1024 * 1024; // 10 MB
const MULTIPART_OVERHEAD = 64 * 1024;
const FIELD_NAME = 'photo';

class PayloadTooLarge extends Error {}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new PayloadTooLarge());
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

/**
 * POST /api/v1/destinations/geotag  (multipart/form-data, field "photo")
 * Mengekstrak koordinat GPS dari metadata EXIF foto, sehingga pin di peta
 * terisi otomatis saat pengguna mengunggah destinasi baru.
 */
function createGeotagHandler() {
  return async function geotagHandler(req, res) {
    const contentType = req.headers['content-type'] || '';
    if (!contentType.toLowerCase().startsWith('multipart/form-data')) {
      return sendError(res, 415, 'UNSUPPORTED_MEDIA_TYPE', 'Kirim sebagai multipart/form-data dengan field "photo"');
    }

    let body;
    try {
      body = await readBody(req, MAX_PHOTO_BYTES + MULTIPART_OVERHEAD);
    } catch (err) {
      if (err instanceof PayloadTooLarge) {
        return sendError(res, 413, 'PAYLOAD_TOO_LARGE', 'Ukuran foto maksimal 10 MB');
      }
      throw err;
    }

    let form;
    try {
      form = await new Request('http://localhost/upload', {
        method: 'POST',
        headers: { 'content-type': contentType },
        body,
      }).formData();
    } catch {
      return sendError(res, 400, 'INVALID_MULTIPART', 'Body multipart tidak dapat dibaca');
    }

    const file = form.get(FIELD_NAME);
    if (!file || typeof file === 'string') {
      return sendError(res, 400, 'PHOTO_REQUIRED', `Field "${FIELD_NAME}" berisi berkas foto wajib diisi`);
    }
    if (file.size > MAX_PHOTO_BYTES) {
      return sendError(res, 413, 'PAYLOAD_TOO_LARGE', 'Ukuran foto maksimal 10 MB');
    }

    const photo = Buffer.from(await file.arrayBuffer());

    let gps;
    try {
      gps = extractGps(photo);
    } catch (err) {
      if (err instanceof ExifError) {
        return sendError(res, 415, 'UNSUPPORTED_PHOTO', `Foto tidak dapat dibaca: ${err.message}. Gunakan foto JPEG.`);
      }
      throw err;
    }

    if (!gps) {
      return sendError(
        res, 422, 'NO_GPS_METADATA',
        'Foto tidak memiliki data lokasi GPS. Tandai lokasi secara manual di peta.',
      );
    }
    if (!isValidWgs84(gps.latitude, gps.longitude) || isNullIsland(gps.latitude, gps.longitude)) {
      return sendError(
        res, 422, 'INVALID_GPS_METADATA',
        'Data GPS pada foto tidak valid. Tandai lokasi secara manual di peta.',
      );
    }

    return sendJson(res, 200, {
      data: {
        latitude: gps.latitude,
        longitude: gps.longitude,
        altitude_m: gps.altitude_m,
        taken_at: gps.taken_at,
        source: 'exif',
        within_indonesia: isWithinIndonesia(gps.latitude, gps.longitude),
        // Format GeoJSON: urutan [longitude, latitude], siap dipakai peta / PostGIS
        geometry: { type: 'Point', coordinates: [gps.longitude, gps.latitude] },
      },
    });
  };
}

module.exports = { createGeotagHandler, MAX_PHOTO_BYTES };
