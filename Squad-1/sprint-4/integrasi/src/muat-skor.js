'use strict';

/**
 * Memuat data/skor_semua.csv (hasil Fase 2) ke tabel destination_rekomendasi.
 * Pencocokan destinasi: slug dari kolom `nama` (huruf kecil, spasi -> tanda hubung)
 * dibandingkan dengan destinations.slug. Baris tanpa pasangan hanya dilaporkan.
 *
 *   npm run muat-skor
 */
const fs = require('node:fs');
const path = require('node:path');

const MODEL_VERSION = 'knn-k3-2026-12';

function slugify(nama) {
  return nama
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Parser CSV kecil: mendukung tanda kutip ganda dan akhir baris CRLF. */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i += 1; }
      else if (c === '"') inQuotes = false;
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field !== '' || row.length > 0) { row.push(field); rows.push(row); }
  const [header, ...body] = rows.filter((r) => r.length > 1 || r[0] !== '');
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i]])));
}

const UPSERT_SQL = `
INSERT INTO destination_rekomendasi (destination_id, skor, model_version, bagian_data)
SELECT d.id, $2::numeric, $3, $4 FROM destinations d WHERE d.slug = $1
ON CONFLICT (destination_id) DO UPDATE
  SET skor = EXCLUDED.skor, model_version = EXCLUDED.model_version,
      bagian_data = EXCLUDED.bagian_data, computed_at = now()
RETURNING destination_id`;

async function muatSkor(db, baris, modelVersion = MODEL_VERSION) {
  let cocok = 0;
  const tanpaPasangan = [];
  for (const r of baris) {
    const res = await db.query(UPSERT_SQL, [slugify(r.nama), Number(r.skor), modelVersion, r.bagian || null]);
    if (res.rows.length > 0) cocok += 1;
    else tanpaPasangan.push(r.nama);
  }
  return { cocok, tanpaPasangan };
}

if (require.main === module) {
  (async () => {
    const { createPool } = require('./db');
    const csvPath = process.env.SKOR_CSV || path.join(__dirname, '..', '..', 'data', 'skor_semua.csv');
    const baris = parseCsv(fs.readFileSync(csvPath, 'utf8'));
    const pool = createPool();
    try {
      const { cocok, tanpaPasangan } = await muatSkor(pool, baris);
      console.log(`Dibaca ${baris.length} baris skor. Cocok dengan destinations: ${cocok}. Tanpa pasangan: ${tanpaPasangan.length}.`);
      if (tanpaPasangan.length > 0 && tanpaPasangan.length <= 20) console.log('Tanpa pasangan:', tanpaPasangan.join('; '));
    } finally {
      await pool.end();
    }
  })().catch((err) => { console.error(err); process.exit(1); });
}

module.exports = { slugify, parseCsv, muatSkor, MODEL_VERSION };
