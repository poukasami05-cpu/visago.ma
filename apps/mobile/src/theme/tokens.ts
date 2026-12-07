import { designTokens } from '@visago/shared-types';

export const mobileTheme = designTokens;

export const mobileFontFamilies = {
  heading: designTokens.fonts.heading,
  body: designTokens.fonts.body,
  arabic: 'IBMPlexSansArabic',
} as const;
