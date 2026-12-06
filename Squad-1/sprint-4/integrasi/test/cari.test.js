'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { parseSearchParams } = require('../src/cari/validate');
const { escapeLike, buildSearchQuery, SEARCH_SQL } = require('../src/cari/query');
const { AMBANG_PRIORITAS, tingkatDariSkor } = require('../src/cari/rules');
const { toItem } = require('../src/cari/handler');
const { createServer } = require('../src/server');
const { slugify, parseCsv, muatSkor } = require('../src/muat-skor');

const params = (obj) => parseSearchParams(new URLSearchParams(obj));

// ---------- validasi parameter ----------

test('validasi: semua parameter opsional, default page 1, limit 20, tanpa filter paket', () => {
  const r = params({});
  assert.equal(r.ok, true);
  assert.deepEqual(r.value, { q: null, page: 1, limit: 20, onlyWithPackages: false });
});

test('validasi: q dipangkas spasi, q kosong menjadi null', () => {
  assert.equal(params({ q: '  ijen  ' }).value.q, 'ijen');
  assert.equal(params({ q: '   ' }).value.q, null);
});

test('validasi: q lebih dari 100 karakter, limit > 50, page 0, bukan bilangan bulat ditolak', () => {
  assert.equal(params({ q: 'a'.repeat(101) }).ok, false);
  assert.equal(params({ limit: '51' }).ok, false);
  assert.equal(params({ limit: '50' }).ok, true);
  assert.equal(params({ page: '0' }).ok, false);
  assert.equal(params({ page: '2.5' }).ok, false);
  assert.equal(params({ limit: 'abc' }).ok, false);
});

test('validasi: only_with_packages hanya menerima true/false/1/0', () => {
  assert.equal(params({ only_with_packages: 'true' }).value.onlyWithPackages, true);
  assert.equal(params({ only_with_packages: '1' }).value.onlyWithPackages, true);
  assert.equal(params({ only_with_packages: '0' }).value.onlyWithPackages, false);
  assert.equal(params({ only_with_packages: 'mungkin' }).ok, false);
});

test('validasi: semua kesalahan dilaporkan sekaligus per field', () => {
  const r = params({ page: '0', limit: '999', only_with_packages: 'x' });
  assert.equal(r.ok, false);
  assert.deepEqual(r.details.map((d) => d.field).sort(), ['limit', 'only_with_packages', 'page']);
});

// ---------- aturan skor ----------

test('aturan: ambang PRIORITAS dibaca dari docs/aturan_skor.json (0,5)', () => {
  const json = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'docs', 'aturan_skor.json'), 'utf8'));
  assert.equal(AMBANG_PRIORITAS, json.find((a) => a.maka === 'PRIORITAS').jika_skor_minimal);
  assert.equal(AMBANG_PRIORITAS, 0.5);
});

test('aturan: batas tepat 0,5 = PRIORITAS, di bawahnya TIDAK_DITONJOLKAN, tanpa skor BELUM_DINILAI', () => {
  assert.equal(tingkatDariSkor(1), 'PRIORITAS');
  assert.equal(tingkatDariSkor(0.5), 'PRIORITAS');
  assert.equal(tingkatDariSkor(0.499), 'TIDAK_DITONJOLKAN');
  assert.equal(tingkatDariSkor(0), 'TIDAK_DITONJOLKAN');
  assert.equal(tingkatDariSkor(null), 'BELUM_DINILAI');
});

// ---------- SQL ----------

test('escapeLike: %, _ dan \\ dicari apa adanya', () => {
  assert.equal(escapeLike('100%_a\\b'), '100\\%\\_a\\\\b');
});

test('SQL: hanya approved, paket lewat package_items bertipe destination, DISTINCT, urut tingkat lalu skor', () => {
  assert.match(SEARCH_SQL, /d\.status = 'approved'/);
  assert.match(SEARCH_SQL, /pi\.item_type = 'destination'/);
  assert.match(SEARCH_SQL, /SELECT DISTINCT tp\.id/);
  assert.match(SEARCH_SQL, /JOIN tour_packages tp ON tp\.id = pi\.package_id/);
  assert.match(SEARCH_SQL, /ORDER BY CASE tingkat WHEN 'PRIORITAS' THEN 0 WHEN 'BELUM_DINILAI' THEN 1 ELSE 2 END/);
  assert.match(SEARCH_SQL, /skor DESC NULLS LAST/);
});

test('SQL: kata kunci selalu lewat parameter, tidak pernah disisipkan ke teks SQL', () => {
  const evil = "'; DROP TABLE destinations; --";
  const { text, values } = buildSearchQuery({ q: evil, page: 1, limit: 20, onlyWithPackages: false });
  assert.equal(text.includes('DROP TABLE'), false);
  assert.equal(values[0], evil);
});

test('buildSearchQuery: urutan parameter dan offset halaman', () => {
  const { values } = buildSearchQuery({ q: 'a_b', page: 3, limit: 10, onlyWithPackages: true });
  assert.deepEqual(values, ['a\\_b', AMBANG_PRIORITAS, 10, 20, true]);
  assert.equal(buildSearchQuery({ q: null, page: 1, limit: 20, onlyWithPackages: false }).values[0], null);
});

// ---------- bentuk hasil ----------

const barisDasar = {
  id: 'u1', name: 'Pantai A', slug: 'pantai-a', rating_avg: '4.50', review_count: 100,
  latitude: -1.5, longitude: 110.25, skor: '1.000', model_version: 'knn-k3-2026-12', bagian_data: 'uji',
  tingkat: 'PRIORITAS', jumlah_paket: 1,
  paket: [{ package_id: 'p1', title: 'Paket 1', base_price: 350000 }], total: '1',
};

test('toItem: PRIORITAS menyertakan paket dan mengubah angka teks menjadi number', () => {
  const item = toItem(barisDasar);
  assert.equal(item.rating_avg, 4.5);
  assert.equal(item.rekomendasi.skor, 1);
  assert.equal(item.jumlah_paket, 1);
  assert.equal(item.paket.length, 1);
});

test('toItem: TIDAK_DITONJOLKAN (aturan S2) menyembunyikan paket tetapi jumlahnya tetap ada', () => {
  const item = toItem({ ...barisDasar, skor: '0.333', tingkat: 'TIDAK_DITONJOLKAN' });
  assert.deepEqual(item.paket, []);
  assert.equal(item.jumlah_paket, 1);
});

test('toItem: BELUM_DINILAI tetap menyertakan paket, skor null', () => {
  const item = toItem({ ...barisDasar, skor: null, model_version: null, bagian_data: null, tingkat: 'BELUM_DINILAI' });
  assert.equal(item.rekomendasi.skor, null);
  assert.equal(item.rekomendasi.tingkat, 'BELUM_DINILAI');
  assert.equal(item.paket.length, 1);
});

// ---------- server dengan database palsu ----------

async function withServer(db, fn) {
  const server = createServer({ db }).listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://localhost:${server.address().port}`;
  try { await fn(base); } finally { server.close(); }
}

test('server: 200 dengan data, meta (total, page, limit, ambang) dan parameter terkirim ke query', async () => {
  let dipanggil;
  const db = { query: async (text, values) => { dipanggil = values; return { rows: [barisDasar, { ...barisDasar, id: 'u2', total: '1' }].map((r) => ({ ...r, total: '7' })) }; } };
  await withServer(db, async (base) => {
    const res = await fetch(`${base}/api/v1/destinations/search?q=pantai&page=2&limit=2&only_with_packages=true`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.length, 2);
    assert.deepEqual(body.meta, { page: 2, limit: 2, total: 7, q: 'pantai', ambang_prioritas: 0.5 });
    assert.deepEqual(dipanggil, ['pantai', 0.5, 2, 2, true]);
  });
});

test('server: hasil kosong tetap 200 dengan data [] dan total 0', async () => {
  await withServer({ query: async () => ({ rows: [] }) }, async (base) => {
    const res = await fetch(`${base}/api/v1/destinations/search?q=tidakada`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body.data, []);
    assert.equal(body.meta.total, 0);
  });
});

test('server: parameter salah = 400 dan database tidak dipanggil', async () => {
  let dipanggil = false;
  await withServer({ query: async () => { dipanggil = true; return { rows: [] }; } }, async (base) => {
    const res = await fetch(`${base}/api/v1/destinations/search?limit=999`);
    assert.equal(res.status, 400);
    assert.equal((await res.json()).error.code, 'INVALID_PARAMS');
    assert.equal(dipanggil, false);
  });
});

test('server: metode selain GET = 405, path tak dikenal = 404, galat database = 500 tanpa bocor detail', async () => {
  const db = { query: async () => { throw new Error('rahasia: password db'); } };
  await withServer(db, async (base) => {
    assert.equal((await fetch(`${base}/api/v1/destinations/search`, { method: 'POST' })).status, 405);
    assert.equal((await fetch(`${base}/api/v1/destinations/lain`)).status, 404);
    const res = await fetch(`${base}/api/v1/destinations/search`);
    assert.equal(res.status, 500);
    assert.equal(JSON.stringify(await res.json()).includes('rahasia'), false);
  });
});

// ---------- pemuat skor ----------

test('slugify: huruf kecil, tanda baca menjadi tanda hubung, aksen dibuang', () => {
  assert.equal(slugify('Pantai Manggar Segarasari'), 'pantai-manggar-segarasari');
  assert.equal(slugify('Taman Nasional Ujung Kulon (Banten)'), 'taman-nasional-ujung-kulon-banten');
  assert.equal(slugify('Café Étoile'), 'cafe-etoile');
});

test('parseCsv: kutip ganda, koma di dalam kutip, dan CRLF', () => {
  const rows = parseCsv('id,nama,skor\r\nD1,"Pantai, Indah",1\r\nD2,Candi X,0.333\r\n');
  assert.deepEqual(rows, [
    { id: 'D1', nama: 'Pantai, Indah', skor: '1' },
    { id: 'D2', nama: 'Candi X', skor: '0.333' },
  ]);
});

test('muatSkor: menghitung yang cocok dan yang tanpa pasangan, parameter ke database benar', async () => {
  const dipanggil = [];
  const db = { query: async (text, values) => { dipanggil.push(values); return { rows: values[0] === 'pantai-a' ? [{ destination_id: 'x' }] : [] }; } };
  const hasil = await muatSkor(db, [
    { id: 'D1', nama: 'Pantai A', skor: '1', bagian: 'uji' },
    { id: 'D2', nama: 'Tempat B', skor: '0.333', bagian: '' },
  ], 'v-uji');
  assert.deepEqual(hasil, { cocok: 1, tanpaPasangan: ['Tempat B'] });
  assert.deepEqual(dipanggil[0], ['pantai-a', 1, 'v-uji', 'uji']);
  assert.deepEqual(dipanggil[1], ['tempat-b', 0.333, 'v-uji', null]);
});

test('data/skor_semua.csv (hasil Fase 2) terbaca: 195 baris, skor 0..1, bagian latih/uji', () => {
  const csv = fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'skor_semua.csv'), 'utf8');
  const rows = parseCsv(csv);
  assert.equal(rows.length, 195);
  for (const r of rows) {
    const s = Number(r.skor);
    assert.ok(s >= 0 && s <= 1, `skor di luar 0..1 pada ${r.id}`);
    assert.ok(['latih', 'uji'].includes(r.bagian), `bagian tak dikenal pada ${r.id}`);
  }
  assert.equal(rows.filter((r) => r.bagian === 'uji').length, 59);
});
