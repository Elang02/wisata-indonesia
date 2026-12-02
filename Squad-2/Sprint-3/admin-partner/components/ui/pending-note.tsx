import { pendingDecisions, type PendingDecisionId } from '@/lib/pending-decisions';

/**
 * Penanda keputusan tim yang belum final. Hanya tampil saat development agar tidak
 * muncul ke pengguna akhir. Daftar lengkap ada di lib/pending-decisions.ts.
 */
export function PendingNote({ id }: { id: PendingDecisionId }) {
  if (process.env.NODE_ENV === 'production') return null;
  const item = pendingDecisions[id];
  return (
    <p className="pending-note">
      <strong>Menunggu keputusan tim:</strong> {item.title}. Sementara: {item.assumption}
    </p>
  );
}
