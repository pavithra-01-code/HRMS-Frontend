import { Coffee, Timer } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { breakKeys, breakManagementApi } from '@/services/hrms/breakManagement';
import { notify } from '@/services/notification/toast.service';

import { SectionCard } from '../components/SectionCard';

function format12(hhmm?: string | null) {
  if (!hhmm) return '—';
  const [h, m] = hhmm.split(':').map(Number);
  if (h === undefined || m === undefined || Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const date = new Date();
  date.setHours(h, m, 0, 0);
  return date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

function toneFor(status: string): 'success' | 'warning' | 'danger' | 'neutral' {
  const value = status.toLowerCase();
  if (value.includes('exceed')) return 'danger';
  if (value.includes('grace') || value.includes('incomplete')) return 'warning';
  if (value.includes('within') || value.includes('progress')) return 'success';
  return 'neutral';
}

export function BreakTrackingCard() {
  const queryClient = useQueryClient();
  const today = useQuery({
    queryKey: breakKeys.today,
    queryFn: () => breakManagementApi.today(),
    refetchInterval: 30_000,
  });
  const history = useQuery({
    queryKey: breakKeys.history(1),
    queryFn: () => breakManagementApi.history(1, 7),
  });

  const startMutation = useMutation({
    mutationFn: (configurationId: string) =>
      breakManagementApi.start({
        breakConfigurationId: configurationId,
        idempotencyKey: crypto.randomUUID(),
      }),
    onSuccess: () => {
      notify.success('Break started.');
      void queryClient.invalidateQueries({ queryKey: breakKeys.today });
      void queryClient.invalidateQueries({ queryKey: breakKeys.all });
    },
    onError: (error) => notify.error(getErrorMessage(error)),
  });

  const endMutation = useMutation({
    mutationFn: (breakLogId?: string | null) =>
      breakManagementApi.end({
        breakLogId: breakLogId ?? undefined,
        idempotencyKey: crypto.randomUUID(),
      }),
    onSuccess: () => {
      notify.success('Break ended.');
      void queryClient.invalidateQueries({ queryKey: breakKeys.today });
      void queryClient.invalidateQueries({ queryKey: breakKeys.all });
    },
    onError: (error) => notify.error(getErrorMessage(error)),
  });

  if (today.isLoading) return <LoadingState variant="rows" label="Loading breaks…" />;
  if (today.isError) {
    return (
      <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
        {getErrorMessage(today.error)}
      </p>
    );
  }
  if (!today.data) return null;

  const data = today.data;
  const busy = startMutation.isPending || endMutation.isPending;

  return (
    <div className="space-y-4">
      <SectionCard
        title="Today's Break Summary"
        description={data.shiftName ? `Shift: ${data.shiftName}` : 'Configured break schedule for your shift.'}
      >
        <div className="mb-4 flex flex-wrap gap-2">
          <StatusBadge label={data.overallStatus} tone={toneFor(data.overallStatus)} />
          <span className="rounded-lg border px-2.5 py-1 text-xs">
            Allowed {data.totalAllowedMinutes}m
          </span>
          <span className="rounded-lg border px-2.5 py-1 text-xs">
            Used {data.totalActualMinutes}m
          </span>
          <span className="rounded-lg border px-2.5 py-1 text-xs">
            Remaining {data.totalRemainingMinutes}m
          </span>
          <span className="rounded-lg border px-2.5 py-1 text-xs">
            Grace {data.totalGraceMinutes}m
          </span>
          {data.totalExcessMinutes > 0 ? (
            <span className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs text-amber-800">
              Excess {data.totalExcessMinutes}m
            </span>
          ) : null}
          {data.beyondGraceMinutes > 0 ? (
            <span className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-xs text-rose-700">
              Beyond grace {data.beyondGraceMinutes}m
            </span>
          ) : null}
        </div>

        {data.breaks.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No break schedule is configured for your shift yet. Ask HR to set Break Management.
          </p>
        ) : (
          <div className="space-y-3">
            {data.breaks.map((slot) => {
              const canEnd = Boolean(slot.activeLogId);
              return (
                <div
                  key={slot.configurationId}
                  className="flex flex-col gap-3 rounded-xl border bg-muted/20 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Coffee className="size-4 text-muted-foreground" aria-hidden />
                      <p className="font-medium">{slot.breakName}</p>
                      <StatusBadge label={slot.status} tone={toneFor(slot.status)} />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {format12(slot.scheduledStart)} – {format12(slot.scheduledEnd)} · Allowed{' '}
                      {slot.allowedMinutes} min
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Actual: {slot.actualMinutes} min
                      {slot.excessMinutes > 0 ? ` · Excess: ${slot.excessMinutes} min` : ''}
                      {slot.beyondGraceMinutes > 0
                        ? ` · Beyond grace: ${slot.beyondGraceMinutes} min`
                        : ''}
                      {slot.elapsedMinutes > 0 ? ` · Elapsed: ${slot.elapsedMinutes} min` : ''}
                      {slot.remainingMinutes >= 0 && slot.status === 'In Progress'
                        ? ` · Remaining: ${slot.remainingMinutes} min`
                        : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy || data.hasActiveBreak || Boolean(slot.activeLogId)}
                      onClick={() => startMutation.mutate(slot.configurationId)}
                    >
                      <Timer />
                      Start Break
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy || (!slot.activeLogId && !data.hasActiveBreak)}
                      onClick={() =>
                        endMutation.mutate(slot.activeLogId ?? data.activeBreakLogId)
                      }
                    >
                      End Break
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      <SectionCard title="Break history" description="Your recent daily break totals.">
        {history.isLoading ? (
          <LoadingState variant="rows" label="Loading history…" />
        ) : (history.data?.items?.length ?? 0) === 0 ? (
          <p className="text-sm text-muted-foreground">No break history yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[28rem] text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3 font-medium">Date</th>
                  <th className="py-2 pr-3 font-medium">Allowed</th>
                  <th className="py-2 pr-3 font-medium">Actual</th>
                  <th className="py-2 pr-3 font-medium">Excess</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {history.data?.items.map((row) => (
                  <tr key={row.date} className="border-t">
                    <td className="py-2 pr-3">{row.date.slice(0, 10)}</td>
                    <td className="py-2 pr-3">{row.totalAllowedMinutes}m</td>
                    <td className="py-2 pr-3">{row.totalActualMinutes}m</td>
                    <td className="py-2 pr-3">{row.excessMinutes}m</td>
                    <td className="py-2">
                      <StatusBadge label={row.status} tone={toneFor(row.status)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
