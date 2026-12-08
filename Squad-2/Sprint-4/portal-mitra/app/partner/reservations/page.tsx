import './reservations.css';
import Link from 'next/link';
import { BrandHeader } from '@/components/brand-header';
import { ReservationList } from '@/components/reservations/reservation-list';
import { getReservations } from '@/lib/reservation-service';
import type { Reservation, ServiceResult } from '@/lib/reservation-types';

export const dynamic = 'force-dynamic';

type SearchParams = Promise<{ state?: string }>;

// ?state=empty / ?state=error hanya untuk melihat tampilan saat development.
const previewEnabled = process.env.NODE_ENV !== 'production';

export default async function PartnerReservationsPage({ searchParams }: { searchParams: SearchParams }) {
  const { state } = await searchParams;
  const preview = previewEnabled ? state : undefined;

  const result: ServiceResult<Reservation[]> =
    preview === 'empty'
      ? { ok: true, data: [] }
      : preview === 'error'
        ? { ok: false, code: 'failed', message: 'Server reservasi tidak menjawab.' }
        : await getReservations();

  let body;
  if (!result.ok) {
    body = (
      <section className="panel res-state" role="alert">
        <h2>{result.code === 'not_connected' ? 'Data reservasi belum terhubung' : 'Reservasi gagal dimuat'}</h2>
        <p>{result.message}</p>
        <Link className="secondary-button inline-button" href="/partner/reservations">Muat ulang</Link>
      </section>
    );
  } else if (result.data.length === 0) {
    body = (
      <section className="panel res-state">
        <h2>Belum ada reservasi</h2>
        <p>Reservasi muncul di sini setelah agen membayar booking paket tur yang memuat tiket destinasi Anda.</p>
      </section>
    );
  } else {
    body = (
      <>
        <p className="muted small" aria-live="polite">{result.data.length} reservasi tiket</p>
        <ReservationList reservations={result.data} />
      </>
    );
  }

  return (
    <div className="app-shell">
      <BrandHeader section="PORTAL MITRA / RESERVASI" />
      <main className="page-wrap">
        <span className="eyebrow">PORTAL MITRA / RESERVASI</span>
        <h1>Reservasi tiket rombongan</h1>
        <p className="muted">Booking paket tur yang sudah dibayar dan memuat tiket destinasi Anda.</p>
        {body}
        {previewEnabled && (
          <div className="status-preview-links">
            <span>Contoh tampilan (development):</span>
            <Link href="/partner/reservations">Data</Link>
            <Link href="/partner/reservations?state=empty">Kosong</Link>
            <Link href="/partner/reservations?state=error">Gagal</Link>
          </div>
        )}
      </main>
    </div>
  );
}
