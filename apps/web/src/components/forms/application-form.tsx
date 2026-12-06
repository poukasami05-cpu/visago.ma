'use client';

import { useState, type FormEvent } from 'react';
import {
  REQUIRED_DOCUMENT_SLOTS,
  isPackId,
  type DocumentSlot,
  type PackId,
} from '@visago/shared-types';
import { applicantSchema, createApplicationSchema, type ApplicantInput } from '@visago/validation';
import { useApplicationSubmission } from '@/lib/use-application-submission';
import { ApplicantFields, EMPTY_APPLICANT, type ApplicantFormState } from './applicant-fields';
import { ApplicationConfirmation } from '@/features/application/application-confirmation';
import { ConsentDialog } from '@/features/application/consent-dialog';
import { DocumentUpload, type DocumentFiles } from '@/features/application/document-upload';
import { PackSummary } from '@/features/application/pack-summary';

const emptyFiles: DocumentFiles = {
  photo: [],
  passport: [],
  cinRecto: [],
  cinVerso: [],
  extras: [],
};

function toApplicant(state: ApplicantFormState): ApplicantInput {
  return {
    firstName: state.firstName,
    lastName: state.lastName,
    email: state.email,
    phone: state.phone,
    ...(state.birthDate ? { birthDate: state.birthDate } : {}),
    ...(state.nationality ? { nationality: state.nationality } : {}),
    ...(state.city ? { city: state.city } : {}),
    ...(state.plannedReturnDate ? { plannedReturnDate: state.plannedReturnDate } : {}),
  };
}

export function ApplicationForm({ initialPackId }: { initialPackId: string }) {
  const [packId, setPackId] = useState<PackId>(isPackId(initialPackId) ? initialPackId : 'premium');
  const [applicant, setApplicant] = useState<ApplicantFormState>(EMPTY_APPLICANT);
  const [files, setFiles] = useState<DocumentFiles>(emptyFiles);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof ApplicantFormState, string>>>(
    {},
  );
  const [fileErrors, setFileErrors] = useState<Partial<Record<DocumentSlot, string>>>({});
  const [consentOpen, setConsentOpen] = useState(false);
  const { busy, completed, error, progress, setError, submit } = useApplicationSubmission();

  function handleBlur(key: keyof ApplicantFormState) {
    const value = applicant[key];
    if (!value && ['birthDate', 'nationality', 'city', 'plannedReturnDate'].includes(key)) {
      setFieldErrors((current) => ({ ...current, [key]: undefined }));
      return;
    }
    const result = applicantSchema.shape[key].safeParse(value);
    setFieldErrors((current) => ({
      ...current,
      [key]: result.success ? undefined : result.error.issues[0]?.message,
    }));
  }

  function validateForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const parsed = createApplicationSchema.safeParse({
      packId,
      locale: 'fr',
      applicant: toApplicant(applicant),
    });
    const nextErrors: Partial<Record<keyof ApplicantFormState, string>> = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = issue.path[issue.path.length - 1];
        if (typeof key === 'string' && key in applicant) {
          nextErrors[key as keyof ApplicantFormState] ??= issue.message;
        }
      }
    }
    const missingFiles: Partial<Record<DocumentSlot, string>> = {};
    for (const slot of REQUIRED_DOCUMENT_SLOTS) {
      if (files[slot].length === 0) missingFiles[slot] = 'Ajoutez ce document pour continuer.';
    }
    setFieldErrors(nextErrors);
    setFileErrors((current) => ({ ...current, ...missingFiles }));
    const firstField = Object.keys(nextErrors)[0];
    if (firstField) {
      requestAnimationFrame(() =>
        document.querySelector<HTMLInputElement>(`[name="${firstField}"]`)?.focus(),
      );
      return;
    }
    if (Object.keys(missingFiles).length > 0) {
      const firstSlot = Object.keys(missingFiles)[0];
      if (firstSlot) {
        requestAnimationFrame(() => document.getElementById(`upload-${firstSlot}`)?.focus());
      }
      return;
    }
    setConsentOpen(true);
  }

  function acceptConsent() {
    setConsentOpen(false);
    const input = createApplicationSchema.safeParse({
      packId,
      locale: 'fr',
      applicant: toApplicant(applicant),
    });
    if (!input.success) {
      setError('Vérifiez les informations du formulaire et réessayez.');
      return;
    }
    void submit(input.data, files);
  }

  function updateFileError(slot: DocumentSlot, message: string) {
    setFileErrors((current) => {
      const next = { ...current };
      if (message) next[slot] = message;
      else delete next[slot];
      return next;
    });
  }

  if (completed) return <ApplicationConfirmation application={completed} />;

  return (
    <section className="flow-page">
      <div className="page-wrap">
        <div className="flow-heading">
          <p className="eyebrow">Demande de visa · étape 1 sur 3</p>
          <h1>
            Commençons par <em>vous.</em>
          </h1>
          <p>Renseignez vos coordonnées et préparez les documents utiles à votre dossier.</p>
        </div>
        <div className="request-layout">
          <form className="request-main" noValidate onSubmit={validateForm}>
            <ApplicantFields
              errors={fieldErrors}
              onBlur={handleBlur}
              onChange={(key, value) => setApplicant((current) => ({ ...current, [key]: value }))}
              onPackChange={setPackId}
              packId={packId}
              value={applicant}
            />
            <section className="form-card">
              <div className="form-card-heading">
                <span className="form-step">02</span>
                <div>
                  <h2>Vos documents</h2>
                  <p>PDF, JPG ou PNG · 5 Mo maximum par fichier.</p>
                </div>
              </div>
              <DocumentUpload
                errors={fileErrors}
                files={files}
                onChange={(slot, nextFiles) =>
                  setFiles((current) => ({ ...current, [slot]: nextFiles }))
                }
                onError={updateFileError}
              />
            </section>
            {error && (
              <p className="form-alert" role="alert">
                {error}
              </p>
            )}
            {progress && (
              <p aria-live="polite" className="form-progress" role="status">
                {progress}
              </p>
            )}
            <button className="button button-primary form-submit" disabled={busy} type="submit">
              {busy ? 'Envoi en cours…' : 'Continuer vers le consentement'}{' '}
              <span aria-hidden="true">→</span>
            </button>
            <p className="field-hint">
              Vous pourrez corriger vos informations avant la validation.
            </p>
          </form>
          <PackSummary packId={packId} />
        </div>
      </div>
      <ConsentDialog
        onAccept={acceptConsent}
        onReject={() => {
          setConsentOpen(false);
          setError(
            'Aucune information n’a été envoyée. Vous pouvez accepter le consentement pour continuer.',
          );
        }}
        open={consentOpen}
      />
    </section>
  );
}
