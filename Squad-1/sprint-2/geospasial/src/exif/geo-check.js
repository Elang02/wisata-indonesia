'use strict';

// Kotak pembatas kasar wilayah Indonesia (Sabang sampai Merauke, Miangas sampai Rote).
const INDONESIA_BBOX = { minLat: -11.5, maxLat: 6.5, minLng: 94.5, maxLng: 141.5 };

function isValidWgs84(lat, lng) {
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}

/** Banyak kamera menulis 0,0 ("Null Island") saat GPS belum mengunci sinyal. */
function isNullIsland(lat, lng) {
  return lat === 0 && lng === 0;
}

function isWithinIndonesia(lat, lng) {
  const b = INDONESIA_BBOX;
  return lat >= b.minLat && lat <= b.maxLat && lng >= b.minLng && lng <= b.maxLng;
}

module.exports = { INDONESIA_BBOX, isValidWgs84, isNullIsland, isWithinIndonesia };
