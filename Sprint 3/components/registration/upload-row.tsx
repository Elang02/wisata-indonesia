import { formatFileSize } from '@/lib/format';
import type { DocumentRequirement } from '@/lib/partner-types';

type UploadRowProps = {
  requirement: DocumentRequirement;
  file: File | null;
  error?: string;
  onChange: (file: File | null) => void;
};

export function UploadRow({ requirement, file, error, onChange }: UploadRowProps) {
  const inputId = `document-${requirement.key}`;
  return (
    <div>
      <label className={`upload-row ${error ? 'has-error' : ''}`.trim()} htmlFor={inputId}>
        <span className="upload-icon" aria-hidden="true">
          ↑
        </span>
        <span className="upload-copy">
          <strong>
            {requirement.title}
          </strong>
          <small>{requirement.note}</small>
          <small className="file-name">
            {file ? `${file.name} (${formatFileSize(file.size)})` : 'Belum ada file dipilih'}
          </small>
        </span>
        <span className="upload-action">
          {file ? 'Ganti file' : 'Pilih file'}
          <input
            id={inputId}
            type="file"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${inputId}-error` : undefined}
            onChange={(e) => onChange(e.target.files?.[0] ?? null)}
          />
        </span>
      </label>
      {error && (
        <p id={`${inputId}-error`} className="field-error row-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
