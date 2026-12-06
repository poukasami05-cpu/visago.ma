'use client';

import { useState, type FormEvent } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { normalizeReference } from '@visago/shared-types';
import { otpRequestSchema, otpSchema } from '@visago/validation';
import { apiClient } from '@/lib/api-client';

interface TrackingLookupProps {
  readonly initialReference: string;
}

export function TrackingLookup({ initialReference }: TrackingLookupProps) {
  const router = useRouter();
  const locale = usePathname().split('/')[1] || 'fr';
  const [reference, setReference] = useState(initialReference);
  const [channel, setChannel] = useState<'email' | 'phone'>('email');
  const [identity, setIdentity] = useState('');
  const [code, setCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devCode, setDevCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function requestCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');
    const normalizedReference = normalizeReference(reference);
    const input = otpRequestSchema.safeParse({
      reference: normalizedReference,
      [channel]: identity,
    });
    if (!input.success) {
      setError(input.error.issues[0]?.message ?? 'Vérifiez les informations.');
      return;
    }
    setBusy(true);
    try {
      const result = await apiClient.requestTrackingOtp(input.data);
      setOtpSent(true);
      setDevCode(process.env.NODE_ENV === 'development' && result.devCode ? result.devCode : '');
      setMessage('Si un dossier correspond à ces informations, un code vient d’être envoyé.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Envoi du code impossible.');
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const input = otpSchema.safeParse({
      reference: normalizeReference(reference),
      code,
    });
    if (!input.success) {
      setError(input.error.issues[0]?.message ?? 'Code invalide.');
      return;
    }
    setBusy(true);
    try {
      const session = await apiClient.verifyTrackingOtp(input.data);
      sessionStorage.setItem(`visago-tracking:${session.reference}`, session.token);
      router.push(`/${locale}/suivi/${encodeURIComponent(session.reference)}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Vérification du code impossible.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="tracking-shell">
      <section className="tracking-card">
        <p className="eyebrow">Suivi sécurisé</p>
        <h2>{otpSent ? 'Vérifiez votre code.' : 'Retrouvez votre dossier.'}</h2>
        <p>
          Votre référence seule ne donne pas accès au dossier. Nous vérifions aussi votre e-mail ou
          téléphone.
        </p>
        {!otpSent ? (
          <form className="otp-form" onSubmit={requestCode}>
            <div className="form-field">
              <label htmlFor="tracking-reference">Référence du dossier</label>
              <input
                autoComplete="off"
                id="tracking-reference"
                onChange={(event) => setReference(event.currentTarget.value)}
                placeholder="VSG-26-ABCD"
                required
                value={reference}
              />
            </div>
            <div aria-label="Choisir le moyen de réception" className="channel-switch" role="group">
              <button
                aria-pressed={channel === 'email'}
                onClick={() => setChannel('email')}
                type="button"
              >
                E-mail
              </button>
              <button
                aria-pressed={channel === 'phone'}
                onClick={() => setChannel('phone')}
                type="button"
              >
                Téléphone
              </button>
            </div>
            <div className="form-field">
              <label htmlFor="tracking-identity">
                {channel === 'email' ? 'Adresse e-mail' : 'Téléphone'}
              </label>
              <input
                autoComplete={channel === 'email' ? 'email' : 'tel'}
                id="tracking-identity"
                onChange={(event) => setIdentity(event.currentTarget.value)}
                placeholder={channel === 'email' ? 'vous@exemple.ma' : '06 12 34 56 78'}
                required
                type={channel === 'email' ? 'email' : 'tel'}
                value={identity}
              />
            </div>
            <button className="button button-primary" disabled={busy} type="submit">
              {busy ? 'Envoi…' : 'Recevoir un code'} <span aria-hidden="true">→</span>
            </button>
          </form>
        ) : (
          <form className="otp-form" onSubmit={verifyCode}>
            <p aria-live="polite" className="tracking-loading" role="status">
              {message}
            </p>
            {devCode && (
              <p className="preview-otp" role="status">
                Aperçu développeur · code de démonstration <strong>{devCode}</strong>
              </p>
            )}
            <div className="form-field">
              <label htmlFor="tracking-code">Code à 6 chiffres</label>
              <input
                autoComplete="one-time-code"
                id="tracking-code"
                inputMode="numeric"
                maxLength={6}
                onChange={(event) => setCode(event.currentTarget.value)}
                pattern="[0-9]{6}"
                placeholder="000000"
                required
                value={code}
              />
            </div>
            <button className="button button-primary" disabled={busy} type="submit">
              {busy ? 'Vérification…' : 'Accéder au suivi'} <span aria-hidden="true">→</span>
            </button>
            <button className="text-link" onClick={() => setOtpSent(false)} type="button">
              Modifier ma référence ou mes coordonnées
            </button>
          </form>
        )}
        {error && (
          <p className="tracking-error" role="alert">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
