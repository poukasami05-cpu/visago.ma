'use client';

import { useState, type FormEvent } from 'react';
import { PAYMENT_METHODS, getPack, type PaymentMethod } from '@visago/shared-types';
import {
  getPaymentSummary,
  type AdminApplicationDetail,
  type AdminSession,
} from '@/lib/admin-types';
import { adminApiClient } from '@/lib/api-client';
import { useMessages } from '@/lib/use-messages';

interface PaymentsPanelProps {
  readonly detail: AdminApplicationDetail;
  readonly session: AdminSession;
  readonly onUpdated: (detail: AdminApplicationDetail) => void;
}

const todayInputValue = (): string => new Date().toISOString().slice(0, 10);

export function PaymentsPanel({ detail, session, onUpdated }: PaymentsPanelProps) {
  const { locale, messages } = useMessages();
  const copy = messages.admin.detail;
  const methods = messages.admin.paymentMethods;
  const statuses = messages.admin.paymentStatuses;
  const pack = getPack(detail.packId);
  const summary = getPaymentSummary(pack.priceMad, detail.payments);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('CASH');
  const [date, setDate] = useState(todayInputValue);
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const numberFormat = new Intl.NumberFormat(locale === 'ar' ? 'ar-MA' : 'fr-MA');
  const currency = messages.landing.currencyLabel;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = Number(amount.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError(copy.amountInvalid);
      return;
    }
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const updated = await adminApiClient.recordPayment(
        detail.id,
        {
          amountMad: parsed,
          method,
          status: 'PAID',
          date: date ? new Date(`${date}T12:00:00`).toISOString() : undefined,
          reference: reference.trim() || undefined,
        },
        session,
      );
      onUpdated(updated);
      setAmount('');
      setReference('');
      setSuccess(copy.paymentAdded);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : messages.errors.generic);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="admin-payments-title" className="admin-card admin-payments">
      <h3 className="admin-section-title" id="admin-payments-title">
        {copy.paymentsTitle}
      </h3>
      <dl className="admin-payment-summary">
        <div>
          <dt>{copy.packPrice}</dt>
          <dd>
            <bdi className="ltr-isolate" dir="ltr">
              {numberFormat.format(summary.packPriceMad)} {currency}
            </bdi>
          </dd>
        </div>
        <div>
          <dt>{copy.paid}</dt>
          <dd className="admin-ok">
            <bdi className="ltr-isolate" dir="ltr">
              {numberFormat.format(summary.paidMad)} {currency}
            </bdi>
          </dd>
        </div>
        <div>
          <dt>{copy.due}</dt>
          <dd className={summary.dueMad > 0 ? 'admin-due' : 'admin-ok'}>
            <bdi className="ltr-isolate" dir="ltr">
              {numberFormat.format(summary.dueMad)} {currency}
            </bdi>
          </dd>
        </div>
      </dl>

      <form className="admin-payment-form" onSubmit={handleSubmit}>
        <div className="admin-field">
          <label htmlFor="admin-payment-amount">{copy.amount}</label>
          <input
            id="admin-payment-amount"
            inputMode="decimal"
            min="1"
            onChange={(event) => setAmount(event.target.value)}
            type="number"
            value={amount}
          />
        </div>
        <div className="admin-field">
          <label htmlFor="admin-payment-method">{copy.method}</label>
          <select
            id="admin-payment-method"
            onChange={(event) => setMethod(event.target.value as PaymentMethod)}
            value={method}
          >
            {PAYMENT_METHODS.map((candidate) => (
              <option key={candidate} value={candidate}>
                {methods[candidate]}
              </option>
            ))}
          </select>
        </div>
        <div className="admin-field">
          <label htmlFor="admin-payment-date">{copy.paymentDate}</label>
          <input
            id="admin-payment-date"
            onChange={(event) => setDate(event.target.value)}
            type="date"
            value={date}
          />
        </div>
        <div className="admin-field">
          <label htmlFor="admin-payment-reference">{copy.paymentReference}</label>
          <input
            id="admin-payment-reference"
            onChange={(event) => setReference(event.target.value)}
            placeholder={copy.paymentReferencePlaceholder}
            value={reference}
          />
        </div>
        <button className="button button-primary" disabled={busy} type="submit">
          {busy ? copy.working : copy.addPayment}
        </button>
      </form>

      {error && (
        <p className="admin-alert" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="admin-success" role="status">
          {success}
        </p>
      )}

      {detail.payments.length === 0 ? (
        <p className="admin-muted">{copy.paymentEmpty}</p>
      ) : (
        <ul className="admin-payment-list">
          {detail.payments.map((payment) => (
            <li key={payment.id}>
              <div>
                <strong>
                  <bdi className="ltr-isolate" dir="ltr">
                    {numberFormat.format(payment.amountMad)} {currency}
                  </bdi>
                </strong>
                <small>
                  {methods[payment.method]} · {statuses[payment.status]}
                </small>
              </div>
              <div className="admin-payment-meta">
                <bdi className="ltr-isolate" dir="ltr">
                  {new Intl.DateTimeFormat(
                    locale === 'ar' ? 'ar-MA' : locale === 'en' ? 'en-GB' : 'fr-MA',
                    { dateStyle: 'medium' },
                  ).format(new Date(payment.date))}
                </bdi>
                {payment.reference && (
                  <bdi className="ltr-isolate" dir="ltr">
                    {payment.reference}
                  </bdi>
                )}
                <small>{payment.recordedBy}</small>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
