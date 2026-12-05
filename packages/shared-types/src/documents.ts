export const DOCUMENT_SLOTS = ['photo', 'passport', 'cinRecto', 'cinVerso', 'extras'] as const;

export type DocumentSlot = (typeof DOCUMENT_SLOTS)[number];

export interface DocumentSlotDefinition {
  readonly slot: DocumentSlot;
  readonly label: string;
  readonly description: string;
  readonly required: boolean;
  readonly multiple: boolean;
  readonly maxFiles: number;
}

export const MAX_EXTRAS_FILES = 5;

export const DOCUMENT_SLOT_DEFINITIONS: Readonly<Record<DocumentSlot, DocumentSlotDefinition>> = {
  photo: {
    slot: 'photo',
    label: 'Photo d’identité',
    description: 'Photo récente, fond neutre, visage bien visible.',
    required: true,
    multiple: false,
    maxFiles: 1,
  },
  passport: {
    slot: 'passport',
    label: 'Scan Passeport',
    description: 'Page d’identité du passeport, lisible en entier.',
    required: true,
    multiple: false,
    maxFiles: 1,
  },
  cinRecto: {
    slot: 'cinRecto',
    label: 'CIN (Recto)',
    description: 'Face avant de la carte nationale d’identité.',
    required: true,
    multiple: false,
    maxFiles: 1,
  },
  cinVerso: {
    slot: 'cinVerso',
    label: 'CIN (Verso)',
    description: 'Face arrière de la carte nationale d’identité.',
    required: true,
    multiple: false,
    maxFiles: 1,
  },
  extras: {
    slot: 'extras',
    label: 'Justificatifs complémentaires',
    description: `Documents additionnels (max ${MAX_EXTRAS_FILES}).`,
    required: false,
    multiple: true,
    maxFiles: MAX_EXTRAS_FILES,
  },
};

export const DOCUMENT_SLOT_LIST: readonly DocumentSlotDefinition[] = DOCUMENT_SLOTS.map(
  (slot) => DOCUMENT_SLOT_DEFINITIONS[slot],
);

export const REQUIRED_DOCUMENT_SLOTS: readonly DocumentSlot[] = DOCUMENT_SLOTS.filter(
  (slot) => DOCUMENT_SLOT_DEFINITIONS[slot].required,
);

export const OPTIONAL_DOCUMENT_SLOTS: readonly DocumentSlot[] = DOCUMENT_SLOTS.filter(
  (slot) => !DOCUMENT_SLOT_DEFINITIONS[slot].required,
);

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

export const ACCEPTED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'] as const;

export type AcceptedMimeType = (typeof ACCEPTED_MIME_TYPES)[number];

export const ACCEPTED_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'] as const;

export const DOCUMENT_BUCKET = 'visa-documents';

export function isDocumentSlot(value: unknown): value is DocumentSlot {
  return typeof value === 'string' && (DOCUMENT_SLOTS as readonly string[]).includes(value);
}

export function isAcceptedMimeType(value: unknown): value is AcceptedMimeType {
  return typeof value === 'string' && (ACCEPTED_MIME_TYPES as readonly string[]).includes(value);
}

export function isAcceptedFileSize(bytes: unknown): boolean {
  return (
    typeof bytes === 'number' &&
    Number.isInteger(bytes) &&
    bytes > 0 &&
    bytes <= MAX_FILE_SIZE_BYTES
  );
}

export function extensionForMime(mime: AcceptedMimeType): '.pdf' | '.jpg' | '.png' {
  switch (mime) {
    case 'application/pdf':
      return '.pdf';
    case 'image/jpeg':
      return '.jpg';
    case 'image/png':
      return '.png';
  }
}

export type DetectedFileType = 'pdf' | 'jpeg' | 'png';

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d];
const JPEG_MAGIC = [0xff, 0xd8, 0xff];
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function startsWith(bytes: Uint8Array, magic: readonly number[]): boolean {
  if (bytes.length < magic.length) return false;
  return magic.every((byte, index) => bytes[index] === byte);
}

/**
 * Valide le type réel d'un fichier à partir de ses premiers octets (magic bytes).
 * Ne jamais se fier uniquement à l'extension ou au Content-Type fourni par le client.
 */
export function detectFileType(bytes: Uint8Array): DetectedFileType | null {
  if (startsWith(bytes, PDF_MAGIC)) return 'pdf';
  if (startsWith(bytes, JPEG_MAGIC)) return 'jpeg';
  if (startsWith(bytes, PNG_MAGIC)) return 'png';
  return null;
}

export function mimeForDetectedType(type: DetectedFileType): AcceptedMimeType {
  switch (type) {
    case 'pdf':
      return 'application/pdf';
    case 'jpeg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
  }
}
