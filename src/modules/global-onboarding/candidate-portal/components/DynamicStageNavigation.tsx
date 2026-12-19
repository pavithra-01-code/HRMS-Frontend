import { AlertTriangle, Check, Lock } from 'lucide-react';

import type { GobPortalSession, GobPortalStageSummary } from '../../types/runtime.types';

interface DynamicStageNavigationProps {
  session: GobPortalSession;
  activeStageId: string | null;
  onSelectStage: (stage: GobPortalStageSummary) => void;
  /** Wider drawer presentation for small screens. */
  variant?: 'rail' | 'drawer';
}

type JourneyVisualStatus =
  | 'completed'
  | 'current'
  | 'underReview'
  | 'correction'
  | 'pending'
  | 'locked'
  | 'notApplicable';

function resolveJourneyStatus(
  stage: GobPortalStageSummary,
  isActive: boolean,
): JourneyVisualStatus {
  if (!stage.isApplicable || stage.stageStatus === 'NotApplicable') return 'notApplicable';
  if (stage.stageStatus === 'CorrectionRequired') return 'correction';
  if (stage.stageStatus === 'Completed' || stage.stageStatus === 'Approved') return 'completed';
  if (stage.stageStatus === 'Submitted' || stage.stageStatus === 'UnderReview') return 'underReview';
  if (isActive || stage.stageStatus === 'InProgress') return 'current';
  if (stage.isLocked) return 'locked';
  return 'pending';
}

function statusLabel(status: JourneyVisualStatus): string {
  switch (status) {
    case 'completed':
      return 'Completed';
    case 'current':
      return 'In Progress';
    case 'underReview':
      return 'Under Review';
    case 'correction':
      return 'Correction Required';
    case 'locked':
      return 'Locked';
    case 'notApplicable':
      return 'Not Applicable';
    default:
      return 'Pending';
  }
}

function nameClassForStatus(status: JourneyVisualStatus, isActive: boolean): string {
  if (isActive || status === 'current') return 'text-[var(--gob-gold-light)]';
  if (status === 'completed' || status === 'underReview') return 'text-[var(--gob-text-primary)]';
  if (status === 'correction') return 'text-red-300';
  if (status === 'locked' || status === 'notApplicable') return 'text-[var(--gob-text-muted)]';
  return 'text-[var(--gob-text-secondary)]';
}

/** Theme-accent dots: Black & Gold → gold; custom theme → whatever --gob-gold is set to. */
function dotClassForStatus(status: JourneyVisualStatus): string {
  switch (status) {
    case 'completed':
      return 'gob-journey-dot gob-journey-dot--done';
    case 'current':
      return 'gob-journey-dot gob-journey-dot--current gob-journey-pulse';
    case 'underReview':
      return 'gob-journey-dot gob-journey-dot--review';
    case 'correction':
      return 'gob-journey-dot gob-journey-dot--correction';
    case 'locked':
      return 'gob-journey-dot gob-journey-dot--locked';
    case 'notApplicable':
      return 'gob-journey-dot gob-journey-dot--na';
    default:
      return 'gob-journey-dot gob-journey-dot--pending';
  }
}

export function DynamicStageNavigation({
  session,
  activeStageId,
  onSelectStage,
  variant = 'rail',
}: DynamicStageNavigationProps) {
  const isDrawer = variant === 'drawer';
  const stages = session.stages;

  return (
    <aside
      aria-label="Your Onboarding Journey"
      className={
        isDrawer
          ? 'rounded-2xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-4 shadow-lg'
          : 'relative flex w-full flex-col rounded-2xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-3 py-4 shadow-lg'
      }
    >
      <div className={isDrawer ? 'mb-4 border-b border-[var(--gob-border)] pb-3' : 'mb-3 px-1'}>
        <h2
          className={
            isDrawer
              ? 'text-sm font-bold text-[var(--gob-text-primary)]'
              : 'text-[11px] font-semibold uppercase tracking-wide text-[var(--gob-text-muted)]'
          }
        >
          {isDrawer ? 'Your Onboarding Journey' : 'Journey'}
        </h2>
        {isDrawer ? (
          <p className="mt-0.5 text-[11px] text-[var(--gob-text-muted)]">
            {session.packName} v{session.packVersionNumber}.0
          </p>
        ) : (
          <p className="mt-1 text-[10px] leading-tight text-[var(--gob-gold-light)]">
            {session.completedStages}/{session.totalStages}
          </p>
        )}
      </div>

      <nav aria-label="Onboarding stages" className="relative w-full">
        <ol className="relative m-0 flex list-none flex-col gap-0 p-0">
          {stages.length > 1 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-[0.675rem] top-5 bottom-5 w-[3px] -translate-x-1/2 rounded-full bg-[var(--gob-gold)]/40"
            />
          )}

          {stages.map((stage, idx) => {
            const isActive = stage.stageId === activeStageId;
            const visual = resolveJourneyStatus(stage, isActive);
            const label = statusLabel(visual);
            const isNotApplicable = visual === 'notApplicable';

            return (
              <li key={stage.stageId} className="relative z-[1] flex w-full py-2">
                <button
                  type="button"
                  disabled={isNotApplicable}
                  aria-current={isActive ? 'step' : undefined}
                  aria-label={`Stage ${idx + 1}: ${stage.stageName}. Status: ${label}.${
                    stage.isLocked && stage.lockReason ? ` ${stage.lockReason}` : ''
                  }`}
                  title={stage.stageName}
                  onClick={() => {
                    if (isNotApplicable) return;
                    onSelectStage(stage);
                  }}
                  className={`group flex w-full items-center gap-2.5 rounded-lg text-left transition ${
                    isNotApplicable
                      ? 'cursor-not-allowed opacity-70'
                      : 'cursor-pointer hover:bg-white/[0.03]'
                  } ${isActive ? 'bg-[var(--gob-gold-soft)]/40' : ''}`}
                >
                  <span
                    className={`shrink-0 ${dotClassForStatus(visual)} ${
                      isNotApplicable ? '' : 'group-hover:scale-105'
                    }`}
                    aria-hidden="true"
                  >
                    {visual === 'completed' ? (
                      <Check className="size-3 stroke-[3]" />
                    ) : visual === 'correction' ? (
                      <AlertTriangle className="size-3" />
                    ) : visual === 'locked' ? (
                      <Lock className="size-2.5" />
                    ) : null}
                  </span>

                  <span className="min-w-0 flex-1 py-0.5">
                    <span
                      className={`block truncate text-[11px] font-semibold leading-snug tracking-wide ${nameClassForStatus(
                        visual,
                        isActive,
                      )}`}
                    >
                      {stage.stageName}
                    </span>
                    {isDrawer ? (
                      <span className="mt-0.5 block text-[10px] text-[var(--gob-text-muted)]">
                        {label}
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
    </aside>
  );
}
