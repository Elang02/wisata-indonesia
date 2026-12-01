'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PendingNote } from '@/components/ui/pending-note';
import { partnerService } from '@/lib/partner-service';
import type { ReviewDecision } from '@/lib/partner-types';
import { hasErrors, validateDecision, type FieldErrors } from '@/lib/validation';

export function DecisionPanel({ submissionId }: { submissionId: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<ReviewDecision['status'] | null>(null);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    setNotice('');
    const found = validateDecision(status, reason);
    if (hasErrors(found) || !status) {
      setErrors(found);
      return;
    }
    setErrors({});
    setSaving(true);
    const decision: ReviewDecision = status === 'rejected' ? { status, reason: reason.trim() } : { status };
    try {
      const result = await partnerService.saveDecision(submissionId, decision);
      if (result.ok) {
        router.refresh();
        return;
      }
      setNotice(
        result.code === 'not_connected'
          ? 'Keputusan belum disimpan karena backend dan otorisasi admin belum terhubung.'
          : `Keputusan belum disimpan. ${result.message}`,
      );
    } catch {
      setNotice('Keputusan belum disimpan karena terjadi kendala saat menghubungi layanan. Coba lagi nanti.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="decision-panel">
      <h3>Hasil pemeriksaan KYC</h3>
      <div className="review-actions" role="group" aria-label="Hasil pemeriksaan">
        <button
          type="button"
          className={`approve-button ${status === 'verified' ? 'selected' : ''}`.trim()}
          aria-pressed={status === 'verified'}
          onClick={() => {
            setStatus('verified');
            setErrors({});
          }}
        >
          VERIFIED
        </button>
        <button
          type="button"
          className={`reject-button ${status === 'rejected' ? 'selected' : ''}`.trim()}
          aria-pressed={status === 'rejected'}
          onClick={() => {
            setStatus('rejected');
            setErrors({});
          }}
        >
          REJECTED
        </button>
      </div>
      {errors.decision && (
        <p className="field-error" role="alert">
          {errors.decision}
        </p>
      )}

      <div className="field">
        <label htmlFor="rejectionReason">Alasan penolakan</label>
        <textarea
          id="rejectionReason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Tuliskan alasan penolakan"
          aria-required={status === 'rejected'}
          aria-invalid={errors.reason ? true : undefined}
          aria-describedby="rejectionReason-hint"
        />
        <span id="rejectionReason-hint" className={errors.reason ? 'field-error' : 'field-hint'}>
          {errors.reason ?? 'Alasan penolakan wajib diisi jika pengajuan ditolak.'}
        </span>
      </div>

      <button type="button" className="primary-button" onClick={save} disabled={!status || saving}>
        {saving ? 'Menyimpan…' : 'Simpan Keputusan'}
      </button>
      {notice && (
        <div className="notice" role="alert">
          {notice}
        </div>
      )}
      <p className="field-hint hint-spaced">Hanya petugas berwenang yang dapat menyetujui atau menolak pengajuan.</p>
      <PendingNote id="auth" />
    </div>
  );
}
