import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'NusantaraGo | Portal Mitra',
  description: 'Portal pendaftaran mitra dan pemeriksaan dokumen KYC NusantaraGo.',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
