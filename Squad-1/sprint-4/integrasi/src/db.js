'use strict';

/**
 * Membuat koneksi pool ke PostgreSQL. `pg` dimuat di dalam fungsi supaya tes
 * unit (yang memakai database palsu) tetap jalan walau `npm install` belum dijalankan.
 */
function createPool() {
  const { Pool } = require('pg');
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL belum diatur. Salin .env.example menjadi .env lalu isi.');
  }
  return new Pool({ connectionString });
}

module.exports = { createPool };
