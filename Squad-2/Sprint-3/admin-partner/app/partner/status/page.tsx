export const dynamic = "force-dynamic";
import Link from 'next/link';
import { BrandHeader } from '@/components/brand-header';
import { StatusBadge } from '@/components/status/status-badge';
import { StatusCard } from '@/components/status/status-card';
import { partnerService } from '@/lib/partner-service';
import { isKycStatus } from '@/lib/partner-types';

type SearchParams = Promise<{ status?: string; reason?: string }>;

// Tampilan contoh lewat ?status= hanya aktif saat development, bukan status dari database.
const previewEnabled = process.env.NODE_ENV !== 'production';

export default async function PartnerStatusPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const result = await partnerService.getRegistrationStatus();
  const previewStatus = previewEnabled && isKycStatus(params.status) ? params.status : null;

  let body;
  if (result.ok && result.data) {
    body = <StatusCard status={result.data.status} rejectionReason={result.data.rejectionReason} />;
  } else if (previewStatus) {
    body = <StatusCard status={previewStatus} rejectionReason={params.reason} preview />;
  } else if (result.ok) {
    body = (
      <section className="panel status-empty">
        <span className="status-pill neutral">BELUM ADA PENGAJUAN</span>
        <h2>Anda belum mengajukan pendaftaran</h2>
        <p>Selesaikan pendaftaran mitra untuk melihat status pemeriksaan di sini.</p>
        <Link className="primary-button inline-button" href="/partner/register">
          Mulai pendaftaran
        </Link>
      </section>
    );
  } else {
    body = (
      <section className="panel status-empty">
        <span className="status-pill neutral">{result.code === 'not_connected' ? 'BELUM TERHUBUNG' : 'GAGAL DIMUAT'}</span>
        <h2>Data status belum tersedia</h2>
        <p>
          {result.code === 'not_connected'
            ? 'Status pengajuan akan tampil di halaman ini setelah frontend terhubung dengan backend.'
            : result.message}
        </p>
        <Link className="secondary-button inline-button" href="/partner/register">
          Kembali ke pendaftaran
        </Link>
      </section>
    );
  }

  return (
    <div className="app-shell">
      <BrandHeader section="PORTAL MITRA / STATUS" />
      <main className="page-wrap narrow-wrap status-wrap">
        <span className="eyebrow">PORTAL MITRA / STATUS</span>
        <h1>Status Pendaftaran Mitra</h1>
        <p className="muted">Lihat status pemeriksaan pendaftaran mitra Anda.</p>
        {body}
        {previewEnabled && (
          <div className="status-preview-links">
            <span>Contoh tampilan (development):</span>
            <Link href="/partner/status?status=pending">
              <StatusBadge status="pending" />
            </Link>
            <Link href="/partner/status?status=verified">
              <StatusBadge status="verified" />
            </Link>
            <Link href="/partner/status?status=rejected&reason=Dokumen%20belum%20sesuai">
              <StatusBadge status="rejected" />
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
