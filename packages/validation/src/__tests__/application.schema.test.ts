import { describe, expect, it } from 'vitest';
import {
  applicantSchema,
  consentSchema,
  createApplicationSchema,
  emailSchema,
  otpSchema,
  phoneSchema,
  statusUpdateSchema,
  uploadRequestSchema,
} from '../index';

describe('phoneSchema', () => {
  it('accepte les numéros marocains valides', () => {
    for (const phone of [
      '0612345678',
      '0712345678',
      '0512345678',
      '+212612345678',
      '06 12 34 56 78',
    ]) {
      expect(phoneSchema.safeParse(phone).success).toBe(true);
    }
  });

  it('normalise les espaces et tirets', () => {
    const result = phoneSchema.parse('06 12-34.56.78');
    expect(result).toBe('0612345678');
  });

  it('rejette les numéros invalides', () => {
    for (const phone of ['061234567', '0012345678', 'abc', '+33612345678', '']) {
      expect(phoneSchema.safeParse(phone).success).toBe(false);
    }
  });

  it('renvoie un message en français', () => {
    const result = phoneSchema.safeParse('123');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain('téléphone');
    }
  });
});

describe('emailSchema', () => {
  it('accepte et normalise une adresse valide', () => {
    expect(emailSchema.parse('  Client@Example.COM ')).toBe('client@example.com');
  });

  it('rejette une adresse invalide', () => {
    expect(emailSchema.safeParse('pas-un-email').success).toBe(false);
    expect(emailSchema.safeParse('a@b').success).toBe(false);
  });
});

describe('applicantSchema', () => {
  const validApplicant = {
    firstName: 'Yassine',
    lastName: 'El Amrani',
    email: 'yassine@example.ma',
    phone: '0612345678',
  };

  it('accepte un candidat valide', () => {
    expect(applicantSchema.safeParse(validApplicant).success).toBe(true);
  });

  it('rejette les noms contenant des chiffres', () => {
    expect(applicantSchema.safeParse({ ...validApplicant, firstName: 'Yass1ne' }).success).toBe(
      false,
    );
  });

  it('rejette une date de naissance invalide', () => {
    expect(applicantSchema.safeParse({ ...validApplicant, birthDate: '2026-02-30' }).success).toBe(
      false,
    );
  });
});

describe('createApplicationSchema', () => {
  it('accepte un pack valide et applique la locale par défaut', () => {
    const result = createApplicationSchema.parse({
      packId: 'premium',
      applicant: {
        firstName: 'Salma',
        lastName: 'Bennani',
        email: 'salma@example.ma',
        phone: '+212712345678',
      },
    });
    expect(result.packId).toBe('premium');
    expect(result.locale).toBe('fr');
  });

  it('rejette un pack inconnu', () => {
    const result = createApplicationSchema.safeParse({
      packId: 'vip',
      applicant: {
        firstName: 'Salma',
        lastName: 'Bennani',
        email: 'salma@example.ma',
        phone: '0712345678',
      },
    });
    expect(result.success).toBe(false);
  });
});

describe('consentSchema', () => {
  it('exige un consentement explicite', () => {
    expect(consentSchema.safeParse({ accepted: false, consentVersion: 'v1' }).success).toBe(false);
    expect(consentSchema.safeParse({ accepted: true, consentVersion: 'v1' }).success).toBe(true);
  });

  it('exige une version de consentement', () => {
    expect(consentSchema.safeParse({ accepted: true, consentVersion: '' }).success).toBe(false);
  });
});

describe('uploadRequestSchema', () => {
  const pdf = {
    fileName: 'passeport.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 1024,
  };

  it('accepte un fichier PDF valide', () => {
    expect(uploadRequestSchema.safeParse({ slot: 'passport', files: [pdf] }).success).toBe(true);
  });

  it('rejette un MIME non accepté', () => {
    const result = uploadRequestSchema.safeParse({
      slot: 'passport',
      files: [{ ...pdf, mimeType: 'image/gif', fileName: 'passeport.gif' }],
    });
    expect(result.success).toBe(false);
  });

  it('rejette un fichier de plus de 5 Mo', () => {
    const result = uploadRequestSchema.safeParse({
      slot: 'photo',
      files: [{ fileName: 'photo.jpg', mimeType: 'image/jpeg', sizeBytes: 5 * 1024 * 1024 + 1 }],
    });
    expect(result.success).toBe(false);
  });

  it('rejette plusieurs fichiers sur un slot unique', () => {
    const result = uploadRequestSchema.safeParse({
      slot: 'photo',
      files: [
        { fileName: 'a.jpg', mimeType: 'image/jpeg', sizeBytes: 1024 },
        { fileName: 'b.jpg', mimeType: 'image/jpeg', sizeBytes: 1024 },
      ],
    });
    expect(result.success).toBe(false);
  });

  it('autorise jusqu’à 5 justificatifs et refuse le 6e', () => {
    const files = Array.from({ length: 5 }, (_, index) => ({
      fileName: `justificatif-${index}.pdf`,
      mimeType: 'application/pdf',
      sizeBytes: 1024,
    }));
    expect(uploadRequestSchema.safeParse({ slot: 'extras', files }).success).toBe(true);
    expect(
      uploadRequestSchema.safeParse({
        slot: 'extras',
        files: [
          ...files,
          { fileName: 'extra-6.pdf', mimeType: 'application/pdf', sizeBytes: 1024 },
        ],
      }).success,
    ).toBe(false);
  });

  it('rejette une extension non acceptée même avec un bon MIME', () => {
    const result = uploadRequestSchema.safeParse({
      slot: 'passport',
      files: [{ fileName: 'passeport.exe', mimeType: 'application/pdf', sizeBytes: 1024 }],
    });
    expect(result.success).toBe(false);
  });
});

describe('statusUpdateSchema', () => {
  it('accepte une transition valide', () => {
    expect(statusUpdateSchema.safeParse({ to: 'ADVISOR_REVIEW' }).success).toBe(true);
  });

  it('exige un motif pour clôturer', () => {
    expect(statusUpdateSchema.safeParse({ to: 'CLOSED' }).success).toBe(false);
    expect(statusUpdateSchema.safeParse({ to: 'CLOSED', reason: 'Doublon' }).success).toBe(true);
  });

  it('rejette un statut inconnu', () => {
    expect(statusUpdateSchema.safeParse({ to: 'PENDING' }).success).toBe(false);
  });
});

describe('otpSchema', () => {
  it('exige une référence valide et un code à 6 chiffres', () => {
    expect(otpSchema.safeParse({ reference: 'vsg-26-abcd', code: '123456' }).success).toBe(true);
    expect(otpSchema.safeParse({ reference: 'VSG-26-AB0D', code: '123456' }).success).toBe(false);
    expect(otpSchema.safeParse({ reference: 'VSG-26-ABCD', code: '12345' }).success).toBe(false);
    expect(otpSchema.safeParse({ reference: 'VSG-26-ABCD', code: '12345a' }).success).toBe(false);
  });
});
