import { formatFileSize, maskAccountNumber } from '@/lib/format';
import { getPartnerType, type DocumentRequirement, type RegistrationDraft } from '@/lib/partner-types';

type StepConfirmationProps = {
  draft: RegistrationDraft;
  requirements: DocumentRequirement[];
  consent: boolean;
  consentError?: string;
  onConsentChange: (value: boolean) => void;
};

export function StepConfirmation({ draft, requirements, consent, consentError, onConsentChange }: StepConfirmationProps) {
  const type = getPartnerType(draft.partnerType);

  return (
    <>
      <div className="panel-heading">
        <div>
          <span className="step-kicker">04</span>
          <h2>Konfirmasi Pendaftaran Mitra</h2>
          <p className="muted">Pastikan informasi usaha dan dokumen sudah benar.</p>
        </div>
      </div>
      <div className="confirmation-grid">
        <div className="summary-card">
          <h3>Ringkasan usaha</h3>
          <dl>
            <div>
              <dt>Nama usaha</dt>
              <dd>{draft.businessName.trim()}</dd>
            </div>
            <div>
              <dt>Jenis mitra</dt>
              <dd>{type?.title}</dd>
            </div>
            <div>
              <dt>Rekening bank</dt>
              <dd>
                {draft.bankName.trim()} {maskAccountNumber(draft.accountNumber)}
              </dd>
            </div>
          </dl>
          <h3 className="subheading">Dokumen yang diunggah</h3>
          {requirements.map((requirement) => {
            const file = draft.documents[requirement.key];
            return (
              <div className="summary-file" key={requirement.key}>
                <span>{requirement.title}</span>
                <strong>{file ? `${file.name} (${formatFileSize(file.size)})` : 'Tidak diunggah'}</strong>
              </div>
            );
          })}
        </div>
        <aside className="next-card">
          <h3>Tahapan setelah pengajuan</h3>
          <ol>
            <li>Pengajuan disimpan</li>
            <li>Status awal: pending</li>
            <li>Tim melakukan verifikasi</li>
            <li>Hasil pemeriksaan: disetujui atau ditolak</li>
          </ol>
        </aside>
      </div>
      <label className="consent">
        <input type="checkbox" checked={consent} onChange={(e) => onConsentChange(e.target.checked)} />
        Saya menyatakan data dan dokumen yang dikirim benar serta dapat diverifikasi.
      </label>
      {consentError && (
        <p className="field-error" role="alert">
          {consentError}
        </p>
      )}
    </>
  );
}
