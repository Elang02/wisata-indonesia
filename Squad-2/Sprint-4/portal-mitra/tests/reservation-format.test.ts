import { describe, expect, it } from 'vitest';
import { DASH, formatConfirmedAt, formatVisitDate, formatVisitTime, orDash } from '../lib/reservation-format';

describe('format reservasi', () => {
  it('tanggal kunjungan ditulis lengkap dalam bahasa Indonesia', () => {
    expect(formatVisitDate('2026-12-20')).toBe('Minggu, 20 Desember 2026');
  });

  it('tanggal kosong atau tidak valid menjadi —', () => {
    expect(formatVisitDate(null)).toBe(DASH);
    expect(formatVisitDate('20-12-2026')).toBe(DASH);
    expect(formatVisitDate('2026-13-40')).toBe(DASH);
  });

  it('waktu konfirmasi memakai WIB', () => {
    expect(formatConfirmedAt('2026-12-10T14:32:00+07:00')).toContain('WIB');
    expect(formatConfirmedAt('bukan tanggal')).toBe(DASH);
  });

  it('jam dan teks kosong menjadi —', () => {
    expect(formatVisitTime(null)).toBe(DASH);
    expect(formatVisitTime('05:00')).toBe('05:00');
    expect(orDash('  ')).toBe(DASH);
    expect(orDash(null)).toBe(DASH);
  });
});
