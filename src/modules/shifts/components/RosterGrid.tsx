import { isWeekend } from 'date-fns';
import { Fragment } from 'react';

import { PersonCell } from '@/components/common/PersonCell';
import { TONE_STYLES } from '@/components/common/tones';
import { Card } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import { WEEKLY_OFF_CODE } from '../constants/shifts.constants';
import type { RosterRow, ShiftDefinition } from '../types/shifts.types';
import { requiresCover, type Coverage } from '../utils/coverage';
import { ShiftCell } from './ShiftCell';

interface RosterGridProps {
  days: readonly string[];
  shifts: readonly ShiftDefinition[];
  rows: readonly RosterRow[];
  coverage: Coverage;
  /** yyyy-MM-dd; earlier days are locked. */
  today: string;
  onAssign: (row: RosterRow, date: string, code: string) => void;
}

const STICKY = 'sticky left-0 z-10 bg-card';

function groupByDepartment(rows: readonly RosterRow[]) {
  const groups = new Map<string, RosterRow[]>();
  for (const row of rows)
    groups.set(row.departmentName, [...(groups.get(row.departmentName) ?? []), row]);
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
}

export function RosterGrid({ days, shifts, rows, coverage, today, onAssign }: RosterGridProps) {
  const format = useFormatters();
  const weekend = (day: string) => isWeekend(new Date(`${day}T00:00:00`));

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] border-collapse text-sm">
          <thead>
            <tr className="border-b">
              <th
                scope="col"
                className={cn(
                  STICKY,
                  'w-64 px-4 py-3 text-left text-[11px] font-medium tracking-wide text-muted-foreground uppercase',
                )}
              >
                Employee
              </th>
              {days.map((day) => (
                <th
                  key={day}
                  scope="col"
                  className={cn(
                    'px-1.5 py-2 text-center font-medium',
                    weekend(day) && 'bg-muted/40',
                    day === today && 'bg-primary/8',
                  )}
                >
                  <span
                    className={cn(
                      'block text-[11px] tracking-wide text-muted-foreground uppercase',
                      day === today && 'text-primary',
                    )}
                  >
                    {format.pattern(day, 'EEE')}
                  </span>
                  <span className={cn('text-base tabular-nums', day === today && 'text-primary')}>
                    {format.pattern(day, 'd')}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groupByDepartment(rows).map(([department, members]) => (
              <Fragment key={department}>
                <tr className="border-b bg-muted/50">
                  <th
                    scope="colgroup"
                    colSpan={days.length + 1}
                    className="px-4 py-2 text-left text-xs font-semibold"
                  >
                    <span className="sticky left-4">
                      {department}
                      <span className="ml-2 font-normal text-muted-foreground">
                        {members.length} people
                      </span>
                    </span>
                  </th>
                </tr>
                {members.map((row) => (
                  <tr key={row.employee.id} className="border-b last:border-b-0">
                    <th scope="row" className={cn(STICKY, 'px-4 py-2 text-left font-normal')}>
                      <PersonCell
                        size="sm"
                        name={row.employee.fullName}
                        avatarUrl={row.employee.avatarUrl}
                        subtitle={`${row.employee.code} · ${row.designation}`}
                      />
                    </th>
                    {days.map((day) => (
                      <td
                        key={day}
                        className={cn(
                          'px-1.5 py-1.5',
                          weekend(day) && 'bg-muted/40',
                          day === today && 'bg-primary/5',
                        )}
                      >
                        <ShiftCell
                          value={row.days[day] ?? WEEKLY_OFF_CODE}
                          shifts={shifts}
                          label={`${row.employee.fullName}, ${format.pattern(day, 'EEEE d MMMM')}`}
                          disabled={day < today}
                          onChange={(code) => onAssign(row, day, code)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
          <tfoot className="border-t-2">
            {shifts.map((shift) => (
              <tr key={shift.code} className="border-b last:border-b-0">
                <th scope="row" className={cn(STICKY, 'px-4 py-2.5 text-left font-normal')}>
                  <span className="flex items-center gap-2 text-[13px] font-medium">
                    <span
                      className={cn('size-2.5 rounded-full', TONE_STYLES[shift.tone].solid)}
                      aria-hidden
                    />
                    {shift.name} cover
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Minimum {shift.minStaff}
                    {shift.coverage === 'WEEKDAYS' ? ' on weekdays' : ' every day'}
                  </span>
                </th>
                {days.map((day) => {
                  const staffed = coverage[shift.code]?.[day] ?? 0;
                  const needed = requiresCover(shift, day);
                  const short = needed && staffed < shift.minStaff;
                  return (
                    <td
                      key={day}
                      className={cn(
                        'px-1.5 py-2.5 text-center tabular-nums',
                        weekend(day) && 'bg-muted/40',
                      )}
                    >
                      <span
                        className={cn(
                          'inline-flex min-w-12 justify-center rounded-md px-2 py-1 text-xs font-semibold',
                          short ? 'bg-destructive/12 text-destructive' : 'text-foreground',
                          !needed && 'font-normal text-muted-foreground',
                        )}
                        title={short ? `${shift.minStaff - staffed} short` : undefined}
                      >
                        {needed ? `${staffed}/${shift.minStaff}` : staffed}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tfoot>
        </table>
      </div>
    </Card>
  );
}
