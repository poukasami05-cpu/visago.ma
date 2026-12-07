import type { Locale } from '@/lib/i18n';

export interface Review {
  readonly id: string;
  readonly quote: Readonly<Record<Locale, string>>;
  readonly author: Readonly<Record<Locale, string>>;
  readonly context: Readonly<Record<Locale, string>>;
  readonly rating: 1 | 2 | 3 | 4 | 5;
}

export const reviews: readonly Review[] = [];
