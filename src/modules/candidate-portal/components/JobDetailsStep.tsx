import {
  ArrowRight,
  Briefcase,
  ChevronRight,
  Clock3,
  FileText,
  Layers,
  ListChecks,
  Target,
} from 'lucide-react';
import { Fragment } from 'react';

import type { ReferralApplicationStart } from '../api/referralApplication.api';
import { employmentLabel } from './ReferralPortalChrome';

function parseRequirements(raw?: string | null): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(/[\n,;•]+/)
    .map((item) => item.replace(/^[-*]\s*/, '').trim())
    .filter(Boolean);
}

function referrerLine(job: ReferralApplicationStart) {
  const parts = [
    job.referrerName?.trim() ? `Referred by ${job.referrerName.trim()}` : null,
    job.organizationName?.trim() || null,
  ].filter(Boolean);
  return parts.join(' · ');
}

export function PortalBreadcrumb({
  jobTitle,
  onRootClick,
}: {
  jobTitle: string;
  onRootClick: () => void;
}) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[13.5px]">
      <button
        type="button"
        className="text-[#a8b5ca] transition hover:text-white"
        onClick={onRootClick}
      >
        Candidate Application
      </button>
      <ChevronRight className="size-3.5 text-[#667691]" aria-hidden />
      <span className="font-semibold text-white">{jobTitle}</span>
    </nav>
  );
}

export function JobSummaryBanner({ job }: { job: ReferralApplicationStart }) {
  const meta = [
    job.job.jobCode,
    job.job.department,
    employmentLabel(job.job.employmentType),
    job.job.location,
  ].filter((item): item is string => Boolean(item));
  const referred = referrerLine(job);

  return (
    <section className="relative overflow-hidden rounded-2xl border border-[#223047] bg-[#0e1628] px-5 py-5 shadow-[0_8px_28px_rgba(0,0,0,0.28)] sm:px-6">
      {/* Decorative golden wave on the right side */}
      <svg
        viewBox="0 0 460 140"
        fill="none"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-y-0 right-0 h-full w-[280px] opacity-90 sm:w-[390px] lg:w-[440px]"
        aria-hidden
      >
        <defs>
          <linearGradient id="goldWaveStroke" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#d8a21e" stopOpacity="0" />
            <stop offset="35%" stopColor="#eab838" stopOpacity="0.45" />
            <stop offset="70%" stopColor="#f8da72" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#d49a16" stopOpacity="0.25" />
          </linearGradient>
          <linearGradient id="goldWaveFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#eab838" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#eab838" stopOpacity="0" />
          </linearGradient>
          <filter id="goldWaveGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="7" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path
          d="M20 135 C 125 132, 195 102, 268 48 C 325 6, 392 14, 460 52 L 460 140 L 20 140 Z"
          fill="url(#goldWaveFill)"
        />
        <path
          d="M15 136 C 125 130, 195 98, 268 46 C 325 4, 392 12, 460 48"
          stroke="url(#goldWaveStroke)"
          strokeWidth="2.5"
          filter="url(#goldWaveGlow)"
        />
        <path
          d="M55 138 C 165 128, 222 88, 294 50 C 348 22, 405 28, 460 64"
          stroke="url(#goldWaveStroke)"
          strokeWidth="1.25"
          opacity="0.65"
        />
        <path
          d="M100 138 C 200 120, 265 92, 336 68 C 385 52, 425 58, 460 80"
          stroke="url(#goldWaveStroke)"
          strokeWidth="1"
          opacity="0.35"
        />
      </svg>

      <div className="relative z-10 flex items-center gap-4">
        <span className="flex size-13 shrink-0 items-center justify-center rounded-xl border border-[#5d491c]/65 bg-[#322916]/90 text-[#f2c138]">
          <Briefcase className="size-6 fill-[#f2c138]/15" aria-hidden />
        </span>
        <div className="min-w-0">
          <h1 className="text-[19px] font-bold leading-tight text-white">{job.job.title}</h1>
          {meta.length > 0 ? (
            <p className="mt-1 flex flex-wrap items-center gap-y-1 text-[13.5px] text-[#c4cfdf]">
              {meta.map((value, index) => (
                <Fragment key={value}>
                  {index > 0 ? (
                    <span className="mx-2.5 text-[#5c6f8c] select-none" aria-hidden>
                      ·
                    </span>
                  ) : null}
                  <span>{value}</span>
                </Fragment>
              ))}
            </p>
          ) : null}
          {referred ? <p className="mt-1.5 text-[13.5px] text-[#a8b5ca]">{referred}</p> : null}
        </div>
      </div>
    </section>
  );
}

export function JobDetailsCard({
  job,
  onBack,
  onContinue,
}: {
  job: ReferralApplicationStart;
  onBack: () => void;
  onContinue: () => void;
}) {
  const workModeDisplay = job.job.workMode || employmentLabel(job.job.employmentType) || '—';
  const requirements = parseRequirements(job.job.requirements);

  return (
    <section className="overflow-hidden rounded-2xl border border-[#223047] bg-[#0d1526] shadow-[0_10px_32px_rgba(0,0,0,0.3)]">
      {/* Card Header */}
      <div className="border-b border-[#1d2a40] px-5 pt-6 pb-5 sm:px-7">
        <div className="flex items-center gap-2.5">
          <Briefcase className="size-5 shrink-0 text-[#f2c138]" aria-hidden />
          <h2 className="text-[20px] font-bold tracking-tight text-white">Job details</h2>
        </div>
        <p className="mt-1.5 text-[14px] text-[#a8b5ca]">
          Review the role details and requirements before you continue.
        </p>
      </div>

      {/* Card Body: Two-column layout (45% / 55%) */}
      <div className="grid grid-cols-1 lg:grid-cols-[45%_55%]">
        {/* Left column – Job Information */}
        <div className="space-y-6 px-5 py-6 sm:px-7 lg:border-r lg:border-[#1d2a40]">
          <dl className="space-y-5">
            <div className="grid grid-cols-[140px_1fr] items-center gap-3 sm:grid-cols-[165px_1fr]">
              <dt className="flex items-center gap-3 text-[14px] font-medium text-[#e2e8f2]">
                <Target className="size-4 shrink-0 text-[#f2c138]" aria-hidden />
                <span>Role</span>
              </dt>
              <dd className="text-[14px] text-[#cdd6e3]">{job.job.title}</dd>
            </div>

            <div className="grid grid-cols-[140px_1fr] items-center gap-3 sm:grid-cols-[165px_1fr]">
              <dt className="flex items-center gap-3 text-[14px] font-medium text-[#e2e8f2]">
                <Layers className="size-4 shrink-0 text-[#f2c138]" aria-hidden />
                <span>Department</span>
              </dt>
              <dd className="text-[14px] text-[#cdd6e3]">{job.job.department || '—'}</dd>
            </div>

            <div className="grid grid-cols-[140px_1fr] items-center gap-3 sm:grid-cols-[165px_1fr]">
              <dt className="flex items-center gap-3 text-[14px] font-medium text-[#e2e8f2]">
                <Clock3 className="size-4 shrink-0 text-[#f2c138]" aria-hidden />
                <span>Work mode</span>
              </dt>
              <dd className="text-[14px] text-[#cdd6e3]">{workModeDisplay}</dd>
            </div>
          </dl>
        </div>

        {/* Right column – Role description & Requirements */}
        <div className="space-y-6 border-t border-[#1d2a40] px-5 py-6 sm:px-7 lg:border-t-0">
          <div>
            <h3 className="flex items-center gap-2.5 text-[14px] font-semibold text-white">
              <FileText className="size-4 shrink-0 text-[#f2c138]" aria-hidden />
              <span>Role description</span>
            </h3>
            <p className="mt-2 pl-6.5 text-[14px] leading-relaxed whitespace-pre-wrap text-[#c4cfdf]">
              {job.job.description?.trim() || 'No role description has been provided for this position.'}
            </p>
          </div>

          <div>
            <h3 className="flex items-center gap-2.5 text-[14px] font-semibold text-white">
              <ListChecks className="size-4 shrink-0 text-[#f2c138]" aria-hidden />
              <span>Requirements</span>
            </h3>
            {requirements.length > 0 ? (
              <ul className="mt-3 flex flex-wrap gap-2.5 pl-6.5">
                {requirements.map((req) => (
                  <li
                    key={req}
                    className="rounded-lg border border-[#2c3c55] bg-[#162033] px-3.5 py-1.5 text-[13px] font-medium text-[#e2e8f2]"
                  >
                    {req}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 pl-6.5 text-[13.5px] text-[#8b98ad]">
                No specific requirements listed.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Card Footer */}
      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#1d2a40] bg-[#0b1220]/70 px-5 py-4 sm:px-7">
        <button
          type="button"
          className="inline-flex h-10 items-center justify-center rounded-xl border border-[#32435e] bg-[#11192b] px-5 text-sm font-medium text-[#e2e8f2] transition hover:bg-[#19243b] hover:text-white"
          onClick={onBack}
        >
          Back
        </button>
        <button
          type="button"
          className="inline-flex h-10 min-w-[144px] items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#f6d25a] via-[#ecc13c] to-[#dca623] px-6 text-sm font-semibold text-[#11151e] shadow-[0_4px_18px_rgba(236,193,60,0.25)] transition hover:brightness-105 active:brightness-95"
          onClick={onContinue}
        >
          <span>Continue</span>
          <ArrowRight className="size-4 stroke-[2.25]" aria-hidden />
        </button>
      </div>
    </section>
  );
}
