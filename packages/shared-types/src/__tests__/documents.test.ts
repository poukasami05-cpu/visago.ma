import { describe, expect, it } from 'vitest';
import {
  DOCUMENT_SLOTS,
  MAX_FILE_SIZE_BYTES,
  REQUIRED_DOCUMENT_SLOTS,
  detectFileType,
  extensionForMime,
  isAcceptedFileSize,
  isAcceptedMimeType,
  isDocumentSlot,
  mimeForDetectedType,
} from '../index';

function bytes(values: number[]): Uint8Array {
  return new Uint8Array(values);
}

describe('règles de fichiers et slots', () => {
  it('définit les cinq slots dont quatre obligatoires', () => {
    expect(DOCUMENT_SLOTS).toHaveLength(5);
    expect(REQUIRED_DOCUMENT_SLOTS).toEqual(['photo', 'passport', 'cinRecto', 'cinVerso']);
  });

  it('accepte un PDF via ses magic bytes', () => {
    expect(detectFileType(bytes([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]))).toBe('pdf');
  });

  it('accepte un JPEG via ses magic bytes', () => {
    expect(detectFileType(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe('jpeg');
  });

  it('accepte un PNG via ses magic bytes', () => {
    expect(detectFileType(bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('png');
  });

  it('rejette un contenu inconnu ou vide', () => {
    expect(detectFileType(bytes([0x00, 0x01, 0x02]))).toBeNull();
    expect(detectFileType(new Uint8Array())).toBeNull();
    expect(detectFileType(bytes([0x25, 0x50]))).toBeNull();
  });

  it('applique la limite de 5 Mo', () => {
    expect(MAX_FILE_SIZE_BYTES).toBe(5 * 1024 * 1024);
    expect(isAcceptedFileSize(1)).toBe(true);
    expect(isAcceptedFileSize(MAX_FILE_SIZE_BYTES)).toBe(true);
    expect(isAcceptedFileSize(MAX_FILE_SIZE_BYTES + 1)).toBe(false);
    expect(isAcceptedFileSize(0)).toBe(false);
    expect(isAcceptedFileSize(1.5)).toBe(false);
    expect(isAcceptedFileSize('100')).toBe(false);
  });

  it('valide les types MIME et extensions', () => {
    expect(isAcceptedMimeType('application/pdf')).toBe(true);
    expect(isAcceptedMimeType('image/jpeg')).toBe(true);
    expect(isAcceptedMimeType('image/png')).toBe(true);
    expect(isAcceptedMimeType('image/gif')).toBe(false);
    expect(extensionForMime('image/jpeg')).toBe('.jpg');
    expect(mimeForDetectedType('png')).toBe('image/png');
  });

  it('valide les identifiants de slot', () => {
    expect(isDocumentSlot('cinRecto')).toBe(true);
    expect(isDocumentSlot('cni')).toBe(false);
  });
});
