import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { useEssDailyBoard } from '@/modules/ess/hooks/useEssAttendance';
import { format12, isoDate, minutesLabel } from '@/modules/ess/utils/dates';
import { cn } from '@/utils/cn';

import { SectionCard } from '../components/SectionCard';

import {
  attendanceKindOf,
  attendanceStatusLabel,
  CALENDAR_LEGEND,
  calendarCells,
  type AttendanceKind,
} from './memberDashboard.utils';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const CELL: Record<AttendanceKind, string> = {
  present: 'bg-success/12 text-success',
  halfday: 'bg-warning/15 text-warning',
  absent: 'bg-destructive/12 text-destructive',
  holiday: 'bg-info/12 text-info',
  leave: 'bg-violet/12 text-violet',
  wfh: 'bg-success/12 text-success',
  weekoff: 'bg-muted text-muted-foreground',
  unmarked: 'text-foreground',
};

export function MemberAttendanceCalendarCard({
  onOpen,
}: {
  onOpen?: (focus?: string) => void;
}) {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const board = useEssDailyBoard(cursor);
  const [selected, setSelected] = useState<string | null>(isoDate(new Date()));
  const days = board.data?.days ?? [];
  const cells = useMemo(() => calendarCells(cursor.getFullYear(), cursor.getMonth()), [cursor]);
  const selectedDay = days.find((day) => day.date.slice(0, 10) === selected);

  return (
    <SectionCard
      title="Attendance calendar"
      onOpen={onOpen ? () => onOpen() : undefined}
      action={
        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-8"
            aria-label="Previous month"
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <span className="min-w-28 text-center text-sm font-semibold">
            {cursor.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
          </span>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-8"
            aria-label="Next month"
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
        {WEEKDAYS.map((day) => (
          <span key={day} className="py-1">
            {day}
          </span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((cell, index) => {
          if (!cell) return <span key={`pad-${index}`} className="h-9" />;
          const day = days.find((row) => row.date.slice(0, 10) === cell.iso);
          const kind = attendanceKindOf(day);
          const active = selected === cell.iso;
          const isToday = day?.isToday;
          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => setSelected(cell.iso)}
              className={cn(
                'flex h-9 flex-col items-center justify-center rounded-md text-xs font-semibold tabular-nums transition-colors',
                !active && CELL[kind],
                active && 'bg-primary text-primary-foreground shadow-sm',
                isToday && !active && 'ring-1 ring-primary/50',
              )}
              aria-label={`${cell.iso} ${attendanceStatusLabel(day)}`}
            >
              {cell.day}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
        {CALENDAR_LEGEND.map((item) => (
          <span key={item.kind} className="inline-flex items-center gap-1.5">
            <i className={cn('size-2 rounded-full', item.className)} />
            {item.label}
          </span>
        ))}
      </div>
      <div className="mt-3 rounded-xl bg-muted/50 px-3.5 py-2.5 text-[13px]" role="status">
        {selectedDay ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium">{attendanceStatusLabel(selectedDay)}</span>
            <span className="tabular-nums text-muted-foreground">
              In {format12(selectedDay.checkIn)} · Out {format12(selectedDay.checkOut)} ·{' '}
              {minutesLabel(selectedDay.workedMinutes)}
            </span>
          </div>
        ) : (
          <span className="text-muted-foreground">
            {selected ? 'No attendance recorded for this day.' : 'Select a day to see check-in details.'}
          </span>
        )}
      </div>
    </SectionCard>
  );
}
