export interface FormatPriceOptions {
  readonly suffix?: string;
}

/**
 * Formate un montant en dirhams avec séparateur de milliers (espace insécable fine
 * remplacée par une espace normale pour rester déterministe côté tests).
 */
export function formatPrice(amountMad: number, options: FormatPriceOptions = {}): string {
  if (!Number.isFinite(amountMad)) {
    throw new TypeError('Montant invalide');
  }
  const rounded = Math.round(amountMad);
  const sign = rounded < 0 ? '-' : '';
  const grouped = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const suffix = options.suffix ?? 'DH';
  return `${sign}${grouped} ${suffix}`;
}

const FILE_UNITS = ['Ko', 'Mo', 'Go', 'To'] as const;

/** Formate une taille de fichier en français (base 1024, virgule décimale). */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    throw new TypeError('Taille invalide');
  }
  if (bytes < 1024) {
    return `${Math.round(bytes)} o`;
  }
  let value = bytes / 1024;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < FILE_UNITS.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  const rounded = Math.round(value * 10) / 10;
  const formatted = Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(1).replace('.', ',');
  const unit = FILE_UNITS[unitIndex] ?? 'Ko';
  return `${formatted} ${unit}`;
}

export function formatDate(value: Date | string, locale = 'fr-FR'): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    throw new TypeError('Date invalide');
  }
  return new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'long', year: 'numeric' }).format(
    date,
  );
}

export function formatDateTime(value: Date | string, locale = 'fr-FR'): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    throw new TypeError('Date invalide');
  }
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
