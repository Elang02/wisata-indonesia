import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="landing-shell">
      <div className="landing-card">
        <div className="brand"><span className="brand-mark">N</span><span>NusantaraGo</span></div>
        <span className="eyebrow">PORTAL MITRA & INTERNAL</span>
        <h1>Portal Pendaftaran Mitra</h1>
        <p className="muted">Pilih area yang ingin dibuka.</p>
        <div className="landing-links">
          <Link className="primary-button" href="/partner/register">Pendaftaran Mitra <span>→</span></Link>
          <Link className="secondary-button" href="/partner/status">Status Pendaftaran <span>→</span></Link>
          <Link className="secondary-button" href="/admin/reviews">Pemeriksaan Admin <span>→</span></Link>
        </div>
        <p className="footnote">Frontend Issue #12 · Sprint 3</p>
      </div>
    </main>
  );
}
