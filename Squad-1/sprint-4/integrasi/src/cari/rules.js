'use strict';

/**
 * Aturan skor -> tampilan pencarian dibaca dari docs/aturan_skor.json (hasil Fase 3),
 * sehingga ambang tidak ditulis ganda di kode.
 *   S1: skor >= ambang -> PRIORITAS         (tampil di atas, sertakan paket)
 *   S2: skor <  ambang -> TIDAK_DITONJOLKAN (urut di bawah, tanpa promosi paket)
 * Tambahan (keputusan implementasi, bukan bagian KB): destinasi yang belum punya skor
 * -> BELUM_DINILAI (tampil setelah PRIORITAS, paket tetap disertakan).
 */
const aturan = require('../../../docs/aturan_skor.json');

const s1 = aturan.find((a) => a.maka === 'PRIORITAS');
if (!s1 || typeof s1.jika_skor_minimal !== 'number') {
  throw new Error('docs/aturan_skor.json tidak memuat aturan PRIORITAS dengan jika_skor_minimal numerik');
}

const AMBANG_PRIORITAS = s1.jika_skor_minimal;

function tingkatDariSkor(skor) {
  if (skor === null || skor === undefined) return 'BELUM_DINILAI';
  return skor >= AMBANG_PRIORITAS ? 'PRIORITAS' : 'TIDAK_DITONJOLKAN';
}

module.exports = { AMBANG_PRIORITAS, tingkatDariSkor };
