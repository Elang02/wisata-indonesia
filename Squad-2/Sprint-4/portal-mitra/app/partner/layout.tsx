import type { ReactNode } from 'react';

// PENDING-DECISION auth: autentikasi mitra belum disepakati. Pasang pemeriksaan sesi di sini
// setelah mekanisme login ditentukan. Sementara ID mitra dibaca dari RESERVATIONS_PARTNER_ID.
export default function PartnerLayout({ children }: { children: ReactNode }) {
  return children;
}
