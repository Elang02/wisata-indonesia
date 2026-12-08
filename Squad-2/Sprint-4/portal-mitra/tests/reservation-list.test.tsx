// @vitest-environment jsdom

import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ReservationList } from '../components/reservations/reservation-list';
import { mockReservations } from '../lib/mock/reservations';
import type { Reservation } from '../lib/reservation-types';

// Vitest tanpa globals tidak membersihkan DOM otomatis; tanpa ini hasil tes sebelumnya bocor.
afterEach(cleanup);

const unpaid: Reservation = {
  ...mockReservations[0],
  reservation_id: 'RES-X',
  payment_status: 'unpaid',
  reservation_status: 'pending',
  confirmed_at: null,
};

describe('ReservationList', () => {
  it('menampilkan kode booking, paket, destinasi, jumlah tiket, dan — untuk jam kosong', () => {
    render(<ReservationList reservations={[mockReservations[0]]} />);
    expect(screen.getByText('NG-2026-0090')).toBeTruthy();
    expect(screen.getByText('Wisata Bromo 2 Hari')).toBeTruthy();
    expect(screen.getByText('Kawah Bromo')).toBeTruthy();
    expect(screen.getByText('12 tiket')).toBeTruthy();
    expect(screen.getByText('Terkonfirmasi')).toBeTruthy();
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
  });

  it('menampilkan jam kunjungan bila tersedia', () => {
    render(<ReservationList reservations={[mockReservations[1]]} />);
    expect(screen.getByText('05:00')).toBeTruthy();
  });

  it('booking sudah dibayar tapi belum confirmed tidak berlabel Terkonfirmasi', () => {
    render(<ReservationList reservations={[mockReservations[2]]} />);
    expect(screen.queryByText('Terkonfirmasi')).toBeNull();
    expect(screen.getByText('Belum terkonfirmasi')).toBeTruthy();
  });

  it('booking belum dibayar tidak berlabel Terkonfirmasi', () => {
    render(<ReservationList reservations={[unpaid]} />);
    expect(screen.queryByText('Terkonfirmasi')).toBeNull();
    expect(screen.getByText('Belum dibayar')).toBeTruthy();
  });
});
