import { describe, expect, it } from 'vitest';
import { MAX_DOCUMENT_SIZE } from '../lib/mock/document-meta';
import type { RegistrationDraft } from '../lib/partner-types';
import {
  hasErrors,
  validateBusinessData,
  validateDecision,
  validateDocuments,
  validatePartnerType,
} from '../lib/validation';

function makeDraft(
  overrides: Partial<RegistrationDraft> = {},
): RegistrationDraft {
  return {
    partnerType: '',
    businessName: '',
    bankName: '',
    accountNumber: '',
    accountHolder: '',
    documents: {},
    ...overrides,
  };
}

function fakeFile(size: number): File {
  return { size } as File;
}

describe('validatePartnerType', () => {
  it('menolak jenis mitra yang belum dipilih', () => {
    expect(validatePartnerType(makeDraft())).toHaveProperty('partnerType');
  });

  it('menerima jenis mitra yang valid', () => {
    expect(
      validatePartnerType(makeDraft({ partnerType: 'attraction' })),
    ).toEqual({});
  });
});

describe('validateBusinessData', () => {
  it('menolak data usaha yang kosong', () => {
    const errors = validateBusinessData(makeDraft());

    expect(errors).toHaveProperty('businessName');
    expect(errors).toHaveProperty('bankName');
    expect(errors).toHaveProperty('accountNumber');
    expect(errors).toHaveProperty('accountHolder');
  });

  it('menerima data usaha yang valid', () => {
    const errors = validateBusinessData(
      makeDraft({
        businessName: 'Wisata Nusantara',
        bankName: 'BCA',
        accountNumber: '1234-5678 90',
        accountHolder: 'Carla',
      }),
    );

    expect(errors).toEqual({});
  });

  it('menolak nama usaha lebih dari 200 karakter', () => {
    const errors = validateBusinessData(
      makeDraft({
        businessName: 'A'.repeat(201),
        bankName: 'BCA',
        accountNumber: '123456',
        accountHolder: 'Carla',
      }),
    );

    expect(errors).toHaveProperty('businessName');
  });

  it('menolak nomor rekening yang mengandung huruf', () => {
    const errors = validateBusinessData(
      makeDraft({
        businessName: 'Wisata Nusantara',
        bankName: 'BCA',
        accountNumber: '123ABC',
        accountHolder: 'Carla',
      }),
    );

    expect(errors).toHaveProperty('accountNumber');
  });
});

describe('validateDocuments', () => {
  it('meminta dokumen wajib untuk Attraction', () => {
    const errors = validateDocuments(
      makeDraft({ partnerType: 'attraction' }),
    );

    expect(errors).toHaveProperty('identity');
    expect(errors).toHaveProperty('management');
    expect(errors).not.toHaveProperty('nib');
    expect(errors).not.toHaveProperty('pokdarwis');
  });

  it('menerima dokumen wajib yang tersedia', () => {
    const errors = validateDocuments(
      makeDraft({
        partnerType: 'attraction',
        documents: {
          identity: fakeFile(100),
          management: fakeFile(200),
        },
      }),
    );

    expect(errors).toEqual({});
  });

  it('menolak file kosong', () => {
    const errors = validateDocuments(
      makeDraft({
        partnerType: 'attraction',
        documents: {
          identity: fakeFile(0),
        },
      }),
    );

    expect(errors).toHaveProperty('identity');
  });

  it('menolak file yang melebihi batas ukuran 200 KB', () => {
    const errors = validateDocuments(
      makeDraft({
        partnerType: 'attraction',
        documents: {
          identity: fakeFile(MAX_DOCUMENT_SIZE + 1),
        },
      }),
    );

    expect(errors.identity).toContain('200 KB');
  });

  it('meminta dokumen wajib Tour Agent', () => {
    const errors = validateDocuments(
      makeDraft({ partnerType: 'tour_agent' }),
    );

    expect(errors).toHaveProperty('identity');
    expect(errors).toHaveProperty('nib');
    expect(errors).toHaveProperty('operational');
  });
});

describe('validateDecision', () => {
  it('menolak keputusan yang belum dipilih', () => {
    expect(validateDecision(null, '')).toHaveProperty('decision');
  });

  it('mewajibkan alasan saat pengajuan ditolak', () => {
    expect(validateDecision('rejected', '  ')).toHaveProperty('reason');
  });

  it('menerima keputusan penolakan dengan alasan', () => {
    expect(validateDecision('rejected', 'Dokumen tidak valid')).toEqual({});
  });

  it('menerima keputusan verifikasi tanpa alasan', () => {
    expect(validateDecision('verified', '')).toEqual({});
  });
});

describe('hasErrors', () => {
  it('mengembalikan true jika terdapat error', () => {
    expect(hasErrors({ businessName: 'Wajib diisi' })).toBe(true);
  });

  it('mengembalikan false jika tidak ada error', () => {
    expect(hasErrors({})).toBe(false);
  });
});
