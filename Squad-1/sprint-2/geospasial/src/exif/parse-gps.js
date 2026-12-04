'use strict';

/**
 * Pembaca EXIF GPS untuk foto JPEG tanpa library tambahan.
 *
 * Struktur singkat berkas JPEG:
 *   FFD8 (awal) lalu deretan "segmen" (FF + kode + panjang + isi).
 *   Segmen APP1 (FFE1) yang diawali teks "Exif\0\0" menyimpan metadata EXIF
 *   dalam format TIFF: header (urutan byte II/MM) -> IFD0 -> sub-IFD.
 *   IFD0 punya tag 0x8825 yang menunjuk ke GPS IFD, dan tag 0x8769 yang
 *   menunjuk ke Exif IFD (tempat tanggal pengambilan foto).
 */

class ExifError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ExifError';
  }
}

const TAG_EXIF_IFD = 0x8769;
const TAG_GPS_IFD = 0x8825;
const TAG_DATETIME_ORIGINAL = 0x9003;

const GPS_LAT_REF = 1;
const GPS_LAT = 2;
const GPS_LNG_REF = 3;
const GPS_LNG = 4;
const GPS_ALT_REF = 5;
const GPS_ALT = 6;

// Ukuran tiap tipe data TIFF dalam byte: 1 BYTE, 2 ASCII, 3 SHORT, 4 LONG, 5 RATIONAL
const TYPE_SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8 };

function findExifSegment(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) {
    throw new ExifError('Berkas bukan JPEG yang valid');
  }
  let pos = 2;
  while (pos + 4 <= buf.length) {
    if (buf[pos] !== 0xff) throw new ExifError('Struktur JPEG rusak');
    const marker = buf[pos + 1];
    if (marker === 0xff) { pos += 1; continue; } // padding
    if (marker === 0xda || marker === 0xd9) return null; // data gambar / akhir: tidak ada EXIF
    const length = buf.readUInt16BE(pos + 2);
    if (length < 2 || pos + 2 + length > buf.length) throw new ExifError('Segmen JPEG terpotong');
    if (marker === 0xe1 && buf.toString('latin1', pos + 4, pos + 10) === 'Exif\0\0') {
      return buf.subarray(pos + 10, pos + 2 + length);
    }
    pos += 2 + length;
  }
  return null;
}

function createReader(tiff) {
  if (tiff.length < 8) throw new ExifError('Header EXIF terlalu pendek');
  const order = tiff.toString('latin1', 0, 2);
  if (order !== 'II' && order !== 'MM') throw new ExifError('Urutan byte EXIF tidak dikenal');
  const le = order === 'II';
  const u16 = (o) => {
    if (o < 0 || o + 2 > tiff.length) throw new ExifError('Offset EXIF di luar batas');
    return le ? tiff.readUInt16LE(o) : tiff.readUInt16BE(o);
  };
  const u32 = (o) => {
    if (o < 0 || o + 4 > tiff.length) throw new ExifError('Offset EXIF di luar batas');
    return le ? tiff.readUInt32LE(o) : tiff.readUInt32BE(o);
  };
  if (u16(2) !== 0x002a) throw new ExifError('Penanda TIFF tidak valid');
  return { tiff, u16, u32 };
}

/** Membaca satu IFD menjadi Map: tag -> { type, count, valueOffset } */
function readIfd(r, offset) {
  const entries = new Map();
  const count = r.u16(offset);
  for (let i = 0; i < count; i++) {
    const e = offset + 2 + i * 12;
    const type = r.u16(e + 2);
    const n = r.u32(e + 4);
    const size = (TYPE_SIZE[type] || 0) * n;
    // Nilai <= 4 byte disimpan langsung di kolom nilai; selebihnya lewat offset.
    const valueOffset = size <= 4 ? e + 8 : r.u32(e + 8);
    entries.set(r.u16(e), { type, count: n, valueOffset });
  }
  return entries;
}

function readAscii(r, entry) {
  const { valueOffset, count } = entry;
  if (valueOffset + count > r.tiff.length) throw new ExifError('Nilai teks EXIF di luar batas');
  return r.tiff.toString('latin1', valueOffset, valueOffset + count).replace(/\0.*$/, '').trim();
}

function readRationals(r, entry) {
  const out = [];
  for (let i = 0; i < entry.count; i++) {
    const num = r.u32(entry.valueOffset + i * 8);
    const den = r.u32(entry.valueOffset + i * 8 + 4);
    out.push(den === 0 ? NaN : num / den);
  }
  return out;
}

/** Derajat, menit, detik -> derajat desimal (negatif untuk S dan W). */
function dmsToDecimal(dms, ref) {
  if (!dms || dms.length !== 3 || dms.some((v) => !Number.isFinite(v))) {
    throw new ExifError('Nilai koordinat GPS di EXIF tidak valid');
  }
  const value = dms[0] + dms[1] / 60 + dms[2] / 3600;
  const sign = ref === 'S' || ref === 'W' ? -1 : 1;
  return sign * value;
}

const round = (n, digits) => Math.round(n * 10 ** digits) / 10 ** digits;

/** "2026:11:25 09:30:15" -> "2026-11-25T09:30:15" (waktu lokal kamera, tanpa zona waktu) */
function exifDateToIso(text) {
  const m = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(text);
  return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}` : null;
}

/**
 * Membaca GPS dari buffer JPEG.
 * @returns {null | {latitude:number, longitude:number, altitude_m:number|null, taken_at:string|null}}
 *   null bila foto tidak memuat data GPS. Melempar ExifError bila berkas rusak.
 */
function extractGps(buffer) {
  const tiff = findExifSegment(buffer);
  if (!tiff) return null;

  const r = createReader(tiff);
  const ifd0 = readIfd(r, r.u32(4));

  const gpsPtr = ifd0.get(TAG_GPS_IFD);
  if (!gpsPtr) return null;
  const gps = readIfd(r, r.u32(gpsPtr.valueOffset));

  if (!gps.has(GPS_LAT) || !gps.has(GPS_LNG)) return null;

  const latRef = gps.has(GPS_LAT_REF) ? readAscii(r, gps.get(GPS_LAT_REF)) : 'N';
  const lngRef = gps.has(GPS_LNG_REF) ? readAscii(r, gps.get(GPS_LNG_REF)) : 'E';
  const latitude = dmsToDecimal(readRationals(r, gps.get(GPS_LAT)), latRef);
  const longitude = dmsToDecimal(readRationals(r, gps.get(GPS_LNG)), lngRef);

  let altitude = null;
  if (gps.has(GPS_ALT)) {
    const [alt] = readRationals(r, gps.get(GPS_ALT));
    if (Number.isFinite(alt)) {
      const belowSea = gps.has(GPS_ALT_REF) && r.tiff[gps.get(GPS_ALT_REF).valueOffset] === 1;
      altitude = round(belowSea ? -alt : alt, 1);
    }
  }

  let takenAt = null;
  const exifPtr = ifd0.get(TAG_EXIF_IFD);
  if (exifPtr) {
    const exifIfd = readIfd(r, r.u32(exifPtr.valueOffset));
    if (exifIfd.has(TAG_DATETIME_ORIGINAL)) {
      takenAt = exifDateToIso(readAscii(r, exifIfd.get(TAG_DATETIME_ORIGINAL)));
    }
  }

  return {
    latitude: round(latitude, 6),
    longitude: round(longitude, 6),
    altitude_m: altitude,
    taken_at: takenAt,
  };
}

module.exports = { extractGps, dmsToDecimal, ExifError };
