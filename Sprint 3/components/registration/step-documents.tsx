import { PendingNote } from '@/components/ui/pending-note';
import { getPartnerType, type DocumentKey, type DocumentRequirement, type RegistrationDraft } from '@/lib/partner-types';
import type { FieldErrors } from '@/lib/validation';
import { UploadRow } from './upload-row';

type StepDocumentsProps = {
  draft: RegistrationDraft;
  requirements: DocumentRequirement[] | null;
  errors: FieldErrors;
  onFileChange: (key: DocumentKey, file: File | null) => void;
  onChangeType: () => void;
};

export function StepDocuments({ draft, requirements, errors, onFileChange, onChangeType }: StepDocumentsProps) {
  const type = getPartnerType(draft.partnerType);

  return (
    <>
      <div className="panel-heading">
        <div>
          <span className="step-kicker">03</span>
          <h2>Dokumen Legalitas {type?.title}</h2>
          <p className="muted">Dokumen disesuaikan dengan jenis usaha yang dipilih.</p>
        </div>
      </div>
      <div className="selected-summary">
        <span>
          Jenis mitra: <strong>{type?.title}</strong>
        </span>
        <button type="button" className="inline-link" onClick={onChangeType}>
          Ubah jenis mitra
        </button>
      </div>

      {requirements ? (
        <div className="upload-list">
          {requirements.map((requirement) => (
            <UploadRow
              key={requirement.key}
              requirement={requirement}
              file={draft.documents[requirement.key] ?? null}
              error={errors[requirement.key]}
              onChange={(file) => onFileChange(requirement.key, file)}
            />
          ))}
        </div>
      ) : (
        <div className="empty-detail">
          <span className="status-pill neutral">PERSYARATAN BELUM DITETAPKAN</span>
          <h2>Dokumen untuk {type?.title} belum tersedia</h2>
          <p>Pendaftaran untuk jenis mitra ini belum dapat dilanjutkan. Anda dapat kembali dan memilih jenis mitra lain.</p>
        </div>
      )}

      <p className="field-hint hint-spaced">
        Unggah dokumen sesuai jenis mitra. Dokumen tambahan dapat diperlukan berdasarkan ketentuan verifikasi.
      </p>
      <PendingNote id="doc-types" />
      <PendingNote id="doc-required" />
      <PendingNote id="file-rules" />
    </>
  );
}
