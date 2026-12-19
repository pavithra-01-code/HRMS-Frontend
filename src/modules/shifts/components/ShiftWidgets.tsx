import { AvatarStack } from '@/components/common/AvatarStack';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { cn } from '@/utils/cn';

import type { DayShiftGroup } from '../types/shifts.types';
import { shiftTiming } from '../utils/shiftDay';
import { ShiftIconChip } from './ShiftIconChip';

interface ShiftWidgetsProps {
  groups: readonly DayShiftGroup[];
  selected: string;
  onSelect: (code: string) => void;
}

/** One card per shift type, plus the weekly off; picking one lists its people below. */
export function ShiftWidgets({ groups, selected, onSelect }: ShiftWidgetsProps) {
  return (
    <div
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      role="radiogroup"
      aria-label="Shift type"
    >
      {groups.map((group) => {
        const active = group.code === selected;
        const count = group.people.length;
        return (
          <button
            key={group.code}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onSelect(group.code)}
            className={cn(
              'relative flex min-w-0 flex-col gap-3 overflow-hidden rounded-xl border bg-card p-4 text-left shadow-sm transition hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              active && 'border-primary ring-1 ring-primary',
            )}
          >
            <span
              className={cn(
                'absolute inset-x-0 top-0 h-1',
                group.shift ? TONE_STYLES[group.shift.tone].solid : 'bg-muted-foreground/30',
              )}
              aria-hidden
            />
            <span className="flex items-start justify-between gap-2">
              <ShiftIconChip shift={group.shift} />
              <StatusBadge
                tone={group.status.tone}
                label={group.status.label}
                className="h-5 px-2 text-[11px]"
              />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-semibold">
                {group.shift ? `${group.name} shift` : group.name}
              </span>
              <span className="block truncate text-xs text-muted-foreground tabular-nums">
                {group.shift ? shiftTiming(group.shift) : 'No shift timing · rest day'}
              </span>
            </span>
            <span className="flex items-end justify-between gap-2">
              <span>
                <span className="block text-2xl leading-7 font-semibold tracking-tight tabular-nums">
                  {count}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {count === 1 ? 'employee' : 'employees'}
                  {group.shift && ` · min ${group.shift.minStaff}`}
                </span>
              </span>
              {count > 0 ? (
                <AvatarStack
                  people={group.people.map((row) => row.employee)}
                  max={4}
                  className="shrink-0"
                />
              ) : (
                <span className="text-xs text-muted-foreground">No one assigned</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
