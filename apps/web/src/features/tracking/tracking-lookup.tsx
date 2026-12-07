'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { normalizeReference } from '@visago/shared-types';
import { otpRequestSchema, otpSchema } from '@visago/validation';
import { apiClient } from '@/lib/api-client';
import { useMessages } from '@/lib/use-messages';
import { translateValidationMessage } from '@/lib/i18n';

interface TrackingLookupProps {
  readonly initialReference: string;
}

export function TrackingLookup({ initialReference }: TrackingLookupProps) {
  const router = useRouter();
  const { locale, messages } = useMessages();
  const copy = messages.tracking;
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
      setError(translateValidationMessage(input.error.issues[0]?.message ?? '', locale));
      return;
    }
    setBusy(true);
    try {
      const result = await apiClient.requestTrackingOtp(input.data);
      setOtpSent(true);
      setDevCode(process.env.NODE_ENV === 'development' && result.devCode ? result.devCode : '');
      setMessage(copy.sent);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? translateValidationMessage(cause.message, locale)
          : copy.sendFailed,
      );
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
      setError(translateValidationMessage(input.error.issues[0]?.message ?? '', locale));
      return;
    }
    setBusy(true);
    try {
      const session = await apiClient.verifyTrackingOtp(input.data);
      sessionStorage.setItem(`visago-tracking:${session.reference}`, session.token);
      router.push(`/${locale}/suivi/${encodeURIComponent(session.reference)}`);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? translateValidationMessage(cause.message, locale)
          : copy.verifyFailed,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="tracking-shell">
      <section className="tracking-card">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h2>{otpSent ? copy.verifyTitle : copy.lookupTitle}</h2>
        <p>{copy.accessHint}</p>
        {!otpSent ? (
          <form className="otp-form" onSubmit={requestCode}>
            <div className="form-field">
              <label htmlFor="tracking-reference">{copy.reference}</label>
              <input
                autoComplete="off"
                className="ltr-isolate"
                dir="ltr"
                id="tracking-reference"
                onChange={(event) => setReference(event.currentTarget.value)}
                placeholder="VSG-26-ABCD"
                required
                value={reference}
              />
            </div>
            <div aria-label={copy.receiveChannel} className="channel-switch" role="group">
              <button
                aria-pressed={channel === 'email'}
                onClick={() => setChannel('email')}
                type="button"
              >
                {copy.email}
              </button>
              <button
                aria-pressed={channel === 'phone'}
                onClick={() => setChannel('phone')}
                type="button"
              >
                {copy.phone}
              </button>
            </div>
            <div className="form-field">
              <label htmlFor="tracking-identity">
                {channel === 'email' ? copy.email : copy.phone}
              </label>
              <input
                autoComplete={channel === 'email' ? 'email' : 'tel'}
                id="tracking-identity"
                dir="ltr"
                className="ltr-isolate"
                onChange={(event) => setIdentity(event.currentTarget.value)}
                placeholder={channel === 'email' ? copy.emailExample : copy.phoneExample}
                required
                type={channel === 'email' ? 'email' : 'tel'}
                value={identity}
              />
            </div>
            <button className="button button-primary" disabled={busy} type="submit">
              {busy ? copy.sending : copy.sendCode}{' '}
              <span aria-hidden="true" className="directional-icon">
                →
              </span>
            </button>
          </form>
        ) : (
          <form className="otp-form" onSubmit={verifyCode}>
            <p aria-live="polite" className="tracking-loading" role="status">
              {message}
            </p>
            {devCode && (
              <p className="preview-otp" role="status">
                {copy.developerCode}{' '}
                <strong className="ltr-isolate" dir="ltr">
                  {devCode}
                </strong>
              </p>
            )}
            <div className="form-field">
              <label htmlFor="tracking-code">{copy.code}</label>
              <input
                autoComplete="one-time-code"
                id="tracking-code"
                className="ltr-isolate"
                dir="ltr"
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
              {busy ? copy.verifying : copy.verify}{' '}
              <span aria-hidden="true" className="directional-icon">
                →
              </span>
            </button>
            <button className="text-link" onClick={() => setOtpSent(false)} type="button">
              {copy.editIdentity}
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
