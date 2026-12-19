import { ArrowRight, CheckCircle2, FileText, Info } from 'lucide-react';
import type { ReactNode } from 'react';

import type { ReferralApplicationForm } from '../api/referralApplication.api';

const PERSONAL_AUTOFILL_KEYS = new Set([
  'givenName',
  'familyName',
  'preferredName',
  'dateOfBirth',
  'gender',
  'phone',
  'countryCode',
  'country',
  'city',
  'state',
  'addressLine1',
  'addressLine2',
  'postalCode',
]);

const GENDER_OPTIONS = ['Male', 'Female', 'Non-binary', 'Prefer not to say'] as const;

const INPUT_CLASS =
  'h-11 w-full rounded-xl border border-[#2a3b56] bg-[#0a1322] px-3.5 text-sm text-white placeholder:text-[#667894] transition outline-none focus:border-[#f2c138] focus:ring-2 focus:ring-[#f2c138]/20 disabled:cursor-not-allowed disabled:opacity-70';

export function MyInformationFields({
  form,
  candidateEmail,
  onForm,
}: {
  form: ReferralApplicationForm;
  candidateEmail?: string;
  onForm: (form: ReferralApplicationForm) => void;
}) {
  const autoSet = new Set(form.autoFilledFields ?? []);

  const setField = <K extends keyof ReferralApplicationForm>(key: K, value: ReferralApplicationForm[K]) => {
    const nextAuto = (form.autoFilledFields ?? []).filter((item) => item !== String(key));
    onForm({ ...form, [key]: value, autoFilledFields: nextAuto });
  };

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <PortalField label="Given Name" required autoFilled={autoSet.has('givenName')}>
        <input
          type="text"
          className={INPUT_CLASS}
          value={form.givenName ?? ''}
          placeholder="First name"
          required
          onChange={(event) => setField('givenName', event.target.value)}
        />
      </PortalField>

      <PortalField label="Family Name" required autoFilled={autoSet.has('familyName')}>
        <input
          type="text"
          className={INPUT_CLASS}
          value={form.familyName ?? ''}
          placeholder="Last name"
          required
          onChange={(event) => setField('familyName', event.target.value)}
        />
      </PortalField>

      {candidateEmail ? (
        <PortalField label="Email" required>
          <input
            type="email"
            className={INPUT_CLASS}
            value={candidateEmail}
            readOnly
            disabled
            aria-readonly="true"
          />
        </PortalField>
      ) : null}

      <PortalField label="Preferred Name" autoFilled={autoSet.has('preferredName')}>
        <input
          type="text"
          className={INPUT_CLASS}
          value={form.preferredName ?? ''}
          placeholder="Optional"
          onChange={(event) => setField('preferredName', event.target.value)}
        />
      </PortalField>

      <PortalField label="Date of Birth" autoFilled={autoSet.has('dateOfBirth')}>
        <input
          type="date"
          className={INPUT_CLASS}
          value={form.dateOfBirth ?? ''}
          onChange={(event) => setField('dateOfBirth', event.target.value)}
        />
      </PortalField>

      <PortalField label="Gender" autoFilled={autoSet.has('gender')}>
        <select
          className={INPUT_CLASS}
          value={form.gender ?? ''}
          onChange={(event) => setField('gender', event.target.value)}
        >
          <option value="">Select gender</option>
          {GENDER_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </PortalField>

      <PortalField label="Phone Country Code" autoFilled={autoSet.has('countryCode')}>
        <input
          type="text"
          className={INPUT_CLASS}
          value={form.countryCode ?? ''}
          placeholder="+91"
          onChange={(event) => setField('countryCode', event.target.value)}
        />
      </PortalField>

      <PortalField label="Phone Number" required autoFilled={autoSet.has('phone')}>
        <input
          type="tel"
          className={INPUT_CLASS}
          value={form.phone ?? ''}
          placeholder="98765 43210"
          required
          onChange={(event) => setField('phone', event.target.value)}
        />
      </PortalField>

      <PortalField label="Address Line 1" required autoFilled={autoSet.has('addressLine1')}>
        <input
          type="text"
          className={INPUT_CLASS}
          value={form.addressLine1 ?? ''}
          placeholder="Street address"
          required
          onChange={(event) => setField('addressLine1', event.target.value)}
        />
      </PortalField>

      <PortalField label="Address Line 2" autoFilled={autoSet.has('addressLine2')}>
        <input
          type="text"
          className={INPUT_CLASS}
          value={form.addressLine2 ?? ''}
          placeholder="Apartment, suite, landmark (optional)"
          onChange={(event) => setField('addressLine2', event.target.value)}
        />
      </PortalField>

      <PortalField label="City" required autoFilled={autoSet.has('city')}>
        <input
          type="text"
          className={INPUT_CLASS}
          value={form.city ?? ''}
          placeholder="City"
          required
          onChange={(event) => setField('city', event.target.value)}
        />
      </PortalField>

      <PortalField label="State / Region" autoFilled={autoSet.has('state')}>
        <input
          type="text"
          className={INPUT_CLASS}
          value={form.state ?? ''}
          placeholder="State or province"
          onChange={(event) => setField('state', event.target.value)}
        />
      </PortalField>

      <PortalField label="Country" required autoFilled={autoSet.has('country')}>
        <input
          type="text"
          className={INPUT_CLASS}
          value={form.country ?? ''}
          placeholder="Country"
          required
          onChange={(event) => setField('country', event.target.value)}
        />
      </PortalField>

      <PortalField label="Postal Code" autoFilled={autoSet.has('postalCode')}>
        <input
          type="text"
          className={INPUT_CLASS}
          value={form.postalCode ?? ''}
          placeholder="PIN / ZIP code"
          onChange={(event) => setField('postalCode', event.target.value)}
        />
      </PortalField>
    </div>
  );
}

export function MyInformationCard({
  form,
  candidateEmail,
  busy,
  onForm,
  onBack,
  onContinue,
}: {
  form: ReferralApplicationForm;
  candidateEmail?: string;
  busy: boolean;
  onForm: (form: ReferralApplicationForm) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const hasAutoFilledPersonal =
    (form.autoFilledFields ?? []).some((key) => PERSONAL_AUTOFILL_KEYS.has(key)) ||
    Boolean(form.extraction && form.extraction.personalFieldsCount > 0);

  return (
    <form
      className="overflow-hidden rounded-2xl border border-[#223047] bg-[#0d1526] shadow-[0_10px_32px_rgba(0,0,0,0.3)]"
      onSubmit={(event) => {
        event.preventDefault();
        onContinue();
      }}
    >
      <div className="p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <FileText className="size-5 shrink-0 text-[#f2c138]" aria-hidden />
            <h2 className="text-[20px] font-bold tracking-tight text-white">
              My Information{hasAutoFilledPersonal ? ' (Auto-filled)' : ''}
            </h2>
          </div>
          {hasAutoFilledPersonal ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22c55e]/45 bg-[#123322] px-3 py-1 text-xs font-semibold text-[#5eeea0]">
              <CheckCircle2 className="size-3.5" aria-hidden />
              Auto-filled from Resume
            </span>
          ) : null}
        </div>

        {hasAutoFilledPersonal ? (
          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-[#1d6b7c]/75 bg-[#0c2633]/75 px-4 py-3 text-sm text-[#c7eef7]">
            <Info className="size-4 shrink-0 text-[#49c6e5]" aria-hidden />
            <span>
              We&apos;ve filled your details from your resume. Please review and make any changes if needed.
            </span>
          </div>
        ) : (
          <p className="mt-1.5 text-sm text-[#a8b5ca]">
            Please provide your personal and contact information for this application.
          </p>
        )}

        <div className="mt-6">
          <MyInformationFields form={form} candidateEmail={candidateEmail} onForm={onForm} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#1d2a40] bg-[#0b1220]/70 px-5 py-4 sm:px-7">
        <button
          type="button"
          disabled={busy}
          onClick={onBack}
          className="inline-flex h-10 items-center justify-center rounded-xl border border-[#32435e] bg-[#11192b] px-5 text-sm font-medium text-[#e2e8f2] transition hover:bg-[#19243b] hover:text-white disabled:opacity-50"
        >
          Back
        </button>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-10 min-w-[175px] items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#f6d25a] via-[#ecc13c] to-[#dca623] px-6 text-sm font-semibold text-[#11151e] shadow-[0_4px_18px_rgba(236,193,60,0.25)] transition hover:brightness-105 active:brightness-95 disabled:opacity-50"
        >
          <span>{busy ? 'Saving…' : 'Save & Continue'}</span>
          <ArrowRight className="size-4 stroke-[2.25]" aria-hidden />
        </button>
      </div>
    </form>
  );
}

function PortalField({
  label,
  required,
  autoFilled,
  children,
}: {
  label: string;
  required?: boolean;
  autoFilled?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="grid gap-1.5">
      <span className="flex items-center justify-between gap-2 text-[13px] font-medium text-[#d5deea]">
        <span>
          {label}
          {required ? <span className="ml-0.5 text-[#f2c138]">*</span> : null}
        </span>
        {autoFilled ? (
          <span className="rounded bg-[#123322] px-1.5 py-0.5 text-[10.5px] font-medium text-[#5eeea0]">
            Auto-filled
          </span>
        ) : null}
      </span>
      {children}
    </label>
  );
}
