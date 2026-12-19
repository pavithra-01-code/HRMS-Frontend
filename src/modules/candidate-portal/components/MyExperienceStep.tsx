import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  GraduationCap,
  Info,
  Languages,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { cn } from '@/utils/cn';

import type { ReferralApplicationForm } from '../api/referralApplication.api';

export type ExperienceTab = 'work' | 'education' | 'skills' | 'languages';

const LEVELS = ['Basic', 'Intermediate', 'Fluent', 'Native'] as const;

const INPUT_CLASS =
  'h-10 w-full rounded-xl border border-[#2a3b56] bg-[#0a1322] px-3.5 text-sm text-white placeholder:text-[#667894] transition outline-none focus:border-[#f2c138] focus:ring-2 focus:ring-[#f2c138]/20 disabled:cursor-not-allowed disabled:opacity-60';

const TEXTAREA_CLASS =
  'min-h-[88px] w-full rounded-xl border border-[#2a3b56] bg-[#0a1322] px-3.5 py-2.5 text-sm text-white placeholder:text-[#667894] transition outline-none focus:border-[#f2c138] focus:ring-2 focus:ring-[#f2c138]/20';

const EXPERIENCE_AUTOFILL_KEYS = new Set(['work', 'education', 'skills', 'certifications', 'languages']);

export function MyExperienceCard({
  form,
  tab,
  busy,
  onTab,
  onForm,
  onBack,
  onContinue,
}: {
  form: ReferralApplicationForm;
  tab: ExperienceTab;
  busy: boolean;
  onTab: (tab: ExperienceTab) => void;
  onForm: (form: ReferralApplicationForm) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const [skillInput, setSkillInput] = useState('');
  const [certInput, setCertInput] = useState('');

  const autoSet = new Set(form.autoFilledFields ?? []);
  const hasAutoFilledExperience = (form.autoFilledFields ?? []).some((key) =>
    EXPERIENCE_AUTOFILL_KEYS.has(key),
  );

  const tabs: Array<{ id: ExperienceTab; label: string; count: number; icon: typeof Briefcase }> = [
    { id: 'work', label: 'Work Experience', count: form.work.length, icon: Briefcase },
    { id: 'education', label: 'Education', count: form.education.length, icon: GraduationCap },
    {
      id: 'skills',
      label: 'Skills & Certifications',
      count: (form.skills?.length ?? 0) + (form.certifications?.length ?? 0),
      icon: Sparkles,
    },
    { id: 'languages', label: 'Languages', count: form.languages.length, icon: Languages },
  ];

  function updateList<K extends 'work' | 'education' | 'languages'>(
    key: K,
    index: number,
    patch: Partial<ReferralApplicationForm[K][number]>,
  ) {
    const next = form[key].map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row));
    onForm({ ...form, [key]: next });
  }

  function removeList<K extends 'work' | 'education' | 'languages'>(key: K, index: number) {
    onForm({ ...form, [key]: form[key].filter((_, rowIndex) => rowIndex !== index) });
  }

  function addSkill() {
    const cleaned = skillInput.trim();
    if (!cleaned) return;
    const existing = form.skills ?? [];
    if (existing.some((item) => item.toLowerCase() === cleaned.toLowerCase())) {
      setSkillInput('');
      return;
    }
    onForm({ ...form, skills: [...existing, cleaned] });
    setSkillInput('');
  }

  function removeSkill(skill: string) {
    onForm({ ...form, skills: (form.skills ?? []).filter((item) => item !== skill) });
  }

  function addCertification() {
    const cleaned = certInput.trim();
    if (!cleaned) return;
    const existing = form.certifications ?? [];
    if (existing.some((item) => item.toLowerCase() === cleaned.toLowerCase())) {
      setCertInput('');
      return;
    }
    onForm({ ...form, certifications: [...existing, cleaned] });
    setCertInput('');
  }

  function removeCertification(cert: string) {
    onForm({ ...form, certifications: (form.certifications ?? []).filter((item) => item !== cert) });
  }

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
            <Briefcase className="size-5 shrink-0 text-[#f2c138]" aria-hidden />
            <h2 className="text-[20px] font-bold tracking-tight text-white">
              My Experience{hasAutoFilledExperience ? ' (Auto-filled)' : ''}
            </h2>
          </div>
          {hasAutoFilledExperience ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22c55e]/45 bg-[#123322] px-3 py-1 text-xs font-semibold text-[#5eeea0]">
              <CheckCircle2 className="size-3.5" aria-hidden />
              Auto-filled from Resume
            </span>
          ) : null}
        </div>

        {hasAutoFilledExperience ? (
          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-[#1d6b7c]/75 bg-[#0c2633]/75 px-4 py-3 text-sm text-[#c7eef7]">
            <Info className="size-4 shrink-0 text-[#49c6e5]" aria-hidden />
            <span>
              Review your work history, education, skills, and languages extracted from your resume. You can add, edit, or remove any entry.
            </span>
          </div>
        ) : (
          <p className="mt-1.5 text-sm text-[#a8b5ca]">
            Add your work experience, education, skills, certifications, and languages.
          </p>
        )}

        {/* Section Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 border-b border-[#1e2d44] pb-4" role="tablist">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTab(item.id)}
                className={cn(
                  'inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-sm font-medium transition',
                  active
                    ? 'border-[#f2c138]/80 bg-[#231e12] text-[#f7d86c] shadow-[0_0_16px_rgba(242,193,56,0.12)]'
                    : 'border-[#25354f] bg-[#0a1322] text-[#b4c0d3] hover:border-[#3b5073] hover:text-white',
                )}
              >
                <Icon className="size-4" aria-hidden />
                <span>{item.label}</span>
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                    active ? 'bg-[#f2c138]/20 text-[#f7d86c]' : 'bg-[#16233a] text-[#9aa8bd]',
                  )}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Work Experience Tab */}
        {tab === 'work' ? (
          <div className="mt-5 space-y-4">
            {form.work.length === 0 ? (
              <EmptyState
                title="No work experience added yet"
                description="Add your current or past roles to help recruiters understand your background."
              />
            ) : null}

            {form.work.map((row, index) => (
              <div
                key={index}
                className="rounded-xl border border-[#24344d] bg-[#0a1322]/90 p-4 sm:p-5"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">
                      Experience #{index + 1}
                    </span>
                    {autoSet.has('work') ? (
                      <span className="rounded bg-[#123322] px-1.5 py-0.5 text-[10.5px] font-medium text-[#5eeea0]">
                        Auto-filled
                      </span>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeList('work', index)}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-red-400 transition hover:bg-red-500/10 hover:text-red-300"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                    Remove
                  </button>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <SubField label="Job Title">
                    <input
                      type="text"
                      className={INPUT_CLASS}
                      value={row.jobTitle ?? ''}
                      placeholder="e.g. Data Analyst"
                      onChange={(event) => updateList('work', index, { jobTitle: event.target.value })}
                    />
                  </SubField>
                  <SubField label="Company Name">
                    <input
                      type="text"
                      className={INPUT_CLASS}
                      value={row.company ?? ''}
                      placeholder="e.g. Aetram Technologies"
                      onChange={(event) => updateList('work', index, { company: event.target.value })}
                    />
                  </SubField>
                  <SubField label="Location">
                    <input
                      type="text"
                      className={INPUT_CLASS}
                      value={row.location ?? ''}
                      placeholder="City, Country"
                      onChange={(event) => updateList('work', index, { location: event.target.value })}
                    />
                  </SubField>
                  <div className="grid grid-cols-2 gap-3">
                    <SubField label="Start Date">
                      <input
                        type="date"
                        className={INPUT_CLASS}
                        value={row.startDate ?? ''}
                        onChange={(event) => updateList('work', index, { startDate: event.target.value })}
                      />
                    </SubField>
                    <SubField label="End Date">
                      <input
                        type="date"
                        className={INPUT_CLASS}
                        value={row.endDate ?? ''}
                        disabled={Boolean(row.currentlyWorking)}
                        onChange={(event) => updateList('work', index, { endDate: event.target.value })}
                      />
                    </SubField>
                  </div>
                  <label className="flex items-center gap-2.5 text-sm text-[#d5deea] sm:col-span-2">
                    <input
                      type="checkbox"
                      className="size-4 accent-[#f2c138]"
                      checked={Boolean(row.currentlyWorking)}
                      onChange={(event) =>
                        updateList('work', index, {
                          currentlyWorking: event.target.checked,
                          endDate: event.target.checked ? '' : row.endDate,
                        })
                      }
                    />
                    I currently work here
                  </label>
                  <div className="sm:col-span-2">
                    <SubField label="Role Description">
                      <textarea
                        className={TEXTAREA_CLASS}
                        value={row.description ?? ''}
                        placeholder="Key responsibilities, achievements, and tools used"
                        onChange={(event) => updateList('work', index, { description: event.target.value })}
                      />
                    </SubField>
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() => onForm({ ...form, work: [...form.work, {}] })}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#eab838]/75 bg-[#231e12]/70 px-4 text-sm font-semibold text-[#f2c138] transition hover:bg-[#322916]"
            >
              <Plus className="size-4" aria-hidden />
              Add Experience
            </button>
          </div>
        ) : null}

        {/* Education Tab */}
        {tab === 'education' ? (
          <div className="mt-5 space-y-4">
            {form.education.length === 0 ? (
              <EmptyState
                title="No education records added yet"
                description="Add your degrees, certifications, or academic qualifications."
              />
            ) : null}

            {form.education.map((row, index) => (
              <div
                key={index}
                className="rounded-xl border border-[#24344d] bg-[#0a1322]/90 p-4 sm:p-5"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">
                      Education #{index + 1}
                    </span>
                    {autoSet.has('education') ? (
                      <span className="rounded bg-[#123322] px-1.5 py-0.5 text-[10.5px] font-medium text-[#5eeea0]">
                        Auto-filled
                      </span>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeList('education', index)}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-red-400 transition hover:bg-red-500/10 hover:text-red-300"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                    Remove
                  </button>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <SubField label="Institution">
                    <input
                      type="text"
                      className={INPUT_CLASS}
                      value={row.institution ?? ''}
                      placeholder="University or College name"
                      onChange={(event) => updateList('education', index, { institution: event.target.value })}
                    />
                  </SubField>
                  <SubField label="Degree">
                    <input
                      type="text"
                      className={INPUT_CLASS}
                      value={row.degree ?? ''}
                      placeholder="e.g. B.Tech, B.Sc, MBA"
                      onChange={(event) => updateList('education', index, { degree: event.target.value })}
                    />
                  </SubField>
                  <SubField label="Field of Study">
                    <input
                      type="text"
                      className={INPUT_CLASS}
                      value={row.fieldOfStudy ?? ''}
                      placeholder="e.g. Computer Science"
                      onChange={(event) => updateList('education', index, { fieldOfStudy: event.target.value })}
                    />
                  </SubField>
                  <SubField label="Grade / CGPA">
                    <input
                      type="text"
                      className={INPUT_CLASS}
                      value={row.grade ?? ''}
                      placeholder="e.g. 8.7 CGPA or 85%"
                      onChange={(event) => updateList('education', index, { grade: event.target.value })}
                    />
                  </SubField>
                  <SubField label="Start Date">
                    <input
                      type="date"
                      className={INPUT_CLASS}
                      value={row.startDate ?? ''}
                      onChange={(event) => updateList('education', index, { startDate: event.target.value })}
                    />
                  </SubField>
                  <SubField label="Graduation / End Date">
                    <input
                      type="date"
                      className={INPUT_CLASS}
                      value={row.endDate ?? ''}
                      onChange={(event) => updateList('education', index, { endDate: event.target.value })}
                    />
                  </SubField>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() => onForm({ ...form, education: [...form.education, {}] })}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#eab838]/75 bg-[#231e12]/70 px-4 text-sm font-semibold text-[#f2c138] transition hover:bg-[#322916]"
            >
              <Plus className="size-4" aria-hidden />
              Add Education
            </button>
          </div>
        ) : null}

        {/* Skills & Certifications Tab */}
        {tab === 'skills' ? (
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            {/* Skills Card */}
            <div className="rounded-xl border border-[#24344d] bg-[#0a1322]/90 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-4 text-[#f2c138]" aria-hidden />
                  <h3 className="text-sm font-semibold text-white">Technical &amp; Functional Skills</h3>
                </div>
                {autoSet.has('skills') ? (
                  <span className="rounded bg-[#123322] px-1.5 py-0.5 text-[10.5px] font-medium text-[#5eeea0]">
                    Auto-filled
                  </span>
                ) : null}
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  className={INPUT_CLASS}
                  value={skillInput}
                  placeholder="Add a skill (e.g. SQL, Power BI, Python)"
                  onChange={(event) => setSkillInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      addSkill();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={addSkill}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#eab838]/75 bg-[#231e12]/80 px-4 text-sm font-semibold text-[#f2c138] transition hover:bg-[#322916]"
                >
                  <Plus className="size-4" aria-hidden />
                  Add
                </button>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {(form.skills ?? []).length === 0 ? (
                  <p className="text-xs text-[#8b98ad]">No skills added yet.</p>
                ) : (
                  (form.skills ?? []).map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#2d4263] bg-[#122038] px-3 py-1 text-xs font-medium text-[#e2e8f2]"
                    >
                      <span>{skill}</span>
                      <button
                        type="button"
                        aria-label={`Remove skill ${skill}`}
                        onClick={() => removeSkill(skill)}
                        className="rounded-full p-0.5 text-[#8b98ad] transition hover:bg-white/10 hover:text-white"
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* Certifications Card */}
            <div className="rounded-xl border border-[#24344d] bg-[#0a1322]/90 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="size-4 text-[#f2c138]" aria-hidden />
                  <h3 className="text-sm font-semibold text-white">Certifications</h3>
                </div>
                {autoSet.has('certifications') ? (
                  <span className="rounded bg-[#123322] px-1.5 py-0.5 text-[10.5px] font-medium text-[#5eeea0]">
                    Auto-filled
                  </span>
                ) : null}
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  className={INPUT_CLASS}
                  value={certInput}
                  placeholder="Add a certification (e.g. Microsoft PL-300)"
                  onChange={(event) => setCertInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      addCertification();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={addCertification}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#eab838]/75 bg-[#231e12]/80 px-4 text-sm font-semibold text-[#f2c138] transition hover:bg-[#322916]"
                >
                  <Plus className="size-4" aria-hidden />
                  Add
                </button>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {(form.certifications ?? []).length === 0 ? (
                  <p className="text-xs text-[#8b98ad]">No certifications added yet.</p>
                ) : (
                  (form.certifications ?? []).map((cert) => (
                    <span
                      key={cert}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#3a4b35] bg-[#14251e] px-3 py-1 text-xs font-medium text-[#c9f0d8]"
                    >
                      <span>{cert}</span>
                      <button
                        type="button"
                        aria-label={`Remove certification ${cert}`}
                        onClick={() => removeCertification(cert)}
                        className="rounded-full p-0.5 text-[#8ec9a6] transition hover:bg-white/10 hover:text-white"
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : null}

        {/* Languages Tab */}
        {tab === 'languages' ? (
          <div className="mt-5 space-y-4">
            {form.languages.length === 0 ? (
              <EmptyState
                title="No languages added yet"
                description="Add languages you can read, speak, or write."
              />
            ) : null}

            {form.languages.map((row, index) => (
              <div
                key={index}
                className="rounded-xl border border-[#24344d] bg-[#0a1322]/90 p-4 sm:p-5"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">
                      Language #{index + 1}
                    </span>
                    {autoSet.has('languages') ? (
                      <span className="rounded bg-[#123322] px-1.5 py-0.5 text-[10.5px] font-medium text-[#5eeea0]">
                        Auto-filled
                      </span>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeList('languages', index)}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-red-400 transition hover:bg-red-500/10 hover:text-red-300"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                    Remove
                  </button>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                  <SubField label="Language">
                    <input
                      type="text"
                      className={INPUT_CLASS}
                      value={row.language ?? ''}
                      placeholder="e.g. English"
                      onChange={(event) => updateList('languages', index, { language: event.target.value })}
                    />
                  </SubField>
                  <LevelSelect
                    label="Reading"
                    value={row.reading}
                    onChange={(reading) => updateList('languages', index, { reading })}
                  />
                  <LevelSelect
                    label="Speaking"
                    value={row.speaking}
                    onChange={(speaking) => updateList('languages', index, { speaking })}
                  />
                  <LevelSelect
                    label="Writing"
                    value={row.writing}
                    onChange={(writing) => updateList('languages', index, { writing })}
                  />
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() => onForm({ ...form, languages: [...form.languages, {}] })}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#eab838]/75 bg-[#231e12]/70 px-4 text-sm font-semibold text-[#f2c138] transition hover:bg-[#322916]"
            >
              <Plus className="size-4" aria-hidden />
              Add Language
            </button>
          </div>
        ) : null}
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
          className="inline-flex h-10 min-w-[175px] items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#f6d25a] via-[#ecc13c] to-[#dca623] px-6 text-sm font-semibold text-[#11151e] shadow-[0_4px_18px_rgba(236,193,60,0.25)] transition hover:brightness-105 active:brightness-95 disabled:opacity-50"
        >
          <span>{busy ? 'Saving…' : 'Save & Continue'}</span>
          <ArrowRight className="size-4 stroke-[2.25]" aria-hidden />
        </button>
      </div>
    </form>
  );
}

function SubField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-[12.5px] font-medium text-[#c5d0e0]">{label}</span>
      {children}
    </label>
  );
}

function LevelSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: string;
  onChange: (value: string) => void;
}) {
  return (
    <SubField label={label}>
      <select
        className={INPUT_CLASS}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Select level</option>
        {LEVELS.map((level) => (
          <option key={level} value={level}>
            {level}
          </option>
        ))}
      </select>
    </SubField>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-xl border border-dashed border-[#2b3c57] bg-[#0a1322]/60 px-4 py-6 text-center">
      <p className="text-sm font-medium text-white">{title}</p>
      <p className="mt-1 text-xs text-[#8b98ad]">{description}</p>
    </div>
  );
}
