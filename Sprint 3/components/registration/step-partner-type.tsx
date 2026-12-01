import { partnerTypes, type PartnerType } from '@/lib/partner-types';

type StepPartnerTypeProps = {
  value: PartnerType | '';
  error?: string;
  onChange: (value: PartnerType) => void;
};

export function StepPartnerType({ value, error, onChange }: StepPartnerTypeProps) {
  return (
    <>
      <div className="panel-heading">
        <div>
          <span className="step-kicker">01</span>
          <h2>Pilih Jenis Mitra</h2>
          <p className="muted">Persyaratan dokumen ditampilkan berdasarkan jenis mitra yang dipilih.</p>
        </div>
      </div>
      <p className="field-hint">Pilih satu jenis usaha sesuai layanan Anda.</p>
      <div className="choice-grid" role="group" aria-label="Jenis mitra">
        {partnerTypes.map((type, index) => (
          <button
            type="button"
            key={type.value}
            onClick={() => onChange(type.value)}
            className={`choice-card ${value === type.value ? 'selected' : ''}`.trim()}
            aria-pressed={value === type.value}
          >
            <span className="choice-index">0{index + 1}</span>
            <span className="choice-copy">
              <strong>{type.title}</strong>
              <small>{type.description}</small>
            </span>
            <span className="choice-radio" />
          </button>
        ))}
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
