import { BrandHeader } from '@/components/brand-header';

export default function Loading() {
  return (
    <div className="app-shell">
      <BrandHeader section="PORTAL MITRA / RESERVASI" />
      <main className="page-wrap" aria-busy="true">
        <h1>Reservasi tiket rombongan</h1>
        <p className="muted" role="status">Memuat reservasi…</p>
        <div className="res-skel" />
        <div className="res-skel" />
        <div className="res-skel" />
      </main>
    </div>
  );
}
