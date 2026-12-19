import { Moon, Pencil, Timer } from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/utils/cn';

import { ACTIVE_META } from '../constants/time.constants';
import type { Shift } from '../types/time.types';
import { crossesMidnight, formatDuration, netShiftMinutes, toMinutes } from '../utils/timeMasters';

const DAY_MINUTES = 24 * 60;
const RULER_HOURS = [0, 6, 12, 18, 24];

const percent = (minutes: number) => `${(minutes / DAY_MINUTES) * 100}%`;

/** Where a shift sits on a 24-hour track; overnight shifts wrap into two segments. */
function segmentsOf(shift: Shift) {
  const start = toMinutes(shift.start);
  const end = toMinutes(shift.end);
  if (Number.isNaN(start) || Number.isNaN(end)) return [];
  if (!crossesMidnight(shift.start, shift.end)) return [{ from: start, to: end }];
  return [
    { from: start, to: DAY_MINUTES },
    { from: 0, to: end },
  ];
}

function ShiftTrack({ shift }: { shift: Shift }) {
  return (
    <div
      className="relative h-2.5 w-full rounded-full bg-muted"
      role="img"
      aria-label={`${shift.start} to ${shift.end}`}
    >
      {segmentsOf(shift).map((segment) => (
        <span
          key={segment.from}
          className={cn(
            'absolute inset-y-0 rounded-full',
            TONE_STYLES[shift.tone].solid,
            !shift.active && 'opacity-40',
          )}
          style={{ left: percent(segment.from), width: percent(segment.to - segment.from) }}
        />
      ))}
    </div>
  );
}

interface ShiftsPanelProps {
  shifts: Shift[];
  canEdit: boolean;
  onEdit: (shift: Shift) => void;
}

export function ShiftsPanel({ shifts, canEdit, onEdit }: ShiftsPanelProps) {
  if (!shifts.length) {
    return (
      <EmptyState
        icon={Timer}
        title="No shifts yet"
        description="Add a general shift so attendance can be marked against it."
      />
    );
  }

  return (
    <Card>
      <CardContent className="space-y-1 p-0">
        <div className="hidden items-center gap-4 border-b px-4 py-2 text-[11px] text-muted-foreground md:flex">
          <span className="w-64 shrink-0">Shift</span>
          <div className="relative h-4 min-w-0 flex-1">
            {RULER_HOURS.map((hour) => (
              <span
                key={hour}
                className="absolute -translate-x-1/2 tabular-nums first:translate-x-0 last:-translate-x-full"
                style={{ left: percent(hour * 60) }}
              >
                {String(hour).padStart(2, '0')}:00
              </span>
            ))}
          </div>
          <span className="w-24 shrink-0 text-right">Net hours</span>
          <span className="w-9 shrink-0" />
        </div>
        <ul className="divide-y">
          {shifts.map((shift) => {
            const overnight = crossesMidnight(shift.start, shift.end);
            const net = netShiftMinutes(shift.start, shift.end, shift.breakMinutes);
            const status = ACTIVE_META[shift.active ? 'ACTIVE' : 'INACTIVE'];
            return (
              <li
                key={shift.id}
                className="flex flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:gap-4"
              >
                <div className="flex min-w-0 items-center gap-3 md:w-64 md:shrink-0">
                  <span
                    className={cn(
                      'flex h-9 min-w-9 shrink-0 items-center justify-center rounded-lg px-1.5 font-mono text-xs font-semibold',
                      TONE_STYLES[shift.tone].soft,
                    )}
                  >
                    {shift.code}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold">{shift.name}</p>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      <span className="tabular-nums">
                        {shift.start} – {shift.end}
                      </span>
                      {overnight && (
                        <Badge variant="outline" className="h-5 px-1.5 text-[10px]">
                          +1 day
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="ml-auto flex shrink-0 gap-1.5 md:hidden">
                    {!shift.active && <StatusBadge tone={status.tone} label={status.label} />}
                  </div>
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <ShiftTrack shift={shift} />
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>{formatDuration(shift.breakMinutes)} break</span>
                    {shift.nightAllowance && (
                      <span className="inline-flex items-center gap-1 text-violet">
                        <Moon className="size-3" aria-hidden />
                        Night allowance
                      </span>
                    )}
                    {!shift.active && (
                      <span className="hidden md:inline">
                        <StatusBadge tone={status.tone} label={status.label} />
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 md:contents">
                  <span className="text-[13px] font-semibold tabular-nums md:w-24 md:shrink-0 md:text-right">
                    {formatDuration(net)}
                  </span>
                  <span className="w-9 shrink-0">
                    {canEdit && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${shift.name}`}
                        onClick={() => onEdit(shift)}
                      >
                        <Pencil aria-hidden />
                      </Button>
                    )}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
