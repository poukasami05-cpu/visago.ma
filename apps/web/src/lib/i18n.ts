export const LOCALES = ['fr', 'ar', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const UI_COPY: Record<Locale, {
  skip: string;
  navigation: string;
  accompaniment: string;
  packs: string;
  privacy: string;
  tracking: string;
  legalInfo: string;
  footerDescription: string;
  locale: string;
  legalNotice: string;
}> = {
  fr: {
    skip: 'Aller au contenu', navigation: 'Navigation principale', accompaniment: 'Notre accompagnement',
    packs: 'Nos packs', privacy: 'Confidentialité', tracking: 'Suivre mon dossier', legalInfo: 'Informations légales',
    footerDescription: 'Nous préparons votre dossier avec soin. La décision de visa appartient exclusivement aux autorités consulaires.',
    locale: 'Langue', legalNotice: 'Les pages légales sont disponibles en français.',
  },
  en: {
    skip: 'Skip to content', navigation: 'Main navigation', accompaniment: 'How we help', packs: 'Our plans',
    privacy: 'Privacy', tracking: 'Track my application', legalInfo: 'Legal information',
    footerDescription: 'We prepare your application carefully. Visa decisions belong exclusively to consular authorities.',
    locale: 'Language', legalNotice: 'Legal pages are available in French.',
  },
  ar: {
    skip: 'انتقل إلى المحتوى', navigation: 'التنقل الرئيسي', accompaniment: 'كيف نرافقك', packs: 'الباقات',
    privacy: 'الخصوصية', tracking: 'تتبع طلبي', legalInfo: 'معلومات قانونية',
    footerDescription: 'نُعِدّ ملفك بعناية. قرار التأشيرة من اختصاص السلطات القنصلية حصراً.',
    locale: 'اللغة', legalNotice: 'الصفحات القانونية متاحة باللغة الفرنسية.',
  },
};

export function isLocale(value: string): value is Locale {
  return LOCALES.some((locale) => locale === value);
}
