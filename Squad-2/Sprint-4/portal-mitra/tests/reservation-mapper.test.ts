import { describe, expect, it } from 'vitest';
import { mapReservation, mapReservationsResponse } from '../lib/reservation-mapper';
import { reservationBadge } from '../lib/reservation-status';
import { formatConfirmedAt, formatVisitTime } from '../lib/reservation-format';

const base = {
  reservation_id: 'R1', booking_id: 'B1', booking_code: 'NG-1', destination_id: 'D1', destination_name: 'Kawah Bromo',
  ticket_id: 'T1', ticket_name: 'Tiket Domestik', visit_date: '2026-12-20', quantity: 12,
};

describe('mapReservation', () => {
  it('memetakan bentuk API produksi (status, tanpa payment_status/confirmed_at)', () => {
    const r = mapReservation({ ...base, status: 'confirmed', visit_time: '09:00:00', created_at: '2026-12-01T00:00:00Z' });
    expect(r.reservation_status).toBe('confirmed');
    expect(r.payment_status).toBe('paid');
    expect(r.visit_time).toBe('09:00');
    expect(r.confirmed_at).toBeNull(); // created_at tidak dipakai sebagai waktu konfirmasi
  });

  it('visit_time kosong tetap null dan tampil sebagai —', () => {
    const r = mapReservation({ ...base, status: 'paid', visit_time: null });
    expect(r.visit_time).toBeNull();
    expect(formatVisitTime(r.visit_time)).toBe('—');
    expect(formatConfirmedAt(r.confirmed_at)).toBe('—');
  });

  it('menerima array (demo) maupun { items } (produksi)', () => {
    expect(mapReservationsResponse([{ ...base, status: 'paid' }])).toHaveLength(1);
    expect(mapReservationsResponse({ items: [{ ...base, status: 'paid' }] })).toHaveLength(1);
    expect(() => mapReservationsResponse({})).toThrow();
  });
});

describe('reservationBadge', () => {
  it('hanya confirmed yang sudah dibayar yang berlabel Terkonfirmasi', () => {
    expect(reservationBadge({ payment_status: 'paid', reservation_status: 'confirmed' }).label).toBe('Terkonfirmasi');
    expect(reservationBadge({ payment_status: 'unpaid', reservation_status: 'confirmed' }).label).not.toBe('Terkonfirmasi');
    expect(reservationBadge({ payment_status: 'unpaid', reservation_status: 'pending' }).label).not.toBe('Terkonfirmasi');
    expect(reservationBadge({ payment_status: 'failed', reservation_status: 'cancelled' }).label).not.toBe('Terkonfirmasi');
  });
});
