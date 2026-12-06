'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { isLocale } from '@/lib/i18n';

export function LocaleDocument() {
  const pathname = usePathname();

  useEffect(() => {
    const locale = pathname.split('/')[1];
    if (!locale || !isLocale(locale)) return;
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }, [pathname]);

  return null;
}
