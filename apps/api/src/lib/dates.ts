/** Convertit une date ISO `AAAA-MM-JJ` en Date UTC, ou null. */
export function parseOptionalDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function toIsoOrNull(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}
