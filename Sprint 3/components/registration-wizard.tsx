'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BrandHeader } from './brand-header';
import { Stepper } from './registration/stepper';
import { StepPartnerType } from './registration/step-partner-type';
import { StepBusinessData } from './registration/step-business-data';
import { StepDocuments } from './registration/step-documents';
import { StepConfirmation } from './registration/step-confirmation';
import { getDocumentRequirements, type DocumentKey, type RegistrationDraft } from '@/lib/partner-types';
import { partnerService } from '@/lib/partner-service';
import {
  hasErrors,
  validateBusinessData,
  validateDocuments,
  validatePartnerType,
  type FieldErrors,
} from '@/lib/validation';

const STEPS = ['Jenis usaha', 'Data usaha', 'Dokumen KYC', 'Konfirmasi'] as const;
const LAST_STEP = STEPS.length - 1;

const initialDraft: RegistrationDraft = {
  partnerType: '',
  businessName: '',
  bankName: '',
  accountNumber: '',
  accountHolder: '',
  documents: {},
};

const FOOTNOTES = [
  'Jenis mitra dapat diubah sebelum pengajuan dikirim.',
  'Data akun mengikuti akun yang sudah login; informasi rekening diperlukan untuk pengajuan.',
  'Unggah dokumen sesuai jenis mitra. Dokumen tambahan dapat diperlukan berdasarkan ketentuan verifikasi.',
  'Data akan mengikuti ketentuan dan kebijakan verifikasi mitra NusantaraGo.',
] as const;

function withoutKeys(errors: FieldErrors, keys: string[]): FieldErrors {
  return Object.fromEntries(Object.entries(errors).filter(([key]) => !keys.includes(key)));
}

function validateStep(step: number, draft: RegistrationDraft): FieldErrors {
  if (step === 0) return validatePartnerType(draft);
  if (step === 1) return validateBusinessData(draft);
  if (step === 2) return validateDocuments(draft);
  return {};
}

export function RegistrationWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<RegistrationDraft>(initialDraft);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const requirements = getDocumentRequirements(draft.partnerType);

  function update<K extends keyof RegistrationDraft>(key: K, value: RegistrationDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => withoutKeys(current, [key]));
  }

  function updateDocument(key: DocumentKey, file: File | null) {
    setDraft((current) => ({ ...current, documents: { ...current.documents, [key]: file } }));
    setErrors((current) => withoutKeys(current, [key, 'form']));
  }

  function goTo(target: number) {
    setErrors({});
    setNotice('');
    setStep(target);
  }

  function next() {
    const found = validateStep(step, draft);
    if (hasErrors(found)) {
      setErrors(found);
      setNotice(found.form ?? 'Periksa kembali isian yang ditandai.');
      return;
    }
    goTo(Math.min(step + 1, LAST_STEP));
  }

  async function submit() {
    setNotice('');
    if (!consent) {
      setErrors({ consent: 'Centang pernyataan terlebih dahulu.' });
      return;
    }
    const all = { ...validatePartnerType(draft), ...validateBusinessData(draft), ...validateDocuments(draft) };
    if (hasErrors(all)) {
      setErrors(all);
      setNotice('Data belum lengkap. Kembali ke langkah sebelumnya dan lengkapi isian yang ditandai.');
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const result = await partnerService.submitRegistration(draft);
      if (result.ok) {
        router.push('/partner/status');
        return;
      }
      setNotice(
        result.code === 'not_connected'
          ? 'Pengajuan belum dikirim karena backend belum terhubung. Data Anda belum tersimpan.'
          : `Pengajuan belum dikirim. ${result.message}`,
      );
    } catch {
      setNotice('Pengajuan belum dikirim karena terjadi kendala saat menghubungi layanan. Coba lagi nanti.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="app-shell">
      <BrandHeader />
      <main className="page-wrap narrow-wrap">
        <div className="page-heading">
          <div>
            <span className="eyebrow">PORTAL MITRA / PENDAFTARAN</span>
            <h1>Pendaftaran Mitra Wisata</h1>
            <p className="muted">Proses pendaftaran terdiri dari empat langkah.</p>
          </div>
        </div>

        <Stepper steps={STEPS} current={step} />

        <section className="panel">
          {step === 0 && (
            <StepPartnerType value={draft.partnerType} error={errors.partnerType} onChange={(value) => update('partnerType', value)} />
          )}
          {step === 1 && <StepBusinessData draft={draft} errors={errors} onChange={update} />}
          {step === 2 && (
            <StepDocuments
              draft={draft}
              requirements={requirements}
              errors={errors}
              onFileChange={updateDocument}
              onChangeType={() => goTo(0)}
            />
          )}
          {step === 3 && requirements && (
            <StepConfirmation
              draft={draft}
              requirements={requirements}
              consent={consent}
              consentError={errors.consent}
              onConsentChange={(value) => {
                setConsent(value);
                setErrors({});
              }}
            />
          )}

          <div className="panel-footer">
            {step === 0 ? (
              <span className="muted small">{FOOTNOTES[0]}</span>
            ) : (
              <button type="button" className="back-button" onClick={() => goTo(step - 1)}>
                ← Kembali
              </button>
            )}
            {step < LAST_STEP ? (
              <button type="button" className="primary-button" onClick={next}>
                Selanjutnya <span aria-hidden="true">→</span>
              </button>
            ) : (
              <button type="button" className="primary-button" onClick={submit} disabled={submitting}>
                {submitting ? 'Mengirim…' : 'Ajukan Pendaftaran'}
              </button>
            )}
          </div>
          {notice && (
            <div className="notice" role="alert">
              {notice}
            </div>
          )}
        </section>
        {step > 0 && <p className="page-footnote">{FOOTNOTES[step]}</p>}
      </main>
    </div>
  );
}
