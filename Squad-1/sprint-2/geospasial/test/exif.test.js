'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { extractGps, dmsToDecimal, ExifError } = require('../src/exif/parse-gps');
const { isWithinIndonesia, isNullIsland } = require('../src/exif/geo-check');
const { createServer } = require('../src/server');

const fixture = (name) => fs.readFileSync(path.join(__dirname, 'fixtures', name));

// ---------- Unit: parser EXIF ----------

test('extractGps membaca koordinat, ketinggian, dan waktu dari foto Prambanan', () => {
  const gps = extractGps(fixture('prambanan_gps.jpg'));
  assert.equal(gps.latitude, -7.752);
  assert.equal(gps.longitude, 110.4915);
  assert.equal(gps.altitude_m, 160);
  assert.equal(gps.taken_at, '2026-11-25T09:30:15');
});

test('extractGps mengembalikan null bila foto tidak punya GPS', () => {
  assert.equal(extractGps(fixture('no_gps.jpg')), null);
});

test('extractGps melempar ExifError untuk berkas non-JPEG', () => {
  assert.throws(() => extractGps(fixture('bukan_jpeg.png')), ExifError);
});

test('extractGps melempar ExifError (bukan crash) untuk JPEG yang terpotong', () => {
  const full = fixture('prambanan_gps.jpg');
  for (const cut of [10, 30, 60, 100]) {
    try {
      extractGps(full.subarray(0, cut));
    } catch (err) {
      assert.ok(err instanceof ExifError, `potongan ${cut} byte harus ExifError, dapat ${err}`);
    }
  }
});

test('dmsToDecimal: S dan W bernilai negatif', () => {
  assert.ok(Math.abs(dmsToDecimal([7, 45, 7.2], 'S') + 7.752) < 1e-9);
  assert.ok(Math.abs(dmsToDecimal([110, 29, 29.4], 'E') - 110.4915) < 1e-9);
  assert.ok(Math.abs(dmsToDecimal([10, 30, 0], 'W') + 10.5) < 1e-9);
});

test('dmsToDecimal menolak nilai tidak valid (pembagi nol -> NaN)', () => {
  assert.throws(() => dmsToDecimal([NaN, 0, 0], 'N'), ExifError);
});

test('extractGps bisa membaca EXIF big-endian (MM) buatan tangan', () => {
  // TIFF big-endian dengan IFD0 -> GPS IFD berisi LatRef, Lat, LngRef, Lng
  const parts = [];
  const u16 = (n) => { const b = Buffer.alloc(2); b.writeUInt16BE(n); return b; };
  const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
  const entry = (tag, type, count, val) => Buffer.concat([u16(tag), u16(type), u32(count), val]);
  const asciiVal = (c) => { const b = Buffer.alloc(4); b.write(c, 'latin1'); return b; }; // kolom nilai selalu 4 byte
  // Susunan: header(8) | IFD0 (2+12+4=18) | GPS IFD (2+4*12+4=54) | data rasional (2 x 24 byte)
  const ifd0Off = 8;
  const gpsOff = ifd0Off + 18;
  const dataOff = gpsOff + 54;
  parts.push(Buffer.from('MM', 'latin1'), u16(0x002a), u32(ifd0Off));
  parts.push(u16(1), entry(0x8825, 4, 1, u32(gpsOff)), u32(0));
  parts.push(
    u16(4),
    entry(1, 2, 2, asciiVal('N\0')),
    entry(2, 5, 3, u32(dataOff)),
    entry(3, 2, 2, asciiVal('W\0')),
    entry(4, 5, 3, u32(dataOff + 24)),
    u32(0),
  );
  const rat = (n, d) => Buffer.concat([u32(n), u32(d)]);
  parts.push(rat(6, 1), rat(0, 1), rat(0, 1)); // 6° N
  parts.push(rat(75, 1), rat(30, 1), rat(0, 1)); // 75°30' W
  const tiff = Buffer.concat(parts);
  const exifBody = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
  const app1 = Buffer.concat([Buffer.from([0xff, 0xe1]), u16(exifBody.length + 2), exifBody]);
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8]), app1, Buffer.from([0xff, 0xd9])]);

  const gps = extractGps(jpeg);
  assert.equal(gps.latitude, 6);
  assert.equal(gps.longitude, -75.5);
});

test('geo-check: kotak Indonesia dan Null Island', () => {
  assert.equal(isWithinIndonesia(-7.752, 110.4915), true);
  assert.equal(isWithinIndonesia(35.68, 139.76), false);
  assert.equal(isNullIsland(0, 0), true);
  assert.equal(isNullIsland(0, 1), false);
});

// ---------- Integrasi: endpoint POST /api/v1/destinations/geotag ----------

async function withServer(fn) {
  const server = createServer({ db: { query: async () => ({ rows: [] }) } });
  await new Promise((resolve) => server.listen(0, resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(base);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

function photoForm(name, mime = 'image/jpeg', field = 'photo') {
  const form = new FormData();
  form.append(field, new Blob([fixture(name)], { type: mime }), name);
  return form;
}

test('POST geotag: foto Prambanan mengembalikan koordinat peta', () =>
  withServer(async (base) => {
    const res = await fetch(`${base}/api/v1/destinations/geotag`, { method: 'POST', body: photoForm('prambanan_gps.jpg') });
    assert.equal(res.status, 200);
    const { data } = await res.json();
    assert.equal(data.latitude, -7.752);
    assert.equal(data.longitude, 110.4915);
    assert.equal(data.source, 'exif');
    assert.equal(data.within_indonesia, true);
    assert.deepEqual(data.geometry, { type: 'Point', coordinates: [110.4915, -7.752] });
  }));

test('POST geotag: foto di luar Indonesia ditandai within_indonesia=false', () =>
  withServer(async (base) => {
    const res = await fetch(`${base}/api/v1/destinations/geotag`, { method: 'POST', body: photoForm('tokyo_gps.jpg') });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).data.within_indonesia, false);
  }));

test('POST geotag: foto tanpa GPS -> 422 NO_GPS_METADATA', () =>
  withServer(async (base) => {
    const res = await fetch(`${base}/api/v1/destinations/geotag`, { method: 'POST', body: photoForm('no_gps.jpg') });
    assert.equal(res.status, 422);
    assert.equal((await res.json()).error.code, 'NO_GPS_METADATA');
  }));

test('POST geotag: GPS 0,0 -> 422 INVALID_GPS_METADATA', () =>
  withServer(async (base) => {
    const res = await fetch(`${base}/api/v1/destinations/geotag`, { method: 'POST', body: photoForm('null_island.jpg') });
    assert.equal(res.status, 422);
    assert.equal((await res.json()).error.code, 'INVALID_GPS_METADATA');
  }));

test('POST geotag: PNG -> 415 UNSUPPORTED_PHOTO', () =>
  withServer(async (base) => {
    const res = await fetch(`${base}/api/v1/destinations/geotag`, { method: 'POST', body: photoForm('bukan_jpeg.png', 'image/png') });
    assert.equal(res.status, 415);
    assert.equal((await res.json()).error.code, 'UNSUPPORTED_PHOTO');
  }));

test('POST geotag: field "photo" tidak ada -> 400 PHOTO_REQUIRED', () =>
  withServer(async (base) => {
    const res = await fetch(`${base}/api/v1/destinations/geotag`, { method: 'POST', body: photoForm('prambanan_gps.jpg', 'image/jpeg', 'file') });
    assert.equal(res.status, 400);
    assert.equal((await res.json()).error.code, 'PHOTO_REQUIRED');
  }));

test('POST geotag: bukan multipart -> 415', () =>
  withServer(async (base) => {
    const res = await fetch(`${base}/api/v1/destinations/geotag`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}',
    });
    assert.equal(res.status, 415);
  }));

test('POST geotag: foto > 10 MB -> 413', () =>
  withServer(async (base) => {
    const big = new FormData();
    big.append('photo', new Blob([Buffer.alloc(11 * 1024 * 1024)], { type: 'image/jpeg' }), 'besar.jpg');
    let status;
    try {
      status = (await fetch(`${base}/api/v1/destinations/geotag`, { method: 'POST', body: big })).status;
    } catch {
      status = 'koneksi diputus server'; // server memutus koneksi saat batas terlampaui: perilaku yang diharapkan
    }
    assert.ok(status === 413 || status === 'koneksi diputus server', `status: ${status}`);
  }));

test('GET pada endpoint geotag -> 405', () =>
  withServer(async (base) => {
    const res = await fetch(`${base}/api/v1/destinations/geotag`);
    assert.equal(res.status, 405);
  }));
