'use client';

import type { PackId } from '@visago/shared-types';
import { useMessages } from '@/lib/use-messages';

export interface ApplicantFormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  birthDate: string;
  nationality: string;
  city: string;
  plannedReturnDate: string;
}

export const EMPTY_APPLICANT: ApplicantFormState = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  birthDate: '',
  nationality: 'MA',
  city: '',
  plannedReturnDate: '',
};

const fields: {
  readonly key: keyof ApplicantFormState;
  readonly type: string;
  readonly required: boolean;
}[] = [
  { key: 'firstName', type: 'text', required: true },
  { key: 'lastName', type: 'text', required: true },
  { key: 'email', type: 'email', required: true },
  { key: 'phone', type: 'tel', required: true },
  { key: 'birthDate', type: 'date', required: false },
  { key: 'nationality', type: 'text', required: false },
  { key: 'city', type: 'text', required: false },
  { key: 'plannedReturnDate', type: 'date', required: false },
];

interface ApplicantFieldsProps {
  readonly value: ApplicantFormState;
  readonly errors: Partial<Record<keyof ApplicantFormState, string>>;
  readonly packId: PackId;
  readonly onChange: (key: keyof ApplicantFormState, value: string) => void;
  readonly onBlur: (key: keyof ApplicantFormState) => void;
  readonly onPackChange: (packId: PackId) => void;
}

export function ApplicantFields({
  value,
  errors,
  packId,
  onChange,
  onBlur,
  onPackChange,
}: ApplicantFieldsProps) {
  const { messages } = useMessages();
  const copy = messages.form;
  return (
    <section className="form-card">
      <div className="form-card-heading">
        <span className="form-step">01</span>
        <div>
          <h2>{copy.applicantTitle}</h2>
          <p>{copy.applicantHint}</p>
        </div>
      </div>
      <div className="field-grid">
        {fields.map((field) => {
          const error = errors[field.key];
          return (
            <div className="form-field" key={field.key}>
              <label htmlFor={field.key}>
                {copy.field[field.key].label}
                {field.required ? ' *' : ''}
              </label>
              <input
                aria-describedby={error ? `${field.key}-error` : undefined}
                aria-invalid={Boolean(error)}
                autoComplete={
                  field.key === 'firstName'
                    ? 'given-name'
                    : field.key === 'lastName'
                      ? 'family-name'
                      : field.key === 'email'
                        ? 'email'
                        : field.key === 'phone'
                          ? 'tel'
                          : undefined
                }
                id={field.key}
                name={field.key}
                onBlur={() => onBlur(field.key)}
                onChange={(event) => onChange(field.key, event.currentTarget.value)}
                dir={
                  ['email', 'phone', 'birthDate', 'plannedReturnDate', 'nationality'].includes(
                    field.key,
                  )
                    ? 'ltr'
                    : undefined
                }
                className={
                  ['email', 'phone', 'birthDate', 'plannedReturnDate', 'nationality'].includes(
                    field.key,
                  )
                    ? 'ltr-isolate'
                    : undefined
                }
                placeholder={copy.field[field.key].placeholder}
                required={field.required}
                type={field.type}
                value={value[field.key]}
              />
              {error && (
                <p className="field-error" id={`${field.key}-error`}>
                  {error}
                </p>
              )}
            </div>
          );
        })}
      </div>
      <div className="form-field pack-select-label">
        <label htmlFor="pack-select">{copy.pack}</label>
        <select
          id="pack-select"
          onChange={(event) => {
            const selected = event.currentTarget.value;
            if (selected === 'standard' || selected === 'premium' || selected === 'gold') {
              onPackChange(selected);
            }
          }}
          value={packId}
        >
          <option value="standard">{messages.landing.packName.standard}</option>
          <option value="premium">{messages.landing.packName.premium}</option>
          <option value="gold">{messages.landing.packName.gold}</option>
        </select>
      </div>
    </section>
  );
}
