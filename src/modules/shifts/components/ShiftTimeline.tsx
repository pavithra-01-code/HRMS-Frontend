import { Users } from 'lucide-react';

import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { TONE_STYLES } from '@/components/common/tones';
import { cn } from '@/utils/cn';

import { TIMELINE_HOUR_PX } from '../constants/shifts.constants';
import type { DayShiftGroup, ShiftDefinition } from '../types/shifts.types';
import { clockLabel, minutesIntoDay, shiftSpan, shiftTiming, timelineHours } from '../utils/shiftDay';
import { ShiftIconChip } from './ShiftIconChip';

interface ShiftTimelineProps {
  day: string;
  shifts: readonly ShiftDefinition[];
  groups: readonly DayShiftGroup[];
  selected: string;
  onSelect: (code: string) => void;
}

const MINUTES_PER_HOUR = 60;
/** Space a block keeps for its heading before listing people. */
const BLOCK_HEADER_PX = 100;
const PERSON_ROW_PX = 32;

const toPx = (minutes: number) => (minutes / MINUTES_PER_HOUR) * TIMELINE_HOUR_PX;

/** The day hour by hour: time labels down the left, each shift a block across its hours. */
export function ShiftTimeline({ day, shifts, groups, selected, onSelect }: ShiftTimelineProps) {
  const hours = timelineHours(shifts);
  const first = hours[0] ?? 0;
  const height = toPx((hours.length - 1) * MINUTES_PER_HOUR);
  const now = minutesIntoDay(day);
  const nowInRange = now !== undefined && now >= first && toPx(now - first) <= height;
  const lanes = groups.filter((group) => group.shift);

  if (hours.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">No shifts defined.</p>;
  }

  return (
    <div className="grid grid-cols-[4.75rem_minmax(0,1fr)] py-2">
      <ol className="relative" style={{ height }} aria-label="Hours">
        {hours.map((minutes) => (
          <li
            key={minutes}
            className="absolute right-3 -translate-y-1/2 text-[11px] whitespace-nowrap text-muted-foreground tabular-nums"
            style={{ top: toPx(minutes - first) }}
          >
            {clockLabel(minutes)}
          </li>
        ))}
      </ol>

      <div className="relative" style={{ height }}>
        {hours.map((minutes) => (
          <span
            key={minutes}
            className="absolute inset-x-0 border-t border-dashed border-border"
            style={{ top: toPx(minutes - first) }}
            aria-hidden
          />
        ))}

        <ul
          className="absolute inset-0 grid gap-2"
          style={{ gridTemplateColumns: `repeat(${lanes.length}, minmax(0, 1fr))` }}
        >
          {lanes.map((group) => {
            if (!group.shift) return null;
            const span = shiftSpan(group.shift);
            const blockHeight = toPx(span.end - span.start);
            const fits = Math.max(0, Math.floor((blockHeight - BLOCK_HEADER_PX) / PERSON_ROW_PX));
            const listed = group.people.length > fits ? Math.max(0, fits - 1) : fits;
            const hidden = group.people.length - listed;
            const active = group.code === selected;
            return (
              <li key={group.code} className="relative">
                <button
                  type="button"
                  aria-pressed={active}
                  aria-label={`${group.name} shift, ${shiftTiming(group.shift)}, ${group.people.length} employees`}
                  onClick={() => onSelect(group.code)}
                  className={cn(
                    'absolute inset-x-0 flex flex-col overflow-hidden rounded-lg border border-transparent py-2 pr-2 pl-3 text-left transition hover:ring-2 hover:ring-ring/30 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    TONE_STYLES[group.shift.tone].soft,
                    active && 'border-current',
                  )}
                  style={{ top: toPx(span.start - first), height: blockHeight }}
                >
                  <span
                    className={cn(
                      'absolute inset-y-0 left-0 w-1',
                      TONE_STYLES[group.shift.tone].solid,
                    )}
                    aria-hidden
                  />
                  <span className="flex min-w-0 items-center gap-1.5">
                    <ShiftIconChip
                      shift={group.shift}
                      size="sm"
                      className="hidden bg-card/70 sm:flex"
                    />
                    <span className="truncate text-xs font-semibold">{group.name}</span>
                  </span>
                  <span className="mt-1 flex flex-wrap gap-x-1 text-[11px] text-foreground/70 tabular-nums">
                    <span>{clockLabel(span.start)}</span>
                    <span>– {clockLabel(span.end)}</span>
                  </span>
                  <span className="flex items-center gap-1 text-[11px] font-medium text-foreground">
                    <Users className="size-3 shrink-0" aria-hidden />
                    {group.people.length}
                    <span className="hidden sm:inline">
                      {group.people.length === 1 ? 'employee' : 'employees'}
                    </span>
                  </span>
                  <span className="mt-1.5 flex min-w-0 flex-col gap-1" aria-hidden>
                    {group.people.slice(0, listed).map((row) => (
                      <span
                        key={row.employee.id}
                        className="flex h-7 min-w-0 items-center gap-1.5 text-[11px] text-foreground"
                      >
                        <PreviewableEmployeeAvatar
                          name={row.employee.fullName}
                          src={row.employee.avatarUrl}
                          size="sm"
                          className="ring-2 ring-card"
                          employee={row.employee}
                        />
                        <span className="hidden truncate sm:inline">{row.employee.fullName}</span>
                      </span>
                    ))}
                    {hidden > 0 && listed > 0 && (
                      <span className="text-[11px] font-medium text-foreground/70">
                        +{hidden} more
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {nowInRange && (
          <span
            className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-destructive"
            style={{ top: toPx(now - first) }}
          >
            <span className="absolute -top-[5px] -left-1 size-2 rounded-full bg-destructive" />
            <span className="sr-only">Now</span>
          </span>
        )}
      </div>
    </div>
  );
}
