'use client';

import { useState } from 'react';
import { DOCUMENT_SLOT_LIST, type DocumentSlot } from '@visago/shared-types';
import type { CreateApplicationInput } from '@visago/validation';
import { apiClient } from './api-client';
import type { CreatedApplication } from './api-types';
import { useMessages } from './use-messages';
import { translateValidationMessage } from './i18n';

const CONSENT_VERSION = 'law-09-08-v1';

type FilesBySlot = Readonly<Record<DocumentSlot, readonly File[]>>;

export function useApplicationSubmission() {
  const { locale, messages } = useMessages();
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<CreatedApplication | null>(null);
  const [consentRecorded, setConsentRecorded] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<Set<string>>(new Set());
  const [completed, setCompleted] = useState<CreatedApplication | null>(null);

  async function submit(input: CreateApplicationInput, files: FilesBySlot) {
    setBusy(true);
    setError('');
    try {
      let currentDraft = draft;
      if (!currentDraft) {
        currentDraft = await apiClient.createApplication(input);
        setDraft(currentDraft);
      }
      if (!consentRecorded) {
        setProgress(messages.form.consentProgress);
        await apiClient.recordConsent(currentDraft.id, {
          accepted: true,
          consentVersion: CONSENT_VERSION,
        });
        setConsentRecorded(true);
      }
      for (const definition of DOCUMENT_SLOT_LIST) {
        for (const file of files[definition.slot]) {
          const key = `${definition.slot}:${file.name}:${file.lastModified}:${file.size}`;
          if (uploadedFiles.has(key)) continue;
          setProgress(
            messages.form.uploadProgress.replace(
              '{slot}',
              messages.landing.slots[definition.slot].label,
            ),
          );
          await apiClient.uploadDocument(currentDraft.id, definition.slot, file);
          setUploadedFiles((current) => new Set(current).add(key));
        }
      }
      setCompleted(currentDraft);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? translateValidationMessage(cause.message, locale)
          : messages.errors.generic,
      );
    } finally {
      setProgress('');
      setBusy(false);
    }
  }

  return { busy, completed, error, progress, setError, submit };
}
