import type { ReactNode } from 'react';

// PENDING-DECISION auth: frontend route ini belum memiliki autentikasi/otorisasi.
// Banner ditampilkan di semua environment agar halaman tidak disalahartikan aman.
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="security-banner" role="note">
        <strong>Pratinjau internal:</strong> area ini belum dilindungi autentikasi atau
        otorisasi. Jangan gunakan untuk memproses dokumen KYC atau data mitra nyata.
      </div>
      {children}
    </>
  );
}
