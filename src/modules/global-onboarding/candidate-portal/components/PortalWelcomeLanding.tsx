import type { ReactNode } from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Circle,
  Headphones,
  Info,
  Layers,
  Mail,
  MapPin,
} from 'lucide-react';

import type { GobPortalSession, GobPortalStageSummary } from '../../types/runtime.types';
import { resolveStageIcon } from './StageHeader';

interface PortalWelcomeLandingProps {
  session: GobPortalSession;
  resumeMode?: boolean;
  onGetStarted: () => void;
}

const PREVIEW_COUNT = 6;
const HERO_IMAGE = '/brand/portal-hero-aetram.jpg';

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return 'To be confirmed';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** Prefer short brand ("Aetram") over full legal name for hero headline. */
function brandShortName(companyName?: string | null): string {
  const raw = companyName?.trim();
  if (!raw) return 'Aetram';
  const first = raw.split(/\s+/)[0];
  return first || 'Aetram';
}

export function PortalWelcomeLanding({
  session,
  resumeMode = false,
  onGetStarted,
}: PortalWelcomeLandingProps) {
  const brand = brandShortName(session.companyName);
  const journeyStages = (session.stages ?? []).filter(
    (s) => s.isApplicable && s.stageStatus !== 'NotApplicable',
  );
  const preview = journeyStages.slice(0, PREVIEW_COUNT);
  const remaining = Math.max(0, journeyStages.length - preview.length);

  const bd = session.statusBreakdown ?? {
    completed: session.completedStages,
    inProgress: 0,
    pending: Math.max(0, session.totalStages - session.completedStages),
    correctionRequired: 0,
    locked: 0,
    notApplicable: 0,
  };
  const notStarted = bd.pending + bd.locked;
  const pct = Math.max(0, Math.min(100, session.progressPercent ?? 0));
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  const metadata = [
    {
      icon: Briefcase,
      label: 'Position',
      value: session.position || 'Assigned Candidate',
    },
    {
      icon: Building2,
      label: 'Company',
      value: session.companyName || brand,
    },
    {
      icon: MapPin,
      label: 'Work Location',
      value: session.workLocation || session.countryName || '—',
    },
    {
      icon: Calendar,
      label: 'Start Date',
      value: formatDate(session.effectiveFromDate),
    },
  ];

  const supportMailto = `mailto:hr@${
    (session.companyName || 'aetram')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '')
      .slice(0, 24) || 'aetram'
  }.com?subject=${encodeURIComponent('Onboarding support')}`;

  return (
    <div className="relative">
      {/* Ambient gold light streaks (reference footer glow) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-[radial-gradient(ellipse_at_bottom,rgba(212,175,55,0.18),transparent_65%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-8 left-[8%] h-px w-[35%] rotate-[-8deg] bg-gradient-to-r from-transparent via-[var(--gob-gold)]/40 to-transparent blur-[1px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[12%] bottom-14 h-px w-[28%] rotate-[6deg] bg-gradient-to-r from-transparent via-[var(--gob-gold)]/30 to-transparent blur-[1px]"
      />

      <div className="relative mx-auto w-full max-w-[1440px] space-y-4 px-5 py-4 sm:px-8 lg:px-10 lg:py-5">
        {/* Hero — building on the right, copy on the left */}
        <section className="relative overflow-hidden rounded-2xl border border-[var(--gob-border-gold)] shadow-[0_18px_50px_rgba(0,0,0,0.4)]">
          <div
            aria-hidden="true"
            className="absolute inset-0 scale-105 bg-cover bg-[position:70%_center]"
            style={{ backgroundImage: `url(${HERO_IMAGE})` }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#050505] via-[#050505]/92 to-[#050505]/25"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#050505]/55 via-transparent to-[#050505]/20"
          />

          <div className="relative px-6 py-6 sm:px-10 lg:max-w-[58%] lg:px-12 lg:py-8">
            <h1 className="text-[1.85rem] leading-tight font-bold tracking-tight text-[var(--gob-text-primary)] sm:text-[2.2rem] lg:text-[2.5rem]">
              Welcome to <span className="text-[var(--gob-gold)]">{brand}</span>!
            </h1>
            <p className="mt-2 text-base font-semibold text-[var(--gob-text-primary)] sm:text-lg">
              Hi {session.candidateName?.trim() || 'Candidate'},
            </p>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[var(--gob-text-secondary)]">
              Congratulations on accepting our offer! We&apos;re excited to have you on board.
              Let&apos;s complete a few onboarding steps to get you ready for your role at {brand}.
            </p>

            <div className="mt-5 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/10 pt-4">
              {metadata.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="flex min-w-[8.5rem] items-start gap-2.5">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border border-[var(--gob-border-gold)] bg-[var(--gob-bg-secondary)] text-[var(--gob-gold)]">
                      <Icon className="size-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium tracking-wide text-[var(--gob-text-secondary)] uppercase">
                        {item.label}
                      </p>
                      <p className="truncate text-sm font-semibold text-[var(--gob-text-primary)]">{item.value}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Journey + Progress / Help */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section className="rounded-2xl border border-[var(--gob-border-gold)]/70 bg-[var(--gob-bg-secondary)]/95 px-5 py-5 sm:px-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-lg border border-[var(--gob-border-gold)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold)]">
                  <Layers className="size-4" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[var(--gob-text-primary)]">
                    Your Onboarding Journey
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--gob-text-secondary)]">
                    A step-by-step process to complete your joining formalities.
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-[var(--gob-border-gold)] bg-[var(--gob-gold-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--gob-gold-light)]">
                Total Stages: {journeyStages.length}
              </span>
            </div>

            <div className="mt-6 overflow-x-auto pb-1">
              <ol className="flex min-w-max items-start justify-between gap-0 px-1 lg:w-full lg:min-w-0">
                {preview.map((stage, index) => (
                  <JourneyStep
                    key={stage.stageId}
                    stage={stage}
                    index={index}
                    isLast={index === preview.length - 1 && remaining === 0}
                    showConnector={index < preview.length - 1 || remaining > 0}
                  />
                ))}
                {remaining > 0 ? (
                  <li className="flex w-[5.75rem] shrink-0 flex-col items-center lg:w-auto lg:flex-1">
                    <span className="flex size-11 items-center justify-center rounded-full border border-dashed border-[var(--gob-border)] bg-[var(--gob-bg-primary)] text-lg font-bold tracking-[0.2em] text-[var(--gob-gold-light)]">
                      ···
                    </span>
                    <p className="mt-2.5 max-w-[5.5rem] text-center text-[11px] leading-snug text-[var(--gob-text-muted)]">
                      And {remaining} more stage{remaining === 1 ? '' : 's'}
                    </p>
                  </li>
                ) : null}
              </ol>
            </div>

            <div className="mt-8 flex flex-col items-center gap-2.5">
              <button
                type="button"
                onClick={onGetStarted}
                className="gob-btn-gold inline-flex h-12 min-w-[11.5rem] items-center justify-center gap-2 rounded-xl px-10 text-sm font-bold shadow-[0_10px_28px_rgba(212,175,55,0.28)]"
              >
                {resumeMode ? 'Continue Onboarding' : 'Get Started'}
                <ArrowRight className="size-4" />
              </button>
              <p className="inline-flex items-center gap-1.5 text-center text-[11px] text-[var(--gob-text-muted)]">
                <Info className="size-3.5 shrink-0 text-[var(--gob-gold)]" />
                This will take around 20–30 minutes to complete the initial steps.
              </p>
            </div>
          </section>

          <aside className="flex flex-col gap-4">
            <div className="rounded-2xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)]/95 p-4 shadow-lg">
              <div className="mb-2 flex items-center gap-2">
                <Briefcase className="size-4 text-[var(--gob-gold)]" />
                <h3 className="text-sm font-bold text-[var(--gob-text-primary)]">
                  Onboarding Progress
                </h3>
              </div>

              <div className="flex flex-col items-center py-2">
                <div className="relative flex size-[7.25rem] items-center justify-center">
                  <svg className="size-full -rotate-90" viewBox="0 0 112 112" aria-hidden="true">
                    <circle
                      cx="56"
                      cy="56"
                      r={radius}
                      fill="none"
                      style={{ stroke: 'var(--gob-border-strong)' }}
                      strokeWidth="9"
                    />
                    <circle
                      cx="56"
                      cy="56"
                      r={radius}
                      fill="none"
                      stroke="url(#gobLandingGoldDonut)"
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      className="transition-all duration-500"
                    />
                    <defs>
                      <linearGradient id="gobLandingGoldDonut" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="var(--gob-gold-light)" />
                        <stop offset="100%" stopColor="var(--gob-gold)" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <span className="absolute text-2xl font-bold text-[var(--gob-text-primary)]">
                    {pct}%
                  </span>
                </div>
                <p className="mt-2 text-xs text-[var(--gob-text-secondary)]">
                  {session.completedStages} of {session.totalStages} stages completed
                </p>
              </div>

              <div className="mt-2 space-y-2.5 border-t border-[var(--gob-border)] pt-3">
                <ProgressStat
                  label="Not Started"
                  value={notStarted}
                  icon={<Circle className="size-3.5 text-[var(--gob-text-secondary)]" />}
                />
                <ProgressStat
                  label="In Progress"
                  value={bd.inProgress}
                  icon={<Circle className="size-3.5 fill-sky-400 text-sky-400" />}
                />
                <ProgressStat
                  label="Completed"
                  value={bd.completed}
                  icon={<CheckCircle2 className="size-3.5 text-emerald-400" />}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)]/95 p-4 shadow-lg">
              <div className="mb-1.5 flex items-center gap-2">
                <Headphones className="size-4 text-[var(--gob-gold)]" />
                <h3 className="text-sm font-bold text-[var(--gob-text-primary)]">Need Help?</h3>
              </div>
              <p className="text-xs leading-relaxed text-[var(--gob-text-secondary)]">
                If you have any questions during your onboarding, our team is here to assist you.
              </p>
              <a
                href={supportMailto}
                className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-[var(--gob-border-gold)] bg-transparent text-xs font-semibold text-[var(--gob-gold-light)] transition hover:bg-[var(--gob-gold-soft)]"
              >
                <Mail className="size-3.5" />
                Contact Support
              </a>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function ProgressStat({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="inline-flex items-center gap-2 text-[var(--gob-text-secondary)]">
        {icon}
        {label}
      </span>
      <span className="font-semibold text-[var(--gob-text-primary)]">{value}</span>
    </div>
  );
}

function JourneyStep({
  stage,
  index,
  showConnector,
}: {
  stage: GobPortalStageSummary;
  index: number;
  isLast: boolean;
  showConnector: boolean;
}) {
  const Icon = resolveStageIcon(stage.iconKey, stage.stageType);
  const isCurrent = index === 0;

  return (
    <li className="relative flex w-[7rem] shrink-0 flex-col items-center lg:w-auto lg:flex-1">
      {showConnector ? (
        <span
          aria-hidden="true"
          className="absolute top-[1.35rem] left-[calc(50%+1.45rem)] w-[calc(100%-1.25rem)] border-t border-dashed border-[var(--gob-border-strong)]"
        />
      ) : null}
      <span
        className={`relative z-[1] flex size-11 items-center justify-center rounded-full border-2 ${
          isCurrent
            ? 'border-[var(--gob-gold)] bg-[var(--gob-gold)] text-[#0b0b0c] shadow-[0_0_0_5px_rgba(212,175,55,0.16)]'
            : 'border-[var(--gob-border)] bg-[var(--gob-bg-primary)] text-[var(--gob-gold-light)]'
        }`}
      >
        <Icon className="size-4" />
      </span>
      <p
        className={`mt-2.5 max-w-[6.5rem] text-center text-[11px] leading-snug font-semibold ${
          isCurrent ? 'text-[var(--gob-gold-light)]' : 'text-[var(--gob-text-secondary)]'
        }`}
      >
        {stage.stageName}
      </p>
    </li>
  );
}
