'use strict';

/**
 * Tes integrasi terhadap PostgreSQL + PostGIS sungguhan.
 * Prasyarat: sql/01 dan sql/02 sudah dijalankan, `npm run muat-skor` sudah dijalankan,
 * dan DATABASE_URL diatur. Tanpa DATABASE_URL, tes ini dilewati.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../src/server');

const skip = process.env.DATABASE_URL ? false : 'DATABASE_URL belum diatur (tes integrasi dilewati)';

async function dengan(fn) {
  const { createPool } = require('../src/db');
  const pool = createPool();
  const server = createServer({ db: pool }).listen(0);
  await new Promise((r) => server.once('listening', r));
  const cari = async (qs) => (await fetch(`http://localhost:${server.address().port}/api/v1/destinations/search${qs}`)).json();
  try { await fn(cari); } finally { server.close(); await pool.end(); }
}

test('integrasi: q=pantai hanya approved, PRIORITAS di atas dan TIDAK_DITONJOLKAN paling bawah', { skip }, async () => {
  await dengan(async (cari) => {
    const body = await cari('?q=pantai');
    const nama = body.data.map((d) => d.name);
    assert.equal(nama.includes('Pantai Sembukan'), false, 'destinasi draft tidak boleh tampil');
    const tingkat = body.data.map((d) => d.rekomendasi.tingkat);
    const urutan = { PRIORITAS: 0, BELUM_DINILAI: 1, TIDAK_DITONJOLKAN: 2 };
    assert.deepEqual(tingkat, [...tingkat].sort((a, b) => urutan[a] - urutan[b]));
    assert.equal(tingkat.at(-1), 'TIDAK_DITONJOLKAN');
  });
});

test('integrasi: destinasi dengan skor < 0,5 menyembunyikan paket tetapi jumlah_paket tetap benar', { skip }, async () => {
  await dengan(async (cari) => {
    const lamaru = (await cari('?q=lamaru')).data[0];
    assert.equal(lamaru.rekomendasi.tingkat, 'TIDAK_DITONJOLKAN');
    assert.equal(lamaru.jumlah_paket, 1);
    assert.deepEqual(lamaru.paket, []);
  });
});

test('integrasi: paket yang memuat destinasi sama di dua hari hanya dihitung sekali (DISTINCT)', { skip }, async () => {
  await dengan(async (cari) => {
    const manggar = (await cari('?q=manggar')).data[0];
    assert.equal(manggar.jumlah_paket, 2);
    const ids = manggar.paket.map((p) => p.package_id);
    assert.equal(new Set(ids).size, ids.length);
    assert.deepEqual(manggar.paket.map((p) => p.base_price), [420000, 1800000], 'paket urut harga termurah');
  });
});

test('integrasi: paket asli Squad 3 (Ijen) tampil untuk destinasi yang belum dinilai', { skip }, async () => {
  await dengan(async (cari) => {
    const ijen = (await cari('?q=ijen')).data[0];
    assert.equal(ijen.rekomendasi.tingkat, 'BELUM_DINILAI');
    assert.equal(ijen.rekomendasi.skor, null);
    assert.equal(ijen.paket[0].title, 'Ijen Midnight Trip 2D1N');
    assert.equal(ijen.paket[0].base_price, 850000);
    assert.equal(ijen.paket[0].partner_name, 'Budi Tour & Travel');
  });
});

test('integrasi: only_with_packages, paginasi, dan kata kunci khusus (%, kutip) aman', { skip }, async () => {
  await dengan(async (cari) => {
    const denganPaket = await cari('?only_with_packages=true');
    assert.ok(denganPaket.data.every((d) => d.jumlah_paket > 0));
    const p1 = await cari('?q=pantai&limit=2&page=1');
    const p2 = await cari('?q=pantai&limit=2&page=2');
    assert.equal(p1.meta.total, p2.meta.total);
    assert.equal(p1.data.length, 2);
    assert.equal(new Set([...p1.data, ...p2.data].map((d) => d.id)).size, p1.data.length + p2.data.length);
    assert.equal((await cari('?q=%25')).meta.total, 0);
    assert.equal((await cari("?q=%27%20OR%201%3D1%20--")).meta.total, 0);
  });
});
