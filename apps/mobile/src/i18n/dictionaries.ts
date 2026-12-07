const french = {
  appName: 'Visago',
  homeTitle: 'Votre dossier, bien accompagné.',
  homeSubtitle: 'Choisissez le niveau d’accompagnement qui vous convient.',
  packsTitle: 'Nos packs',
  localeLabel: 'Langue',
  includedLabel: 'Inclus',
  dirham: 'DH',
  loginTitle: 'Connexion',
  otpTitle: 'Vérification du code',
  myFilesTitle: 'Mes dossiers',
  newDossierTitle: 'Nouveau dossier',
  profileTitle: 'Mon profil',
  dossierTitle: 'Suivi du dossier',
  comingSoon: 'Cette étape sera disponible dans une prochaine version.',
  reloadTitle: 'Redémarrer pour appliquer la langue',
  reloadMessage: 'La disposition sera mise à jour après le redémarrage de l’application.',
  reloadAction: 'Redémarrer',
  laterAction: 'Plus tard',
  manualRestartTitle: 'Redémarrage nécessaire',
  manualRestartMessage: 'Fermez puis rouvrez l’application pour appliquer la disposition arabe.',
  localeStorageErrorTitle: 'Langue non enregistrée',
  localeStorageErrorMessage: 'La préférence de langue n’a pas pu être enregistrée.',
} as const;

type TranslationDictionary = {
  readonly [Key in keyof typeof french]: string;
};

const arabic = {
  appName: 'Visago',
  homeTitle: 'ملفك، مع مرافقة موثوقة.',
  homeSubtitle: 'اختر مستوى المرافقة المناسب لك.',
  packsTitle: 'باقاتنا',
  localeLabel: 'اللغة',
  includedLabel: 'يشمل',
  dirham: 'درهم',
  loginTitle: 'تسجيل الدخول',
  otpTitle: 'التحقق من الرمز',
  myFilesTitle: 'ملفاتي',
  newDossierTitle: 'ملف جديد',
  profileTitle: 'ملفي الشخصي',
  dossierTitle: 'تتبع الملف',
  comingSoon: 'ستتوفر هذه الخطوة في إصدار قادم.',
  reloadTitle: 'أعد تشغيل التطبيق لتطبيق اللغة',
  reloadMessage: 'سيتم تحديث تخطيط التطبيق بعد إعادة تشغيله.',
  reloadAction: 'إعادة التشغيل',
  laterAction: 'لاحقاً',
  manualRestartTitle: 'يلزم إعادة التشغيل',
  manualRestartMessage: 'أغلق التطبيق ثم افتحه مجدداً لتطبيق تخطيط اللغة العربية.',
  localeStorageErrorTitle: 'تعذر حفظ اللغة',
  localeStorageErrorMessage: 'تعذر حفظ تفضيل اللغة.',
} satisfies TranslationDictionary;

const english = {
  appName: 'Visago',
  homeTitle: 'Your application, expertly supported.',
  homeSubtitle: 'Choose the level of support that works for you.',
  packsTitle: 'Our packages',
  localeLabel: 'Language',
  includedLabel: 'Includes',
  dirham: 'MAD',
  loginTitle: 'Sign in',
  otpTitle: 'Verify your code',
  myFilesTitle: 'My applications',
  newDossierTitle: 'New application',
  profileTitle: 'My profile',
  dossierTitle: 'Application tracking',
  comingSoon: 'This step will be available in a future release.',
  reloadTitle: 'Restart to apply the language',
  reloadMessage: 'The app layout will be updated after it restarts.',
  reloadAction: 'Restart',
  laterAction: 'Later',
  manualRestartTitle: 'Restart required',
  manualRestartMessage: 'Close and reopen the app to apply the Arabic layout.',
  localeStorageErrorTitle: 'Language not saved',
  localeStorageErrorMessage: 'The language preference could not be saved.',
} satisfies TranslationDictionary;

export const dictionaries = {
  fr: french,
  ar: arabic,
  en: english,
} as const;

export type Locale = keyof typeof dictionaries;
export type TranslationKey = keyof TranslationDictionary;

export function isLocale(value: unknown): value is Locale {
  return value === 'fr' || value === 'ar' || value === 'en';
}
