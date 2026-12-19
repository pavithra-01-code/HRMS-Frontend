import { format } from 'date-fns';

import { cn } from '@/utils/cn';

import {
  AXIS_HOURS,
  KIND_LABEL,
  KIND_STYLE,
  axisPercent,
  clockOf,
  durationOf,
  firstIn,
  hourLabel,
  isRunning,
  lastOut,
  lateBy,
  minutesOf,
  shiftOf,
  stopwatchOf,
  workedMinutes,
  type DayRecord,
} from './attendanceData';

const COLUMNS = 'grid-cols-[88px_104px_minmax(0,1fr)_96px_104px]';

interface AttendanceTimelineProps {
  records: DayRecord[];
  now: Date;
  /** Draws the current-time line when today is in range. */
  showNow: boolean;
  showDeviations: boolean;
  onSelect: (record: DayRecord) => void;
}

function Segment({ from, to, className }: { from: number; to: number; className: string }) {
  const left = axisPercent(from);
  return (
    <span
      className={cn('absolute top-1/2 h-0.5 -translate-y-1/2 rounded-full', className)}
      style={{ left: `${left}%`, width: `${Math.max(0, axisPercent(to) - left)}%` }}
    />
  );
}

function Dot({ at, className }: { at: number; className: string }) {
  return (
    <span
      className={cn(
        'absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-card',
        className,
      )}
      style={{ left: `${axisPercent(at)}%` }}
    />
  );
}

function Track({ record, now }: { record: DayRecord; now: Date }) {
  const style = KIND_STYLE[record.kind];
  const shift = shiftOf(record);
  const nowMinutes = minutesOf(now);
  const punched = record.punches.length > 0;
  const start = firstIn(record);
  const end = lastOut(record);

  return (
    <span className="relative block h-6">
      <Dot at={shift.start - 30} className="size-1.5 border-0 bg-muted-foreground/30" />
      <Dot at={shift.end + 10} className="size-1.5 border-0 bg-muted-foreground/40" />

      {!punched && record.kind !== 'today' && (
        <>
          <Segment
            from={shift.start - 30}
            to={shift.end + 10}
            className={cn(style.line, 'opacity-70')}
          />
          <Dot at={shift.start - 30} className={cn('size-2 border-0', style.line)} />
          <Dot at={shift.end + 10} className={cn('size-2 border-0', style.line)} />
        </>
      )}

      {record.kind === 'today' && (
        <Segment
          from={punched && start !== undefined ? start : shift.start}
          to={shift.end}
          className="border-t border-dashed border-muted-foreground/40 bg-transparent"
        />
      )}

      {record.punches.map((punch, index) => {
        const out = punch.out ?? (record.kind === 'today' ? nowMinutes : punch.in);
        const previous = record.punches[index - 1];
        return (
          <span key={`${punch.in}-${index}`}>
            {previous?.out !== undefined && (
              <Segment
                from={previous.out}
                to={punch.in}
                className="border-t border-dashed border-muted-foreground/50 bg-transparent"
              />
            )}
            <Segment from={punch.in} to={out} className={style.line} />
            {index > 0 && <Dot at={punch.in} className="size-1.5 border-0 bg-primary/70" />}
            {punch.out !== undefined && index < record.punches.length - 1 && (
              <Dot at={punch.out} className="size-1.5 border-0 bg-primary/70" />
            )}
          </span>
        );
      })}
      {punched && start !== undefined && (
        <span
          className="pointer-events-none absolute top-1/2 z-[1] -translate-y-[1.15rem] text-[9px] font-semibold tracking-wide text-foreground/80 uppercase"
          style={{ left: `${axisPercent(start)}%` }}
        >
          IN {clockOf(start)}
        </span>
      )}
      {punched && (
        <span className="pointer-events-none absolute top-1/2 left-1/2 z-[1] -translate-x-1/2 -translate-y-1/2 rounded bg-card px-1 text-[9px] font-semibold tracking-wide text-foreground/70 uppercase">
          {isRunning(record)
            ? `${stopwatchOf(workedMinutes(record, now) * 60)} Hrs`
            : `${durationOf(workedMinutes(record, now))} Hrs`}
        </span>
      )}
      {punched && isRunning(record) && (
        <span
          className="pointer-events-none absolute top-1/2 z-[1] -translate-x-1/2 translate-y-[0.35rem] text-[9px] font-semibold tracking-wide text-primary uppercase"
          style={{ left: `${axisPercent(nowMinutes)}%` }}
        >
          OUT Running
        </span>
      )}
      {punched && !isRunning(record) && end !== undefined && (
        <span
          className="pointer-events-none absolute top-1/2 z-[1] -translate-x-full translate-y-[0.35rem] text-[9px] font-semibold tracking-wide text-foreground/80 uppercase"
          style={{ left: `${axisPercent(end)}%` }}
        >
          OUT {clockOf(end)}
        </span>
      )}

      {start !== undefined && <Dot at={start} className={style.dot} />}
      {isRunning(record) && <Dot at={nowMinutes} className={cn(style.dot, 'size-3')} />}
      {!isRunning(record) && end !== undefined && <Dot at={end} className={style.dot} />}

      {record.kind !== 'today' && record.kind !== 'upcoming' && (
        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded bg-card">
          <span
            className={cn(
              'block rounded border px-1.5 py-px text-[10px] font-semibold tracking-wide whitespace-nowrap uppercase',
              style.pill,
            )}
          >
            {record.title && record.kind === 'holiday' ? record.title : KIND_LABEL[record.kind]}
          </span>
        </span>
      )}
    </span>
  );
}

/** Week timeline: punches from live attendance, drawn on a 6 AM – 8 PM axis. */
export function AttendanceTimeline({
  records,
  now,
  showNow,
  showDeviations,
  onSelect,
}: AttendanceTimelineProps) {
  const nowAt = axisPercent(minutesOf(now));

  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <div className="min-w-[860px]">
        <div
          className={cn(
            'grid items-center border-b text-[11px] font-semibold tracking-wide text-muted-foreground uppercase',
            COLUMNS,
          )}
        >
          <span className="px-4 py-3">Time</span>
          <span className="px-2 py-3">First in</span>
          <span className="relative mx-6 h-10">
            {AXIS_HOURS.map((hour) => (
              <span
                key={hour}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-[10px] font-medium whitespace-nowrap normal-case"
                style={{ left: `${axisPercent(hour * 60)}%` }}
              >
                {hourLabel(hour)}
              </span>
            ))}
            {showNow && (
              <span
                className="absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap text-primary-foreground normal-case"
                style={{ left: `${nowAt}%` }}
              >
                {format(now, 'h:mm a')}
              </span>
            )}
          </span>
          <span className="border-l px-3 py-3 text-center">Last out</span>
          <span className="border-l px-3 py-3 text-center">Hrs worked</span>
        </div>

        <ul className="divide-y">
          {records.map((record) => {
            const today = record.kind === 'today';
            const late = lateBy(record);
            const start = firstIn(record);
            const end = lastOut(record);
            const worked = workedMinutes(record, now);
            const running = isRunning(record);
            return (
              <li key={record.date.toISOString()}>
                <button
                  type="button"
                  onClick={() => onSelect(record)}
                  aria-label={`${format(record.date, 'EEEE d MMMM')} · ${KIND_LABEL[record.kind]} · details`}
                  className={cn(
                    'grid w-full items-center text-left transition-colors hover:bg-accent/40 focus-visible:bg-accent/40 focus-visible:outline-none',
                    COLUMNS,
                  )}
                >
                  <span className="px-2 py-2">
                    <span
                      className={cn(
                        'block rounded-lg px-2 py-1.5',
                        today && 'border-l-[3px] border-primary bg-primary/10',
                      )}
                    >
                      <span
                        className={cn('block text-[13px] font-semibold', today && 'text-primary')}
                      >
                        {today ? 'Today' : format(record.date, 'EEE')}
                      </span>
                      <span className="block text-[11px] text-muted-foreground">
                        {format(record.date, 'dd MMM')}
                      </span>
                    </span>
                  </span>
                  <span className="px-2 py-2 text-[13px]">
                    {start === undefined ? (
                      <span className="text-muted-foreground">–</span>
                    ) : (
                      <>
                        <span className="block font-semibold tabular-nums">{clockOf(start)}</span>
                        {showDeviations && late > 0 && (
                          <span className="block text-[11px] text-muted-foreground">
                            Late by{' '}
                            <span className="text-destructive tabular-nums">
                              {durationOf(late)}
                            </span>
                          </span>
                        )}
                      </>
                    )}
                  </span>
                  <span className="relative mx-6 py-2">
                    {showNow && (
                      <span
                        className="absolute -inset-y-px z-0 w-0 border-l border-dashed border-primary"
                        style={{ left: `${nowAt}%` }}
                        aria-hidden
                      />
                    )}
                    <Track record={record} now={now} />
                  </span>
                  <span className="border-l px-3 py-3 text-center text-[13px]">
                    {running ? (
                      <>
                        <span className="block font-semibold text-primary uppercase">Running</span>
                        {showDeviations && record.earlyMinutes ? (
                          <span className="block text-[11px] text-muted-foreground">
                            Early by {durationOf(record.earlyMinutes)}
                          </span>
                        ) : null}
                      </>
                    ) : end !== undefined ? (
                      <>
                        <span className="block font-semibold tabular-nums">{clockOf(end)}</span>
                        {showDeviations && (record.earlyMinutes ?? 0) > 0 && (
                          <span className="block text-[11px] text-muted-foreground">
                            Early by{' '}
                            <span className="text-destructive tabular-nums">
                              {durationOf(record.earlyMinutes ?? 0)}
                            </span>
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-muted-foreground">–</span>
                    )}
                  </span>
                  <span className="border-l px-3 py-3 text-center text-[13px]">
                    <span
                      className={cn(
                        'block font-semibold tabular-nums',
                        worked === 0 && 'text-muted-foreground',
                      )}
                    >
                      {running ? stopwatchOf(worked * 60) : durationOf(worked)}
                    </span>
                    <span className="block text-[11px] text-muted-foreground">
                      {running ? 'Hrs' : 'Hrs worked'}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
          {records.length === 0 && (
            <li className="px-4 py-10 text-center text-sm text-muted-foreground">
              No days match the filter.
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
