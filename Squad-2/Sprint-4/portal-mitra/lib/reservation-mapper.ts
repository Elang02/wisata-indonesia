// Semua pemetaan field API -> kontrak tampilan ada di sini (dan hanya di sini).
import type { Reservation } from './reservation-types';

type Raw = Record<string, unknown>;

const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

function time(v: unknown): string | null {
  const m = /^(\d{2}):(\d{2})/.exec(text(v) ?? '');
  return m ? `${m[1]}:${m[2]}` : null;
}

/**
 * Menerima dua bentuk:
 *  - demo API   : sudah memuat payment_status, reservation_status, confirmed_at
 *  - production : memuat `status` (paid/confirmed) dan created_at, tanpa payment_status/confirmed_at
 */
export function mapReservation(raw: Raw): Reservation {
  const status = text(raw.reservation_status) ?? text(raw.status);
  // API produksi hanya mengembalikan booking paid/confirmed, jadi pembayaran dianggap paid
  // hanya untuk status yang memang berarti sudah dibayar.
  const paidStates = ['paid', 'confirmed', 'completed'];
  const payment = text(raw.payment_status) ?? (status && paidStates.includes(status) ? 'paid' : null);

  return {
    reservation_id: String(raw.reservation_id ?? ''),
    booking_id: String(raw.booking_id ?? ''),
    booking_code: String(raw.booking_code ?? ''),
    package_id: text(raw.package_id),
    package_title: text(raw.package_title),
    agent_name: text(raw.agent_name),
    destination_id: String(raw.destination_id ?? ''),
    destination_name: String(raw.destination_name ?? ''),
    ticket_id: String(raw.ticket_id ?? ''),
    ticket_name: String(raw.ticket_name ?? ''),
    visit_date: String(raw.visit_date ?? ''),
    visit_time: time(raw.visit_time),
    quantity: Number(raw.quantity) || 0,
    payment_status: payment,
    reservation_status: status,
    // Belum ada waktu konfirmasi di API produksi: jangan memakai created_at sebagai gantinya.
    confirmed_at: text(raw.confirmed_at) ?? text(raw.paid_at),
  };
}

export function mapReservationsResponse(body: unknown): Reservation[] {
  const rows = Array.isArray(body) ? body : (body as { items?: unknown } | null)?.items;
  if (!Array.isArray(rows)) throw new Error('Format respons reservasi tidak dikenali');
  return rows.map((row) => mapReservation(row as Raw));
}
