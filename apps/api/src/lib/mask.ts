/**
 * Masque un identifiant sensible (passeport, CIN, MRZ) en ne gardant que les
 * 4 derniers caractères. Toute autre donnée doit être omise des réponses/logs.
 */
export function maskSensitiveNumber(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  if (trimmed.length <= 4) return trimmed;
  return `${'*'.repeat(trimmed.length - 4)}${trimmed.slice(-4)}`;
}

/** Masque un nom complet en conservant seulement les initiales. */
export function maskFullName(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return null;
  return parts.map((part) => `${part.charAt(0).toUpperCase()}.`).join(' ');
}
