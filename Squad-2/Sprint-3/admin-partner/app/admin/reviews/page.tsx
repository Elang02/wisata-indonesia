export const dynamic = "force-dynamic";
import Link from 'next/link';
import { BrandHeader } from '@/components/brand-header';
import { ReviewList } from '@/components/admin/review-list';
import { PendingNote } from '@/components/ui/pending-note';
import { partnerService } from '@/lib/partner-service';
import { isKycStatus, type KycStatus } from '@/lib/partner-types';

type SearchParams = Promise<{ status?: string }>;

const filters: { label: string; value?: KycStatus }[] = [
  { label: 'Semua' },
  { label: 'Pending', value: 'pending' },
  { label: 'Verified', value: 'verified' },
  { label: 'Rejected', value: 'rejected' },
];

export default async function AdminReviewsPage({ searchParams }: { searchParams: SearchParams }) {
  const { status } = await searchParams;
  const active = isKycStatus(status) ? status : undefined;
  const result = await partnerService.listSubmissions(active);

  return (
    <div className="app-shell">
      <BrandHeader internal section="VERIFIKASI MITRA / REVIEWER" />
      <main className="page-wrap">
        <div className="page-heading">
          <div>
            <h1>Pemeriksaan Dokumen Mitra</h1>
            <p className="muted">Halaman internal untuk petugas pemeriksa KYC.</p>
          </div>
          <span className="role-chip">AREA INTERNAL</span>
        </div>
        <section className="panel admin-panel">
          <div className="admin-toolbar">
            <div>
              <h2>Pengajuan Mitra</h2>
              <p className="muted">Pilih pengajuan untuk memeriksa dokumen dan menyimpan keputusan.</p>
            </div>
            <nav className="filter-chips" aria-label="Filter status">
              {filters.map((filter) => (
                <Link
                  key={filter.label}
                  className={`filter-chip ${filter.value === active ? 'active' : ''}`.trim()}
                  aria-current={filter.value === active ? 'true' : undefined}
                  href={filter.value ? `/admin/reviews?status=${filter.value}` : '/admin/reviews'}
                >
                  {filter.label}
                </Link>
              ))}
            </nav>
          </div>
          <ReviewList result={result} />
        </section>
        <PendingNote id="admin-list" />
        <PendingNote id="api-contract" />
      </main>
    </div>
  );
}
