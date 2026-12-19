import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Lock,
  MinusCircle,
  PlayCircle,
  Sparkles,
} from 'lucide-react';

import type { GobPortalSession } from '../../types/runtime.types';

interface OnboardingProgressRailProps {
  session: GobPortalSession;
  onJumpToStage?: (stageId: string) => void;
  /** When false, only the status progress donut + counts are shown (no Next Up / Recent Updates). */
  showExtras?: boolean;
}

export function OnboardingProgressRail({
  session,
  onJumpToStage,
  showExtras = true,
}: OnboardingProgressRailProps) {
  const pct = Math.max(0, Math.min(100, session.progressPercent ?? 0));
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  const bd = session.statusBreakdown ?? {
    completed: session.completedStages,
    inProgress: 0,
    pending: Math.max(0, session.totalStages - session.completedStages),
    correctionRequired: 0,
    locked: 0,
    notApplicable: 0,
  };

  const statRows = [
    {
      label: 'Completed',
      value: bd.completed,
      icon: CheckCircle2,
      color: 'text-emerald-400',
    },
    {
      label: 'In Progress',
      value: bd.inProgress,
      icon: Clock,
      color: 'text-[var(--gob-gold-light)]',
    },
    ...(bd.correctionRequired > 0
      ? [
          {
            label: 'Correction Required',
            value: bd.correctionRequired,
            icon: AlertTriangle,
            color: 'text-amber-400',
          },
        ]
      : []),
    {
      label: 'Pending',
      value: bd.pending,
      icon: Circle,
      color: 'text-[var(--gob-text-secondary)]',
    },
    {
      label: 'Locked',
      value: bd.locked,
      icon: Lock,
      color: 'text-[var(--gob-text-muted)]',
    },
    ...(bd.notApplicable > 0
      ? [
          {
            label: 'Not Applicable',
            value: bd.notApplicable,
            icon: MinusCircle,
            color: 'text-[var(--gob-text-muted)]',
          },
        ]
      : []),
  ];

  return (
    <aside aria-label="Onboarding progress" className="space-y-4">
      <div className="rounded-2xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-4 shadow-lg">
        <div className="mb-3 flex items-center gap-2">
          <Clock className="size-4 text-[var(--gob-gold)]" />
          <h3 className="text-sm font-bold text-[var(--gob-text-primary)]">Onboarding Progress</h3>
        </div>

        <div className="flex flex-col items-center py-2">
          <div className="relative flex size-28 items-center justify-center">
            <svg className="size-full -rotate-90" viewBox="0 0 112 112" aria-hidden="true">
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                style={{ stroke: 'var(--gob-border-strong)' }}
                strokeWidth="10"
              />
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke="url(#gobGoldDonut)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500"
              />
              <defs>
                <linearGradient id="gobGoldDonut" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="var(--gob-gold-light)" />
                  <stop offset="100%" stopColor="var(--gob-gold)" />
                </linearGradient>
              </defs>
            </svg>
            <span className="absolute text-xl font-bold text-[var(--gob-text-primary)]">
              {pct}%
            </span>
          </div>
          <p className="mt-2 text-xs text-[var(--gob-text-secondary)]">
            {session.completedStages} of {session.totalStages} applicable stages completed
          </p>
        </div>

        <div className="mt-3 space-y-2 border-t border-[var(--gob-border)] pt-3">
          {statRows.map((row) => {
            const Icon = row.icon;
            return (
              <div key={row.label} className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 text-[var(--gob-text-secondary)]">
                  <Icon className={`size-3.5 ${row.color}`} />
                  {row.label}
                </span>
                <span className="font-semibold text-[var(--gob-text-primary)]">{row.value}</span>
              </div>
            );
          })}
        </div>

        {session.hasFinalSubmitted ? (
          <div className="mt-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-100">
            <div className="flex items-center gap-1.5 font-semibold text-emerald-300">
              <Sparkles className="size-3.5" />
              All stages submitted
            </div>
            <p className="mt-1 text-[11px] text-emerald-100/80">
              Your onboarding package is with HR for review.
            </p>
          </div>
        ) : null}
      </div>

      {showExtras && (
        <>
          <div className="rounded-2xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-4 shadow-lg">
            <div className="mb-2.5 flex items-center gap-2">
              <PlayCircle className="size-4 text-[var(--gob-gold)]" />
              <h3 className="text-sm font-bold text-[var(--gob-text-primary)]">Next Up</h3>
            </div>

            {session.nextStageId && session.nextStageName ? (
              <button
                type="button"
                onClick={() => onJumpToStage?.(session.nextStageId!)}
                className="group flex w-full items-start justify-between gap-2 rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-3 text-left transition hover:border-[var(--gob-border-gold)]"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[var(--gob-text-primary)] group-hover:text-[var(--gob-gold-light)]">
                    {session.nextStageName}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[11px] text-[var(--gob-text-muted)]">
                    {session.nextStageDescription || 'Continue to the next stage in your journey.'}
                  </p>
                </div>
                <ArrowRight className="mt-0.5 size-4 shrink-0 text-[var(--gob-gold)] transition group-hover:translate-x-0.5" />
              </button>
            ) : (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-300">
                  <Sparkles className="size-3.5" /> All stages ready!
                </div>
                <p className="mt-1 text-[11px] text-emerald-100/80">
                  {session.canFinalSubmit
                    ? 'Review and complete your final onboarding submission.'
                    : 'Your submitted stages are under HR review.'}
                </p>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-4 shadow-lg">
            <div className="mb-3 flex items-center gap-2">
              <Clock className="size-4 text-[var(--gob-gold)]" />
              <h3 className="text-sm font-bold text-[var(--gob-text-primary)]">Recent Updates</h3>
            </div>

            {session.recentUpdates.length === 0 ? (
              <p className="text-xs text-[var(--gob-text-muted)]">
                Updates will appear here as you save and submit stages.
              </p>
            ) : (
              <div className="space-y-3">
                {session.recentUpdates.slice(0, 4).map((item, idx) => {
                  const isDone = item.status === 'Completed' || item.status === 'Approved';
                  const isWarn = item.status === 'CorrectionRequired';
                  return (
                    <div key={`${item.timestampUtc}-${idx}`} className="flex items-start gap-2.5">
                      {isDone ? (
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                      ) : isWarn ? (
                        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-400" />
                      ) : (
                        <Circle className="mt-0.5 size-4 shrink-0 text-[var(--gob-gold)]" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[var(--gob-text-primary)]">
                          {item.stageName}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--gob-text-secondary)]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[10px] text-[var(--gob-text-muted)]">
                          {new Date(item.timestampUtc).toLocaleDateString('en-GB', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}{' '}
                          ·{' '}
                          {new Date(item.timestampUtc).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </aside>
  );
}
