export const dynamic = "force-dynamic";
import Link from 'next/link';
import { BrandHeader } from '@/components/brand-header';
import { DecisionPanel } from '@/components/admin/decision-panel';
import { DocumentList } from '@/components/admin/document-list';
import { StatusBadge } from '@/components/status/status-badge';
import { partnerService } from '@/lib/partner-service';
import { getPartnerType } from '@/lib/partner-types';

export default async function AdminReviewDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await partnerService.getSubmission(id);
  const submission = result.ok ? result.data : null;
  const notFound = result.ok && !result.data;

  return (
    <div className="app-shell">
      <BrandHeader internal section="VERIFIKASI MITRA / REVIEWER" />
      <main className="page-wrap">
        <div className="page-heading">
          <div>
            <h1>Pemeriksaan Dokumen Mitra</h1>
            <p className="muted">Halaman internal untuk petugas pemeriksa KYC.</p>
          </div>
          <Link href="/admin/reviews" className="text-link">
            ← Kembali ke daftar
          </Link>
        </div>

        <section className="panel">
          <div className="review-head">
            <div>
              <h2>{submission ? submission.businessName : 'Data pengajuan belum tersedia'}</h2>
              <p className="muted">
                {submission
                  ? `Jenis usaha: ${getPartnerType(submission.partnerType)?.title ?? submission.partnerType}`
                  : notFound
                    ? 'Pengajuan dengan referensi ini tidak ditemukan.'
                    : 'Informasi mitra akan dimuat dari backend berdasarkan referensi pengajuan.'}
              </p>
              <p className="muted small">Referensi: {id}</p>
            </div>
            {submission ? (
              <StatusBadge status={submission.status} />
            ) : (
              <span className="status-pill neutral">MENUNGGU DATA</span>
            )}
          </div>

          <div className="review-layout">
            <DocumentList documents={submission ? submission.documents : null} />
            <DecisionPanel submissionId={id} />
          </div>
        </section>
      </main>
    </div>
  );
}
