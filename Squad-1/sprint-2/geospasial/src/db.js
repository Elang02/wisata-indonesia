'use strict';

/**
 * Membuat koneksi pool ke PostgreSQL (PostGIS harus sudah aktif).
 * `pg` dimuat di dalam fungsi supaya tes (yang memakai database palsu)
 * tetap bisa jalan walau `npm install` belum dijalankan.
 */
function createPool() {
  const { Pool } = require('pg');
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL belum diatur. Salin .env.example lalu isi, atau export variabelnya.');
  }
  return new Pool({ connectionString });
}

module.exports = { createPool };
