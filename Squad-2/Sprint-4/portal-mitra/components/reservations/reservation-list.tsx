import { formatConfirmedAt, formatVisitDate, formatVisitTime, orDash } from '@/lib/reservation-format';
import { paymentBadge, reservationBadge } from '@/lib/reservation-status';
import type { Reservation } from '@/lib/reservation-types';
import { ReservationStatusPill } from './reservation-status-pill';

export function ReservationList({ reservations }: { reservations: Reservation[] }) {
  return (
    <ul className="res-list" aria-label="Daftar reservasi tiket rombongan">
      {reservations.map((r) => (
        <li key={r.reservation_id} className="res-card">
          <div className="res-head">
            <div>
              <strong className="res-code">{orDash(r.booking_code)}</strong>
              <div className="res-package">{orDash(r.package_title)}</div>
              <div className="muted small">Agen: {orDash(r.agent_name)}</div>
            </div>
            <div className="res-pills">
              <ReservationStatusPill badge={paymentBadge(r.payment_status)} />
              <ReservationStatusPill badge={reservationBadge(r)} />
            </div>
          </div>
          <dl className="res-grid">
            <div><dt>Destinasi</dt><dd>{orDash(r.destination_name)}</dd></div>
            <div><dt>Jenis tiket</dt><dd>{orDash(r.ticket_name)}</dd></div>
            <div><dt>Tanggal kunjungan</dt><dd>{formatVisitDate(r.visit_date)}</dd></div>
            <div><dt>Jam kunjungan</dt><dd>{formatVisitTime(r.visit_time)}</dd></div>
            <div><dt>Jumlah tiket</dt><dd>{r.quantity} tiket</dd></div>
            <div><dt>Dikonfirmasi</dt><dd>{formatConfirmedAt(r.confirmed_at)}</dd></div>
          </dl>
        </li>
      ))}
    </ul>
  );
}
