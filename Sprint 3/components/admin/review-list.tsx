import Link from 'next/link';
import { StatusBadge } from '@/components/status/status-badge';
import type { ServiceResult } from '@/lib/partner-service';
import { getPartnerType, type PartnerSubmission } from '@/lib/partner-types';

export function ReviewList({ result }: { result: ServiceResult<PartnerSubmission[]> }) {
  if (!result.ok) {
    return (
      <div className="empty-table">
        <div className="empty-icon" aria-hidden="true">
          ⌕
        </div>
        <h3>{result.code === 'not_connected' ? 'Data pengajuan belum tersedia' : 'Data pengajuan gagal dimuat'}</h3>
        <p>
          {result.code === 'not_connected'
            ? 'Daftar akan tampil setelah frontend terhubung dengan backend.'
            : result.message}
        </p>
      </div>
    );
  }

  if (result.data.length === 0) {
    return (
      <div className="empty-table">
        <div className="empty-icon" aria-hidden="true">
          ⌕
        </div>
        <h3>Belum ada pengajuan</h3>
        <p>Tidak ada pengajuan dengan filter ini.</p>
      </div>
    );
  }

  return (
    <div className="review-table" role="table" aria-label="Daftar pengajuan mitra">
      <div className="review-row review-row-head" role="row">
        <span role="columnheader">Nama usaha</span>
        <span role="columnheader">Jenis usaha</span>
        <span role="columnheader">Status</span>
        <span role="columnheader">Aksi</span>
      </div>
      {result.data.map((item) => (
        <div className="review-row" role="row" key={item.id}>
          <span role="cell">
            <strong>{item.businessName}</strong>
          </span>
          <span role="cell">{getPartnerType(item.partnerType)?.title ?? item.partnerType}</span>
          <span role="cell">
            <StatusBadge status={item.status} />
          </span>
          <span role="cell">
            <Link className="text-link" href={`/admin/reviews/${encodeURIComponent(item.id)}`}>
              Periksa
            </Link>
          </span>
        </div>
      ))}
    </div>
  );
}
