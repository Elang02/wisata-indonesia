import type { Reservation } from './reservation-types';

export type Tone = 'ok' | 'warn' | 'bad' | 'neutral';
export type BadgeInfo = { label: string; tone: Tone };

export function paymentBadge(status: string | null): BadgeInfo {
  switch (status) {
    case 'paid': return { label: 'Sudah dibayar', tone: 'ok' };
    case 'unpaid': return { label: 'Belum dibayar', tone: 'warn' };
    case 'failed': return { label: 'Gagal bayar', tone: 'bad' };
    case 'refunded': return { label: 'Dikembalikan', tone: 'neutral' };
    case null: return { label: '—', tone: 'neutral' };
    default: return { label: status, tone: 'neutral' };
  }
}

/** "Terkonfirmasi" hanya untuk reservasi confirmed yang pembayarannya paid. */
export function reservationBadge(r: Pick<Reservation, 'payment_status' | 'reservation_status'>): BadgeInfo {
  switch (r.reservation_status) {
    case 'confirmed':
      return r.payment_status === 'paid'
        ? { label: 'Terkonfirmasi', tone: 'ok' }
        : { label: 'Menunggu pembayaran', tone: 'warn' };
    case 'paid': return { label: 'Belum terkonfirmasi', tone: 'warn' };
    case 'completed': return { label: 'Selesai', tone: 'neutral' };
    case 'cancelled': return { label: 'Dibatalkan', tone: 'bad' };
    case 'refunded': return { label: 'Dikembalikan', tone: 'neutral' };
    case 'pending':
    case 'unpaid': return { label: 'Menunggu pembayaran', tone: 'warn' };
    case null: return { label: '—', tone: 'neutral' };
    default: return { label: r.reservation_status ?? '—', tone: 'neutral' };
  }
}
