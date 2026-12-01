import Link from 'next/link';
import { PendingNote } from '@/components/ui/pending-note';
import type { KycStatus } from '@/lib/partner-types';
import { StatusBadge } from './status-badge';

type StatusContent = {
  title: string;
  description: string;
  /** Posisi tahap yang sudah tercapai (1-3). */
  reached: 1 | 2 | 3;
  footnote: string;
};

const content: Record<KycStatus, StatusContent> = {
  pending: {
    title: 'Pengajuan berhasil dikirim',
    description: 'Pengajuan Anda telah tersimpan dan sedang menunggu pemeriksaan oleh tim NusantaraGo.',
    reached: 2,
    footnote: 'Status ditentukan setelah pemeriksaan oleh tim verifikasi.',
  },
  verified: {
    title: 'Pendaftaran mitra disetujui',
    description: 'Verifikasi legalitas telah selesai. Status akun mitra: verified.',
    reached: 3,
    footnote: 'Status berasal dari hasil verifikasi petugas NusantaraGo.',
  },
  rejected: {
    title: 'Pengajuan belum dapat disetujui',
    description: 'Dokumen atau data pengajuan belum memenuhi persyaratan pemeriksaan.',
    reached: 3,
    footnote: 'Status berasal dari hasil verifikasi petugas NusantaraGo.',
  },
};

const stages = [
  { title: 'Pengajuan dikirim' },
  { title: 'Pemeriksaan KYC oleh tim' },
  { title: 'Keputusan: verified atau rejected' },
] as const;

type StatusCardProps = {
  status: KycStatus;
  rejectionReason?: string | null;
  /** Tampilan contoh untuk development, bukan status dari backend. */
  preview?: boolean;
};

export function StatusCard({ status, rejectionReason, preview = false }: StatusCardProps) {
  const item = content[status];
  return (
    <section className="panel status-empty">
      <StatusBadge status={status} />
      <h2>{item.title}</h2>
      <p>{item.description}</p>

      <ol className="status-timeline" aria-label="Tahapan pemeriksaan">
        {stages.map((stage, index) => (
          <li key={stage.title}>
            <span className={`timeline-dot ${index < item.reached ? '' : 'muted-dot'}`.trim()} />
            <span>
              <strong>{stage.title}</strong>
            </span>
          </li>
        ))}
      </ol>

      {status === 'verified' && (
        <div className="result-box verified">
          Pengajuan sudah lolos verifikasi. Fitur mitra berikutnya mengikuti kebijakan akses sistem.
        </div>
      )}
      {status === 'rejected' && (
        <>
          <div className="reason-box">
            <strong>Alasan penolakan</strong>
            <p>{rejectionReason || 'Alasan penolakan belum tersedia dari reviewer.'}</p>
          </div>
          <p className="muted small">Perbaikan dan pengajuan ulang menunggu aturan proses tim.</p>
          <PendingNote id="resubmission" />
        </>
      )}

      {preview && <p className="preview-note">Tampilan contoh untuk development. Status sebenarnya berasal dari backend.</p>}
      <p className="page-footnote">{item.footnote}</p>
      <Link className="secondary-button inline-button" href="/partner/register">
        Kembali ke pendaftaran
      </Link>
    </section>
  );
}
