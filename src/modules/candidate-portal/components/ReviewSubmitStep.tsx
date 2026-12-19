import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FileText,
  GraduationCap,
  Sparkles,
  User,
} from 'lucide-react';
import type { ReactNode } from 'react';

import type { ReferralApplicationForm, ReferralWorkspace } from '../api/referralApplication.api';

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

export function ReviewSubmitCard({
  form,
  pack,
  candidateEmail,
  busy,
  onForm,
  onEditStep,
  onBack,
  onSubmit,
}: {
  form: ReferralApplicationForm;
  pack: ReferralWorkspace;
  candidateEmail?: string;
  busy: boolean;
  onForm: (form: ReferralApplicationForm) => void;
  onEditStep: (step: number) => void;
  onBack: () => void;
  onSubmit: () => void;
}) {
  const autoSet = new Set(form.autoFilledFields ?? []);
  const personalAuto =
    (form.autoFilledFields ?? []).some((key) => PERSONAL_AUTOFILL_KEYS.has(key)) ||
    Boolean(form.extraction && form.extraction.personalFieldsCount > 0);
  const workAuto = autoSet.has('work') || Boolean(form.extraction && form.extraction.workCount > 0);
  const educationAuto =
    autoSet.has('education') || Boolean(form.extraction && form.extraction.educationCount > 0);
  const skillsAuto =
    autoSet.has('skills') ||
    autoSet.has('certifications') ||
    autoSet.has('languages') ||
    Boolean(
      form.extraction &&
        (form.extraction.skillsCount > 0 ||
          form.extraction.languagesCount > 0 ||
          form.extraction.certificationsCount > 0),
    );

  const fullName = [form.givenName, form.familyName].filter(Boolean).join(' ') || '—';
  const phone = [form.countryCode, form.phone].filter(Boolean).join(' ') || '—';
  const address =
    [form.addressLine1, form.addressLine2, form.city, form.state, form.postalCode, form.country]
      .filter(Boolean)
      .join(', ') || '—';

  return (
    <form
      className="overflow-hidden rounded-2xl border border-[#223047] bg-[#0d1526] shadow-[0_10px_32px_rgba(0,0,0,0.3)]"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="space-y-5 p-5 sm:p-7">
        <div>
          <div className="flex items-center gap-2.5">
            <ClipboardCheck className="size-5 shrink-0 text-[#f2c138]" aria-hidden />
            <h2 className="text-[20px] font-bold tracking-tight text-white">Review &amp; Submit</h2>
          </div>
          <p className="mt-1.5 text-sm text-[#a8b5ca]">
            Please review all sections of your application before submitting. Sections marked with{' '}
            <span className="font-medium text-[#5eeea0]">Auto-filled</span> were populated from your resume and can be edited anytime.
          </p>
        </div>

        {/* Personal Information */}
        <ReviewSection
          icon={<User className="size-4 text-[#f2c138]" aria-hidden />}
          title="Personal Information"
          autoFilled={personalAuto}
          onEdit={() => onEditStep(4)}
        >
          <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <InfoPair label="Full Name" value={fullName} />
            <InfoPair label="Email" value={candidateEmail || '—'} />
            <InfoPair label="Phone" value={phone} />
            <InfoPair label="Preferred Name" value={form.preferredName || '—'} />
            <InfoPair label="Date of Birth" value={form.dateOfBirth || '—'} />
            <InfoPair label="Gender" value={form.gender || '—'} />
            <div className="sm:col-span-2 lg:col-span-3">
              <InfoPair label="Address" value={address} />
            </div>
          </dl>
        </ReviewSection>

        {/* Resume */}
        <ReviewSection
          icon={<FileText className="size-4 text-[#f2c138]" aria-hidden />}
          title="Resume"
          onEdit={() => onEditStep(3)}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-medium text-white">{pack.resumeFileName || 'Not uploaded'}</span>
            {form.extraction?.status === 'Succeeded' || form.extraction?.status === 'Partial' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#123322] px-2.5 py-0.5 text-xs font-medium text-[#5eeea0]">
                <CheckCircle2 className="size-3" aria-hidden />
                Processed &amp; Auto-filled
              </span>
            ) : null}
          </div>
        </ReviewSection>

        {/* Work Experience */}
        <ReviewSection
          icon={<Briefcase className="size-4 text-[#f2c138]" aria-hidden />}
          title={`Work Experience (${form.work.length})`}
          autoFilled={workAuto && form.work.length > 0}
          onEdit={() => onEditStep(5)}
        >
          {form.work.length === 0 ? (
            <p className="text-sm text-[#8b98ad]">No work experience entries provided.</p>
          ) : (
            <ul className="space-y-3">
              {form.work.map((row, index) => (
                <li
                  key={index}
                  className="rounded-lg border border-[#1f2f48] bg-[#08101d] px-3.5 py-2.5 text-sm"
                >
                  <p className="font-semibold text-white">
                    {row.jobTitle || 'Role'}
                    {row.company ? <span className="font-normal text-[#b4c0d3]"> · {row.company}</span> : null}
                  </p>
                  <p className="mt-0.5 text-xs text-[#8b98ad]">
                    {[
                      row.location,
                      [row.startDate, row.currentlyWorking ? 'Present' : row.endDate]
                        .filter(Boolean)
                        .join(' – '),
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Dates not specified'}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </ReviewSection>

        {/* Education */}
        <ReviewSection
          icon={<GraduationCap className="size-4 text-[#f2c138]" aria-hidden />}
          title={`Education (${form.education.length})`}
          autoFilled={educationAuto && form.education.length > 0}
          onEdit={() => onEditStep(5)}
        >
          {form.education.length === 0 ? (
            <p className="text-sm text-[#8b98ad]">No education entries provided.</p>
          ) : (
            <ul className="space-y-2.5">
              {form.education.map((row, index) => (
                <li
                  key={index}
                  className="rounded-lg border border-[#1f2f48] bg-[#08101d] px-3.5 py-2.5 text-sm"
                >
                  <p className="font-semibold text-white">
                    {[row.degree, row.fieldOfStudy].filter(Boolean).join(' in ') || 'Degree'}
                  </p>
                  <p className="mt-0.5 text-xs text-[#8b98ad]">
                    {[row.institution, row.grade, [row.startDate, row.endDate].filter(Boolean).join(' – ')]
                      .filter(Boolean)
                      .join(' · ') || 'Details not specified'}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </ReviewSection>

        {/* Skills, Certifications & Languages */}
        <ReviewSection
          icon={<Sparkles className="size-4 text-[#f2c138]" aria-hidden />}
          title="Skills, Certifications & Languages"
          autoFilled={skillsAuto}
          onEdit={() => onEditStep(5)}
        >
          <div className="space-y-3 text-sm">
            <div>
              <p className="text-xs font-medium text-[#8b98ad]">Skills</p>
              {(form.skills ?? []).length === 0 ? (
                <p className="mt-1 text-sm text-[#9aa8bd]">—</p>
              ) : (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {(form.skills ?? []).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-[#2d4263] bg-[#122038] px-2.5 py-0.5 text-xs text-[#e2e8f2]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {(form.certifications ?? []).length > 0 ? (
              <div>
                <p className="text-xs font-medium text-[#8b98ad]">Certifications</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {(form.certifications ?? []).map((cert) => (
                    <span
                      key={cert}
                      className="rounded-full border border-[#3a4b35] bg-[#14251e] px-2.5 py-0.5 text-xs text-[#c9f0d8]"
                    >
                      {cert}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            <div>
              <p className="text-xs font-medium text-[#8b98ad]">Languages</p>
              {form.languages.length === 0 ? (
                <p className="mt-1 text-sm text-[#9aa8bd]">—</p>
              ) : (
                <p className="mt-1 text-sm text-white">
                  {form.languages
                    .map((item) =>
                      [item.language, item.speaking || item.reading || item.writing]
                        .filter(Boolean)
                        .join(' — '),
                    )
                    .filter(Boolean)
                    .join(', ')}
                </p>
              )}
            </div>
          </div>
        </ReviewSection>

        {/* Application Questions & Disclosures */}
        {pack.questions.length > 0 || pack.disclosures.length > 0 ? (
          <ReviewSection
            icon={<ClipboardCheck className="size-4 text-[#f2c138]" aria-hidden />}
            title="Application Questions & Disclosures"
            onEdit={() => onEditStep(pack.questions.length > 0 ? 6 : 7)}
          >
            <div className="space-y-2 text-sm">
              {pack.questions.concat(pack.disclosures).map((question) => (
                <div key={question.code} className="flex flex-col gap-0.5">
                  <span className="text-xs text-[#8b98ad]">{question.prompt}</span>
                  <span className="text-white">{form.answers[question.code] || '—'}</span>
                </div>
              ))}
            </div>
          </ReviewSection>
        ) : null}

        {/* Terms */}
        <div className="rounded-xl border border-[#24344d] bg-[#0a1322] p-4 text-sm">
          <p className="font-semibold text-white">Terms &amp; Candidate Declaration · v{pack.terms.version}</p>
          <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-[#a8b5ca]">{pack.terms.text}</p>
          <label className="mt-4 flex items-start gap-2.5 text-sm text-[#e2e8f2]">
            <input
              type="checkbox"
              className="mt-1 size-4 accent-[#f2c138]"
              checked={form.acceptTerms}
              required
              onChange={(event) => onForm({ ...form, acceptTerms: event.target.checked })}
            />
            <span>I confirm that the information provided (including any auto-filled details) is accurate and I agree to these terms.</span>
          </label>
        </div>
      </div>

      {/* Footer Actions */}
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
          className="inline-flex h-10 min-w-[195px] items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#f6d25a] via-[#ecc13c] to-[#dca623] px-6 text-sm font-semibold text-[#11151e] shadow-[0_4px_18px_rgba(236,193,60,0.28)] transition hover:brightness-105 active:brightness-95 disabled:opacity-50"
        >
          <span>{busy ? 'Submitting…' : 'Submit Application'}</span>
          <ArrowRight className="size-4 stroke-[2.25]" aria-hidden />
        </button>
      </div>
    </form>
  );
}

function ReviewSection({
  icon,
  title,
  autoFilled,
  onEdit,
  children,
}: {
  icon: ReactNode;
  title: string;
  autoFilled?: boolean;
  onEdit: () => void;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-[#24344d] bg-[#0a1322]/90 p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#1c2a40] pb-2.5">
        <div className="flex items-center gap-2">
          {icon}
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          {autoFilled ? (
            <span className="rounded-full border border-[#22c55e]/40 bg-[#123322] px-2 py-0.5 text-[10.5px] font-semibold text-[#5eeea0]">
              Auto-filled
            </span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1 rounded-lg border border-[#2b3c58] bg-[#111b2e] px-2.5 py-1 text-xs font-medium text-[#d5deea] transition hover:border-[#f2c138]/60 hover:text-[#f2c138]"
        >
          <Edit3 className="size-3" aria-hidden />
          Edit
        </button>
      </div>
      {children}
    </div>
  );
}

function InfoPair({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-[#8b98ad]">{label}</dt>
      <dd className="mt-0.5 font-medium text-white">{value}</dd>
    </div>
  );
}
