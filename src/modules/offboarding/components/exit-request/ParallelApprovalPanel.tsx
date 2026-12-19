import { CheckCircle2, Clock3, CircleAlert, CircleDashed } from 'lucide-react';

import type { ParallelApprovalSummary } from '@/services/hrms/workspace';
import { cn } from '@/utils/cn';

import { exitGlass } from './exitGlass';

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

function StatusIcon({ status }: { status: string }) {
  if (status === 'Approved') return <CheckCircle2 className="size-5 text-emerald-400" aria-hidden />;
  if (status === 'Rejected') return <CircleAlert className="size-5 text-destructive" aria-hidden />;
  if (status === 'ConfigurationRequired') return <CircleDashed className="size-5 text-muted-foreground" aria-hidden />;
  return <Clock3 className="size-5 text-primary" aria-hidden />;
}

function statusLabel(status: string) {
  if (status === 'ReturnedForCorrection') return 'Returned';
  if (status === 'ConfigurationRequired') return 'Not Assigned';
  return status;
}

/** Parallel RM / Department Head / HR approval summary for My Exit Status. */
export function ParallelApprovalPanel({ summary }: { summary?: ParallelApprovalSummary | null }) {
  if (!summary?.slots?.length) {
    return (
      <section className={cn(exitGlass, 'space-y-3 p-5')}>
        <h2 className="text-base font-semibold">Approval Summary (Parallel)</h2>
        <p className="text-sm text-muted-foreground">Approval assignments will appear after submission.</p>
      </section>
    );
  }

  return (
    <section className={cn(exitGlass, 'space-y-4 p-5')}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">Approval Summary (Parallel)</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            All three approvals are independent and must complete before the exit request is approved.
          </p>
        </div>
        <span className="rounded-full border border-primary/30 bg-primary/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-primary">
          {summary.overallStatus === 'AwaitingApprovals' ? 'Awaiting Approvals' : summary.overallStatus}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {summary.slots.map((slot) => {
          const when = formatWhen(slot.decisionAt);
          return (
            <div
              key={slot.id}
              className="rounded-xl border border-white/10 bg-white/5 px-3 py-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{slot.roleLabel}</p>
                  <p className="mt-1 text-sm font-semibold">{slot.approverName || '—'}</p>
                </div>
                <StatusIcon status={slot.status} />
              </div>
              <p
                className={cn(
                  'mt-2 text-xs font-semibold uppercase tracking-wide',
                  slot.status === 'Approved' && 'text-emerald-400',
                  slot.status === 'Rejected' && 'text-destructive',
                  slot.status === 'Pending' && 'text-primary',
                  slot.status === 'ConfigurationRequired' && 'text-muted-foreground',
                )}
              >
                {statusLabel(slot.status)}
              </p>
              {when ? <p className="mt-1 text-[11px] text-muted-foreground">{when}</p> : null}
              {slot.remarks ? <p className="mt-2 text-xs text-muted-foreground">{slot.remarks}</p> : null}
            </div>
          );
        })}
      </div>

      <p className="rounded-lg border border-primary/20 bg-primary/10 px-3 py-2 text-sm text-primary">
        {summary.progressLabel}.{' '}
        {summary.approvedCount < summary.requiredCount
          ? 'Waiting for remaining approvals.'
          : 'All required approvals are complete.'}
      </p>
    </section>
  );
}
