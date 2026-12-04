'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { parseNearbyParams } = require('../src/nearby/validate');
const { NEARBY_SQL, findNearby } = require('../src/nearby/query');
const { createServer } = require('../src/server');

const params = (obj) => parseNearbyParams(new URLSearchParams(obj));

// ---------- Unit: validasi parameter ----------

test('validasi: lat dan lng wajib, radius default 5000, limit default 20', () => {
  const r = params({ lat: '-7.78', lng: '110.36' });
  assert.equal(r.ok, true);
  assert.deepEqual(r.value, { lat: -7.78, lng: 110.36, radius: 5000, limit: 20, categoryId: null });
});

test('validasi: lat/lng hilang atau di luar rentang ditolak dengan detail per field', () => {
  const r = params({ lat: '95', radius: '0' });
  assert.equal(r.ok, false);
  assert.deepEqual(r.details.map((d) => d.field).sort(), ['lat', 'lng', 'radius']);
});

test('validasi: teks bukan angka dan string kosong ditolak', () => {
  assert.equal(params({ lat: 'abc', lng: '110' }).ok, false);
  assert.equal(params({ lat: '', lng: '110' }).ok, false);
});

test('validasi: radius maksimum 50000 m, limit maksimum 100', () => {
  assert.equal(params({ lat: '0', lng: '0', radius: '50000' }).ok, true);
  assert.equal(params({ lat: '0', lng: '0', radius: '50001' }).ok, false);
  assert.equal(params({ lat: '0', lng: '0', limit: '101' }).ok, false);
  assert.equal(params({ lat: '0', lng: '0', limit: '2.5' }).ok, false);
});

// ---------- Unit: SQL ----------

test('SQL memakai ST_DWithin pada geography, filter approved, dan urut jarak terdekat', () => {
  assert.match(NEARBY_SQL, /ST_DWithin\(d\.coordinates::geography, p\.geog, \$3\)/);
  assert.match(NEARBY_SQL, /d\.status = 'approved'/);
  assert.match(NEARBY_SQL, /ORDER BY distance_m ASC/);
  assert.match(NEARBY_SQL, /ST_MakePoint\(\$1, \$2\)/); // lng dulu, lalu lat
});

test('findNearby mengirim argumen (lng, lat, radius, limit, kategori) dengan urutan benar', async () => {
  let captured;
  const db = { query: async (sql, args) => { captured = args; return { rows: [] }; } };
  await findNearby(db, { lat: -7.78, lng: 110.36, radius: 3000, limit: 10, categoryId: 2 });
  assert.deepEqual(captured, [110.36, -7.78, 3000, 10, 2]);
});

test('findNearby mengubah baris DB: rating string -> angka, jarak dibulatkan 1 desimal', async () => {
  const db = {
    query: async () => ({
      rows: [{
        id: 'a', name: 'Tugu Jogja', slug: 'tugu-jogja', category_id: 1, address: null,
        rating_avg: '4.60', latitude: -7.7828, longitude: 110.367, distance_m: 1234.5678,
      }],
    }),
  };
  const [row] = await findNearby(db, { lat: 0, lng: 0, radius: 1, limit: 1, categoryId: null });
  assert.equal(row.rating_avg, 4.6);
  assert.equal(row.distance_m, 1234.6);
});

// ---------- Integrasi HTTP dengan database palsu ----------

async function withServer(db, fn) {
  const server = createServer({ db });
  await new Promise((resolve) => server.listen(0, resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(base);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('GET nearby: sukses mengembalikan data dan meta dengan urutan dari DB', () => {
  const rows = [
    { id: '1', name: 'Tugu Jogja', slug: 'tugu', category_id: 1, address: null, rating_avg: '4.50', latitude: -7.78, longitude: 110.36, distance_m: 120 },
    { id: '2', name: 'Keraton', slug: 'keraton', category_id: 1, address: null, rating_avg: null, latitude: -7.80, longitude: 110.36, distance_m: 2500 },
  ];
  return withServer({ query: async () => ({ rows }) }, async (base) => {
    const res = await fetch(`${base}/api/v1/destinations/nearby?lat=-7.7828&lng=110.3670&radius=3000`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body.data.map((d) => d.name), ['Tugu Jogja', 'Keraton']);
    assert.equal(body.meta.count, 2);
    assert.equal(body.meta.radius_m, 3000);
    assert.deepEqual(body.meta.origin, { lat: -7.7828, lng: 110.367 });
  });
});

test('GET nearby: parameter salah -> 400 dan DB tidak dipanggil', () => {
  let called = false;
  return withServer({ query: async () => { called = true; return { rows: [] }; } }, async (base) => {
    const res = await fetch(`${base}/api/v1/destinations/nearby?lat=200`);
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.error.code, 'INVALID_PARAMS');
    assert.ok(body.error.details.length >= 2);
    assert.equal(called, false);
  });
});

test('GET nearby: tidak ada hasil -> 200 dengan data kosong', () =>
  withServer({ query: async () => ({ rows: [] }) }, async (base) => {
    const res = await fetch(`${base}/api/v1/destinations/nearby?lat=-7.78&lng=110.36`);
    assert.equal(res.status, 200);
    assert.deepEqual((await res.json()).data, []);
  }));

test('GET nearby: DB error -> 500 tanpa membocorkan detail', () => {
  const origError = console.error;
  console.error = () => {};
  return withServer({ query: async () => { throw new Error('rahasia: password db'); } }, async (base) => {
    const res = await fetch(`${base}/api/v1/destinations/nearby?lat=-7.78&lng=110.36`);
    assert.equal(res.status, 500);
    const text = await res.text();
    assert.ok(!text.includes('rahasia'));
  }).finally(() => { console.error = origError; });
});

test('POST nearby -> 405, jalur tidak dikenal -> 404, /health -> 200', () =>
  withServer({ query: async () => ({ rows: [] }) }, async (base) => {
    assert.equal((await fetch(`${base}/api/v1/destinations/nearby`, { method: 'POST' })).status, 405);
    assert.equal((await fetch(`${base}/tidak-ada`)).status, 404);
    assert.equal((await fetch(`${base}/health`)).status, 200);
  }));
