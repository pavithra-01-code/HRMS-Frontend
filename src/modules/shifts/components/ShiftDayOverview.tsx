import { CalendarClock, Clock3 } from 'lucide-react';
import { useState } from 'react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import type { RosterRow, ShiftDefinition } from '../types/shifts.types';
import { requiresCover, type Coverage } from '../utils/coverage';
import { groupDay, shiftTiming } from '../utils/shiftDay';
import { ShiftIconChip } from './ShiftIconChip';
import { ShiftPeopleList } from './ShiftPeopleList';
import { ShiftTimeline } from './ShiftTimeline';
import { ShiftWidgets } from './ShiftWidgets';

interface ShiftDayOverviewProps {
  days: readonly string[];
  shifts: readonly ShiftDefinition[];
  /** People on screen, after search and department filters. */
  rows: readonly RosterRow[];
  /** Organisation-wide, so cover is judged against the full roster. */
  coverage: Coverage;
  today: string;
}

/** One day of the week at a glance: a card per shift, its people, and the day's timeline. */
export function ShiftDayOverview({ days, shifts, rows, coverage, today }: ShiftDayOverviewProps) {
  const format = useFormatters();
  const [day, setDay] = useState(() => (days.includes(today) ? today : (days[0] ?? today)));
  const [code, setCode] = useState(() => shifts[0]?.code);
  const groups = groupDay(rows, shifts, coverage, day);
  const group = groups.find((item) => item.code === code) ?? groups[0];
  const working = groups.reduce((sum, item) => sum + (item.shift ? item.people.length : 0), 0);
  const resting = groups.find((item) => !item.shift)?.people.length ?? 0;
  const short = (date: string) =>
    shifts.some(
      (shift) => requiresCover(shift, date) && (coverage[shift.code]?.[date] ?? 0) < shift.minStaff,
    );

  return (
    <>
      <Card className="gap-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarClock className="size-4 text-primary" aria-hidden />
            Shifts by day
          </CardTitle>
          <CardDescription>
            {format.pattern(day, 'EEEE, d MMM')} · {working} working · {resting} on weekly off
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Day of the week">
            {days.map((date) => {
              const active = date === day;
              const gap = short(date);
              return (
                <button
                  key={date}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDay(date)}
                  className={cn(
                    'relative flex h-12 flex-col items-center justify-center gap-0.5 rounded-lg border transition-colors',
                    active
                      ? 'border-transparent bg-brand-gradient text-primary-foreground'
                      : 'hover:bg-muted',
                    date === today && !active && 'border-primary/50',
                  )}
                >
                  <span className="text-sm leading-none font-semibold">
                    {format.pattern(date, 'd')}
                  </span>
                  <span
                    className={cn(
                      'text-[10px]',
                      active ? 'text-primary-foreground/80' : 'text-muted-foreground',
                    )}
                  >
                    {format.pattern(date, 'EEE')}
                  </span>
                  {gap && (
                    <>
                      <span
                        className="absolute top-1 right-1 size-1.5 rounded-full bg-destructive"
                        aria-hidden
                      />
                      <span className="sr-only">, coverage gap</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          <ShiftWidgets groups={groups} selected={group?.code ?? ''} onSelect={setCode} />

          {group && (
            <section className="space-y-3" aria-labelledby="shift-people-heading">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="shift-people-heading"
                  className="flex items-center gap-2 text-sm font-semibold"
                >
                  <ShiftIconChip shift={group.shift} size="sm" />
                  {group.shift ? `${group.name} shift` : group.name} ·{' '}
                  {format.pattern(day, 'EEE d MMM')}
                </h2>
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                  <Clock3 className="size-3.5" aria-hidden />
                  {group.shift ? shiftTiming(group.shift) : 'No shift timing'} ·{' '}
                  {group.people.length} {group.people.length === 1 ? 'employee' : 'employees'}
                </span>
              </div>
              <ShiftPeopleList key={`${day}-${group.code}`} group={group} day={day} />
            </section>
          )}
        </CardContent>
      </Card>

      <Card className="gap-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock3 className="size-4 text-primary" aria-hidden />
            Day timeline
          </CardTitle>
          <CardDescription>
            Who is on which shift through {format.pattern(day, 'EEEE, d MMM')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ShiftTimeline
            day={day}
            shifts={shifts}
            groups={groups}
            selected={group?.code ?? ''}
            onSelect={setCode}
          />
        </CardContent>
      </Card>
    </>
  );
}
