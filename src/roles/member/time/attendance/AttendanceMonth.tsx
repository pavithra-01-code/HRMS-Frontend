import { format, isSameMonth } from 'date-fns';

import { cn } from '@/utils/cn';

import {
  KIND_LABEL,
  KIND_STYLE,
  durationOf,
  isRunning,
  lateBy,
  workedMinutes,
  type DayKind,
  type DayRecord,
} from './attendanceData';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface AttendanceMonthProps {
  month: Date;
  records: DayRecord[];
  now: Date;
  hiddenKinds: readonly DayKind[];
  showDeviations: boolean;
  onSelect: (record: DayRecord) => void;
}

/** Month at a glance: one cell per day with its status and hours. */
export function AttendanceMonth({
  month,
  records,
  now,
  hiddenKinds,
  showDeviations,
  onSelect,
}: AttendanceMonthProps) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="grid grid-cols-7 border-b bg-muted/40">
        {WEEKDAYS.map((day) => (
          <span
            key={day}
            className="px-2 py-2 text-center text-[11px] font-semibold tracking-wide text-muted-foreground uppercase"
          >
            {day}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {records.map((record) => {
          const inMonth = isSameMonth(record.date, month);
          const today = record.kind === 'today';
          const shown = !hiddenKinds.includes(record.kind);
          const worked = workedMinutes(record, now);
          const style = KIND_STYLE[record.kind];
          const label = today
            ? isRunning(record)
              ? 'Checked in'
              : 'Today'
            : (record.title ?? KIND_LABEL[record.kind]);
          return (
            <button
              key={record.date.toISOString()}
              type="button"
              onClick={() => onSelect(record)}
              aria-label={`${format(record.date, 'EEEE d MMMM')} · ${label}`}
              className={cn(
                'flex min-h-16 flex-col items-start gap-1 border-r border-b p-1.5 text-left transition-colors hover:bg-accent/40 sm:min-h-24 sm:p-2 [&:nth-child(7n)]:border-r-0',
                !inMonth && 'bg-muted/30 text-muted-foreground/60',
              )}
            >
              <span
                className={cn(
                  'flex size-6 items-center justify-center rounded-full text-xs font-semibold',
                  today && 'bg-primary text-primary-foreground',
                )}
              >
                {format(record.date, 'd')}
              </span>
              {inMonth && shown && record.kind !== 'upcoming' && (
                <>
                  <span
                    className={cn(
                      'hidden max-w-full truncate rounded px-1.5 py-0.5 text-[11px] font-medium sm:inline-block',
                      style.soft,
                    )}
                  >
                    {label}
                  </span>
                  <span className={cn('size-1.5 rounded-full sm:hidden', style.line)} aria-hidden />
                  {worked > 0 && (
                    <span className="hidden text-[11px] text-muted-foreground tabular-nums sm:block">
                      {durationOf(worked)} hrs
                      {showDeviations && lateBy(record) > 0 && (
                        <span className="ml-1 text-destructive">· late</span>
                      )}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
