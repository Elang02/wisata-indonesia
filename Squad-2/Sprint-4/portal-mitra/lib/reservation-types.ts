// Kontrak tampilan sementara (lihat README-RESERVASI.md).
// Satu objek = satu jenis tiket untuk satu destinasi dan satu tanggal kunjungan.
// Field yang belum tersedia dari backend bernilai null dan ditampilkan sebagai "—".
export interface Reservation {
  reservation_id: string;
  booking_id: string;
  booking_code: string;
  package_id: string | null;
  package_title: string | null;
  agent_name: string | null;
  destination_id: string;
  destination_name: string;
  ticket_id: string;
  ticket_name: string;
  visit_date: string; // YYYY-MM-DD
  visit_time: string | null; // HH:mm, opsional
  quantity: number;
  payment_status: string | null; // unpaid | paid | failed | refunded
  reservation_status: string | null; // pending | paid | confirmed | completed | cancelled | refunded
  confirmed_at: string | null; // ISO 8601
}

export type ServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: 'not_connected' | 'failed'; message: string };
