import type { KycStatus } from '@/lib/partner-types';

const labels: Record<KycStatus, string> = {
  pending: 'PENDING',
  verified: 'VERIFIED',
  rejected: 'REJECTED',
};

export function StatusBadge({ status }: { status: KycStatus }) {
  return <span className={`status-pill ${status}`}>{labels[status]}</span>;
}
