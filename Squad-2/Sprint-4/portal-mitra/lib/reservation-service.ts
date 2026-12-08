// ADAPTER DATA RESERVASI. Komponen tampilan hanya boleh memanggil getReservations().
// Default membaca mock. Untuk memakai API, isi .env.local:
//   RESERVATIONS_SOURCE=api
//   RESERVATIONS_API_URL=http://localhost:3100/api/v1
//   RESERVATIONS_PARTNER_ID=<UUID mitra pengelola>
import { mockReservations } from './mock/reservations';
import { mapReservationsResponse } from './reservation-mapper';
import type { Reservation, ServiceResult } from './reservation-types';

export async function getReservations(): Promise<ServiceResult<Reservation[]>> {
  if (process.env.RESERVATIONS_SOURCE !== 'api') {
    return { ok: true, data: mockReservations };
  }

  const base = process.env.RESERVATIONS_API_URL;
  const partnerId = process.env.RESERVATIONS_PARTNER_ID;
  if (!base || !partnerId) {
    return { ok: false, code: 'not_connected', message: 'Alamat API atau ID mitra belum diatur.' };
  }

  try {
    const url = `${base.replace(/\/$/, '')}/partners/${encodeURIComponent(partnerId)}/ticket-reservations`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return { ok: false, code: 'failed', message: `Server membalas status ${res.status}.` };
    return { ok: true, data: mapReservationsResponse(await res.json()) };
  } catch {
    return { ok: false, code: 'failed', message: 'Tidak dapat menghubungi server reservasi.' };
  }
}
