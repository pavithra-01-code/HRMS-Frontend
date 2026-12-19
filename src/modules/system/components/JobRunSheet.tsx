import { CircleCheck, CircleX, Loader2, Play, RotateCcw, type LucideIcon } from 'lucide-react';
import { useState } from 'react';

import { DetailList } from '@/components/common/DetailList';
import { SheetSection, SideSheet } from '@/components/common/SideSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Button } from '@/components/ui/button';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';
import { formatTimeAgo } from '@/utils/date/formatDate';

import { JOB_STATUS_META, type JobStatus, type LogLevel } from '../constants/system.constants';
import type { BackgroundJob, JobRun } from '../types/system.types';
import { cronToWords, formatDuration, logLevelOf } from '../utils/systemHealth';

const RUN_ICONS: Record<JobStatus, { icon: LucideIcon; className: string }> = {
  SUCCESS: { icon: CircleCheck, className: 'text-success' },
  FAILED: { icon: CircleX, className: 'text-destructive' },
  RUNNING: { icon: Loader2, className: 'animate-spin text-info' },
  QUEUED: { icon: Loader2, className: 'text-muted-foreground' },
};

const LOG_LINE_CLASS: Record<LogLevel, string> = {
  INFO: 'text-muted-foreground',
  WARN: 'text-warning',
  ERROR: 'font-semibold text-destructive',
};

function RunLog({ run }: { run: JobRun }) {
  if (!run.log.length) {
    return <p className="text-[13px] text-muted-foreground">This run wrote no log lines.</p>;
  }
  return (
    <ol
      aria-label="Run log"
      className="max-h-72 overflow-auto rounded-lg border bg-muted/40 p-3 font-mono text-[11px] leading-relaxed"
    >
      {run.log.map((line, index) => (
        // Log lines can repeat verbatim, so their position is the identity.
        <li
          key={index}
          className={cn('break-words whitespace-pre-wrap', LOG_LINE_CLASS[logLevelOf(line)])}
        >
          {line}
        </li>
      ))}
    </ol>
  );
}

interface JobRunSheetProps {
  job: BackgroundJob | null;
  canManage: boolean;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onRun: (job: BackgroundJob) => void;
  onRetry: (job: BackgroundJob) => void;
}

export function JobRunSheet({
  job,
  canManage,
  pending,
  onOpenChange,
  onRun,
  onRetry,
}: JobRunSheetProps) {
  const format = useFormatters();
  const [selectedRunId, setSelectedRunId] = useState<string>();
  const runs = job?.runs ?? [];
  const latestFailure = runs.find((run) => run.status === 'FAILED');
  const selected =
    runs.find((run) => run.id === selectedRunId) ??
    (job?.status === 'FAILED' ? latestFailure : undefined) ??
    runs[0];
  const running = job?.status === 'RUNNING';
  const succeeded = runs.filter((run) => run.status === 'SUCCESS').length;

  return (
    <SideSheet
      open={job !== null}
      onOpenChange={(open) => {
        if (!open) setSelectedRunId(undefined);
        onOpenChange(open);
      }}
      width="lg"
      title={job?.name}
      description={job?.description}
      header={
        job && (
          <div className="flex flex-wrap gap-1.5">
            <StatusBadge
              tone={JOB_STATUS_META[job.status].tone}
              label={JOB_STATUS_META[job.status].label}
            />
            {job.paused && <StatusBadge tone="neutral" label="Schedule paused" dot={false} />}
          </div>
        )
      }
      footer={
        job &&
        canManage && (
          <>
            {job.status === 'FAILED' && (
              <Button variant="outline" disabled={pending} onClick={() => onRetry(job)}>
                <RotateCcw aria-hidden />
                Retry failed run
              </Button>
            )}
            <Button disabled={running || pending} onClick={() => onRun(job)}>
              {running || pending ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <Play aria-hidden />
              )}
              {running ? 'Running…' : 'Run now'}
            </Button>
          </>
        )
      }
    >
      {job && (
        <>
          {job.status === 'FAILED' && latestFailure && (
            <div
              role="alert"
              className="flex gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-[13px]"
            >
              <CircleX className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
              <div className="min-w-0 space-y-1">
                <p className="font-medium text-destructive">
                  Last run failed {formatTimeAgo(latestFailure.startedAt)}
                </p>
                <p className="text-muted-foreground">
                  {latestFailure.log.filter((line) => logLevelOf(line) === 'ERROR').at(-1) ??
                    'See the run log below for details.'}
                </p>
              </div>
            </div>
          )}

          <DetailList
            items={[
              { label: 'Schedule', value: `${cronToWords(job.cron)} (${job.cron})` },
              {
                label: 'Last run',
                value: running
                  ? `In progress, started ${formatTimeAgo(job.startedAt)}`
                  : job.lastRunAt &&
                    `${format.dateTime(job.lastRunAt)} · ${formatDuration(job.lastDurationSec ?? 0)}`,
              },
              {
                label: 'Next run',
                value: job.paused ? 'Paused' : job.nextRunAt && format.dateTime(job.nextRunAt),
              },
              {
                label: 'Success rate',
                value: runs.length
                  ? `${succeeded} of the last ${runs.length} runs succeeded`
                  : undefined,
              },
            ]}
          />

          <SheetSection title="Recent runs">
            {runs.length === 0 ? (
              <EmptyState title="No runs yet" description="Runs appear here once the job starts." />
            ) : (
              <ol className="divide-y rounded-xl border">
                {runs.map((run) => {
                  const { icon: Icon, className } = RUN_ICONS[run.status];
                  const active = run.id === selected?.id;
                  return (
                    <li key={run.id}>
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedRunId(run.id)}
                        className={cn(
                          'flex w-full items-start gap-3 p-3 text-left transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                          active && 'bg-muted/60',
                        )}
                      >
                        <Icon className={cn('mt-0.5 size-4 shrink-0', className)} aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13px]">
                            <span className="sr-only">{JOB_STATUS_META[run.status].label}: </span>
                            {format.dateTime(run.startedAt)}
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            {formatDuration(run.durationSec)} ·{' '}
                            {run.triggeredBy ? `Run by ${run.triggeredBy}` : 'Scheduled'}
                          </span>
                        </span>
                        <StatusBadge
                          tone={JOB_STATUS_META[run.status].tone}
                          label={JOB_STATUS_META[run.status].label}
                        />
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </SheetSection>

          {selected && (
            <SheetSection
              title={selected.status === 'FAILED' ? 'Error log' : 'Run log'}
              action={
                <span className="text-xs text-muted-foreground">
                  {format.dateTime(selected.startedAt)}
                </span>
              }
            >
              <RunLog run={selected} />
            </SheetSection>
          )}
        </>
      )}
    </SideSheet>
  );
}
