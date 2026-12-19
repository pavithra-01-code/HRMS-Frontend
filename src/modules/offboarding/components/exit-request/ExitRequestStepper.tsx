import { CheckCircle2, Clock3, FileText, ListChecks } from 'lucide-react';

import type { ExitHistory, ParallelApprovalSummary } from '@/services/hrms/workspace';
import { cn } from '@/utils/cn';

import { exitGlass } from './exitGlass';
import {
  EXIT_REQUEST_STEPS,
  exitRequestStepHint,
  exitRequestStepIndex,
} from './exitRequestSteps';

function statusBadgeLabel(status?: string | null) {
  const value = (status ?? '').trim();
  if (!value || value === 'Draft') return 'Draft';
  if (value === 'ClarificationRequested') return 'Correction Required';
  if (value === 'Rejected') return 'Rejected';
  if (value === 'Withdrawn' || value === 'Cancelled') return value;
  if (
    value === 'PendingManagerReview' ||
    value === 'Submitted' ||
    value === 'PendingHrApproval' ||
    value === 'AwaitingApprovals'
  ) {
    return 'Awaiting Approvals';
  }
  if (value === 'ApproverConfigurationRequired') return 'Config Required';
  if (value === 'Completed') return 'Completed';
  if (
    value === 'Approved' ||
    value === 'NoticePeriod' ||
    value === 'ExitInProgress' ||
    value === 'SettlementInProgress' ||
    value === 'DocumentsReady' ||
    value === 'OnHold'
  ) {
    return 'In Progress';
  }
  return value;
}

function formatWhen(iso?: string | null) {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return null;
  }
}

export function ExitRequestStepper({
  status,
  history,
  nextAction,
  confirmedLwd,
  helpEmail,
  helpPhone,
  parallelApprovals,
}: {
  status?: string | null;
  history?: ExitHistory[];
  nextAction?: string | null;
  reportingManagerName?: string | null;
  hasSecondaryManager?: boolean;
  confirmedLwd?: string | null;
  helpEmail?: string | null;
  helpPhone?: string | null;
  parallelApprovals?: ParallelApprovalSummary | null;
}) {
  const lastAction = history?.length ? history[history.length - 1]?.action : null;
  const current = exitRequestStepIndex(status, lastAction);
  const badge = statusBadgeLabel(status);
  const submittedAt = history?.find((h) => /submit/i.test(h.action))?.createdDate;
  const progress = parallelApprovals?.progressLabel;

  return (
    <div className="space-y-4">
      <aside className={cn(exitGlass, 'p-5')}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-primary">
              <FileText className="size-4" aria-hidden />
            </span>
            <h2 className="text-base font-semibold tracking-tight">Request Status</h2>
          </div>
          <span
            className={cn(
              'rounded-md border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide',
              badge === 'Draft' || badge === 'Rejected'
                ? 'border-white/10 bg-white/5 text-muted-foreground'
                : 'border-primary/30 bg-primary/15 text-primary',
            )}
          >
            {badge}
          </span>
        </div>

        <ol className="relative mt-6 space-y-0">
          {EXIT_REQUEST_STEPS.map((step, index) => {
            const active = index === current;
            const hint = exitRequestStepHint(index, current, status, progress);
            const done = hint === 'Completed';
            const isLast = index === EXIT_REQUEST_STEPS.length - 1;

            return (
              <li key={step.key} className="relative flex gap-3 pb-5 last:pb-0">
                {!isLast ? (
                  <span
                    aria-hidden
                    className={cn(
                      'absolute left-[15px] top-8 h-[calc(100%-1.25rem)] w-px',
                      done || active ? 'bg-primary/45' : 'bg-white/15',
                    )}
                  />
                ) : null}
                <span
                  className={cn(
                    'relative z-[1] flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                    done
                      ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                      : active
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-white/15 bg-white/5 text-muted-foreground',
                  )}
                >
                  {done ? '✓' : index + 1}
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-foreground">{step.label}</p>
                    {active ? (
                      <span className="rounded border border-primary/30 bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                        In Progress
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
                  {index === 0 && submittedAt ? (
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{formatWhen(submittedAt)}</p>
                  ) : null}
                  {index === 1 && parallelApprovals?.slots?.length ? (
                    <ul className="mt-2 space-y-1.5">
                      {parallelApprovals.slots.map((slot) => (
                        <li key={slot.id} className="flex items-center gap-2 text-[11px] text-muted-foreground">
                          {slot.status === 'Approved' ? (
                            <CheckCircle2 className="size-3.5 text-emerald-400" aria-hidden />
                          ) : (
                            <Clock3 className="size-3.5 text-primary" aria-hidden />
                          )}
                          <span>
                            {slot.roleLabel}: {slot.approverName || '—'} — {slot.status}
                          </span>
                        </li>
                      ))}
                      <li className="text-[11px] font-medium text-primary">{progress}</li>
                    </ul>
                  ) : null}
                  {index === 3 && confirmedLwd ? (
                    <p className="mt-0.5 text-[11px] text-muted-foreground">Confirmed LWD: {confirmedLwd}</p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </aside>

      <aside className={cn(exitGlass, 'p-4')}>
        <div className="flex items-center gap-2">
          <ListChecks className="size-4 text-primary" aria-hidden />
          <h3 className="text-sm font-semibold">Next Action</h3>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {nextAction?.trim() || 'Complete and submit your resignation request.'}
        </p>
      </aside>
    </div>
  );
}
