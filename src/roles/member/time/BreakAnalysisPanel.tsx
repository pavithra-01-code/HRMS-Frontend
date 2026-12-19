import { Coffee, Utensils } from 'lucide-react';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';

import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  attendanceApi,
  attendanceKeys,
  type UnscheduledBreakGap,
} from '@/services/hrms/attendance';
import { breakKeys, breakManagementApi } from '@/services/hrms/breakManagement';
import { cn } from '@/utils/cn';

import { formatAttendanceClock } from './attendance/formatAttendanceClock';

function toneFor(status: string): 'success' | 'warning' | 'danger' | 'neutral' {
  const value = status.toLowerCase();
  if (value.includes('exceed')) return 'danger';
  if (value.includes('grace') || value.includes('incomplete')) return 'warning';
  if (value.includes('within') || value.includes('progress')) return 'success';
  return 'neutral';
}

function breakIcon(name: string) {
  const value = name.toLowerCase();
  if (value.includes('lunch') || value.includes('meal')) return Utensils;
  return Coffee;
}

type BreakAnalysisPanelProps = {
  /** ISO date yyyy-MM-dd. Defaults to today via API when omitted. */
  date?: string;
};

/** Employee Break Analysis — scheduled calc stays separate from other (gap) breaks. */
export function BreakAnalysisPanel({ date }: BreakAnalysisPanelProps) {
  const [section, setSection] = useState('scheduled');
  const scheduled = useQuery({
    queryKey: date ? breakKeys.day(date) : breakKeys.today,
    queryFn: () => (date ? breakManagementApi.day(date) : breakManagementApi.today()),
  });
  const detail = useQuery({
    queryKey: attendanceKeys.dayDetail(date ?? 'today'),
    queryFn: () => attendanceApi.dayDetail(date ?? new Date().toISOString().slice(0, 10)),
    enabled: Boolean(date),
  });

  if (scheduled.isLoading || (date && detail.isLoading)) {
    return <LoadingState variant="rows" label="Loading break analysis…" />;
  }
  if (scheduled.isError) {
    return (
      <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
        {getErrorMessage(scheduled.error)}
      </p>
    );
  }
  if (!scheduled.data) return null;

  const data = scheduled.data;
  const otherBreaks: UnscheduledBreakGap[] = detail.data?.otherBreaks ?? [];
  const dayLabel = format(parseISO(data.attendanceDate.slice(0, 10)), 'EEE, d MMM yyyy');

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-semibold">
          {dayLabel}
          {data.shiftName ? ` · ${data.shiftName}` : ''}
        </p>
        {data.shiftWindow ? (
          <p className="text-xs text-muted-foreground">
            {formatAttendanceClock(data.shiftWindow.split('–')[0]?.trim())} –{' '}
            {formatAttendanceClock(data.shiftWindow.split('–')[1]?.trim())}
          </p>
        ) : null}
        <div className="mt-2">
          <StatusBadge label={data.overallStatus} tone={toneFor(data.overallStatus)} />
        </div>
      </div>

      <Tabs value={section} onValueChange={setSection}>
        <TabsList className="w-full">
          <TabsTrigger value="scheduled" className="flex-1">
            Scheduled Breaks
          </TabsTrigger>
          <TabsTrigger value="other" className="flex-1">
            Other Breaks
          </TabsTrigger>
        </TabsList>

        <TabsContent value="scheduled" className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { label: 'Allowed (Scheduled)', value: `${data.totalAllowedMinutes} min`, tone: 'text-emerald-600' },
              { label: 'Actual (Scheduled)', value: `${data.totalActualMinutes} min`, tone: 'text-sky-600' },
              { label: 'Grace', value: `${data.totalGraceMinutes} min`, tone: 'text-amber-600' },
              {
                label: 'Beyond Grace',
                value: `${data.beyondGraceMinutes} min`,
                tone: 'text-rose-600',
              },
            ].map((card) => (
              <div key={card.label} className="rounded-lg border px-3 py-2">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{card.label}</p>
                <p className={cn('mt-1 text-sm font-semibold tabular-nums', card.tone)}>{card.value}</p>
              </div>
            ))}
          </div>

          {data.breaks.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No break schedule is configured for your shift on this date.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full min-w-[36rem] text-left text-sm">
                <thead className="bg-muted/40 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">Break</th>
                    <th className="px-3 py-2 font-medium">Scheduled</th>
                    <th className="px-3 py-2 font-medium">Actual</th>
                    <th className="px-3 py-2 font-medium">Allowed</th>
                    <th className="px-3 py-2 font-medium">Excess</th>
                    <th className="px-3 py-2 font-medium">Beyond Grace</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.breaks.map((slot) => {
                    const Icon = breakIcon(slot.breakName);
                    return (
                      <tr key={slot.configurationId} className="border-t">
                        <td className="px-3 py-2 font-medium">
                          <span className="inline-flex items-center gap-2">
                            <Icon className="size-3.5 text-muted-foreground" aria-hidden />
                            {slot.breakName}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-muted-foreground">
                          {formatAttendanceClock(slot.scheduledStart)} –{' '}
                          {formatAttendanceClock(slot.scheduledEnd)}
                        </td>
                        <td className="px-3 py-2 tabular-nums">
                          {slot.actualStart || slot.actualEnd
                            ? `${formatAttendanceClock(slot.actualStart)} – ${formatAttendanceClock(slot.actualEnd)} (${slot.actualMinutes}m)`
                            : '—'}
                        </td>
                        <td className="px-3 py-2 tabular-nums">{slot.allowedMinutes} min</td>
                        <td
                          className={cn(
                            'px-3 py-2 tabular-nums',
                            slot.excessMinutes > 0 && 'text-destructive',
                          )}
                        >
                          {slot.excessMinutes} min
                        </td>
                        <td
                          className={cn(
                            'px-3 py-2 tabular-nums',
                            slot.beyondGraceMinutes > 0 && 'text-destructive',
                          )}
                        >
                          {slot.beyondGraceMinutes} min
                        </td>
                        <td className="px-3 py-2">
                          <StatusBadge label={slot.status} tone={toneFor(slot.status)} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {data.explanation ? (
            <p className="rounded-xl border border-primary/25 bg-primary/10 px-4 py-3 text-sm">
              {data.explanation}
            </p>
          ) : null}
        </TabsContent>

        <TabsContent value="other" className="mt-4 space-y-3">
          <div className="rounded-lg border px-3 py-2">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
              Other Breaks (Non-Scheduled)
            </p>
            <p className="mt-1 text-sm font-semibold tabular-nums">
              {detail.data?.otherBreakMinutes ?? otherBreaks.reduce((sum, row) => sum + row.unscheduledMinutes, 0)}{' '}
              min
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            Gaps outside scheduled break windows. Notes are optional explanations only — they do not
            change payable hours or scheduled excess.
          </p>
          {otherBreaks.length === 0 ? (
            <p className="text-sm text-muted-foreground">No unscheduled gaps recorded for this day.</p>
          ) : (
            <ul className="space-y-2">
              {otherBreaks.map((gap) => (
                <li key={gap.eventId} className="rounded-xl border px-3 py-2 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">
                      {formatAttendanceClock(gap.gapStart)} – {formatAttendanceClock(gap.gapEnd)}
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      {gap.unscheduledMinutes} min
                    </span>
                  </div>
                  {gap.note ? (
                    <p className="mt-1 text-muted-foreground">
                      <span className="font-medium text-foreground">{gap.note.label}: </span>
                      {gap.note.noteText}
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-muted-foreground">No note added</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
