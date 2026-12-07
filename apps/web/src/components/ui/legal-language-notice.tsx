'use client';

import { useMessages } from '@/lib/use-messages';

export function LegalLanguageNotice() {
  const { locale, messages } = useMessages();
  if (locale === 'fr') return null;
  return (
    <p className="legal-locale-notice" role="note">
      {messages.legal.notice}
    </p>
  );
}
