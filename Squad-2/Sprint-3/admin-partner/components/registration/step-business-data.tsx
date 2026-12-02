import { TextField, FormField } from '@/components/ui/form-field';
import { BUSINESS_NAME_MAX_LENGTH, type FieldErrors } from '@/lib/validation';
import { getPartnerType, type RegistrationDraft } from '@/lib/partner-types';

type StepBusinessDataProps = {
  draft: RegistrationDraft;
  errors: FieldErrors;
  onChange: <K extends keyof RegistrationDraft>(key: K, value: RegistrationDraft[K]) => void;
};

export function StepBusinessData({ draft, errors, onChange }: StepBusinessDataProps) {
  const type = getPartnerType(draft.partnerType);
  const typeLabel = type ? (type.roleLabel ? `${type.title} - ${type.roleLabel}` : type.title) : 'Belum dipilih';

  return (
    <>
      <div className="panel-heading">
        <div>
          <span className="step-kicker">02</span>
          <h2>Lengkapi Data Usaha</h2>
          <p className="muted">Masukkan identitas usaha dan informasi rekening untuk pengajuan.</p>
        </div>
      </div>
      <div className="form-grid">
        <TextField
          id="businessName"
          label="Nama usaha"
          required
          value={draft.businessName}
          maxLength={BUSINESS_NAME_MAX_LENGTH}
          onChange={(e) => onChange('businessName', e.target.value)}
          placeholder="Masukkan nama usaha"
          error={errors.businessName}
        />
        <FormField id="partnerTypeDisplay" label="Jenis mitra">
          <div id="partnerTypeDisplay" className="readonly-field">
            {typeLabel}
          </div>
        </FormField>
        <div className="form-section full">
          <span className="section-title">
            Informasi rekening bank <b>*</b>
          </span>
        </div>
        <TextField
          id="bankName"
          label="Nama bank"
          required
          value={draft.bankName}
          onChange={(e) => onChange('bankName', e.target.value)}
          placeholder="Contoh: BCA"
          error={errors.bankName}
        />
        <TextField
          id="accountNumber"
          label="Nomor rekening"
          required
          inputMode="numeric"
          autoComplete="off"
          value={draft.accountNumber}
          onChange={(e) => onChange('accountNumber', e.target.value)}
          placeholder="Masukkan nomor rekening"
          error={errors.accountNumber}
        />
        <TextField
          id="accountHolder"
          label="Nama pemilik rekening"
          required
          className="full"
          value={draft.accountHolder}
          onChange={(e) => onChange('accountHolder', e.target.value)}
          placeholder="Masukkan nama sesuai rekening"
          error={errors.accountHolder}
        />
      </div>
      <p className="field-hint hint-spaced">
        Data akun mengikuti akun yang sudah login; informasi rekening diperlukan untuk pengajuan.
      </p>
    </>
  );
}
