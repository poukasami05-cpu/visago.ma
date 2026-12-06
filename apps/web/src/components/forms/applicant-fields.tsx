'use client';

import type { PackId } from '@visago/shared-types';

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
  readonly label: string;
  readonly placeholder: string;
  readonly type: string;
  readonly required: boolean;
}[] = [
  { key: 'firstName', label: 'Prénom', placeholder: 'Ex. Salma', type: 'text', required: true },
  { key: 'lastName', label: 'Nom', placeholder: 'Ex. El Amrani', type: 'text', required: true },
  {
    key: 'email',
    label: 'Adresse e-mail',
    placeholder: 'vous@exemple.ma',
    type: 'email',
    required: true,
  },
  { key: 'phone', label: 'Téléphone', placeholder: '06 12 34 56 78', type: 'tel', required: true },
  { key: 'birthDate', label: 'Date de naissance', placeholder: '', type: 'date', required: false },
  {
    key: 'nationality',
    label: 'Nationalité (code pays)',
    placeholder: 'MA',
    type: 'text',
    required: false,
  },
  { key: 'city', label: 'Ville', placeholder: 'Ex. Rabat', type: 'text', required: false },
  {
    key: 'plannedReturnDate',
    label: 'Date de retour prévue',
    placeholder: '',
    type: 'date',
    required: false,
  },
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
  return (
    <section className="form-card">
      <div className="form-card-heading">
        <span className="form-step">01</span>
        <div>
          <h2>Vos informations</h2>
          <p>Ces informations servent à préparer votre dossier.</p>
        </div>
      </div>
      <div className="field-grid">
        {fields.map((field) => {
          const error = errors[field.key];
          return (
            <div className="form-field" key={field.key}>
              <label htmlFor={field.key}>
                {field.label}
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
                placeholder={field.placeholder}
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
        <label htmlFor="pack-select">Votre formule</label>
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
          <option value="standard">Pack Standard</option>
          <option value="premium">Pack Premium</option>
          <option value="gold">Pack Gold</option>
        </select>
      </div>
    </section>
  );
}
