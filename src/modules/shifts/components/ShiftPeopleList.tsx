import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';

import { SHIFT_PEOPLE_BATCH } from '../constants/shifts.constants';
import type { DayShiftGroup } from '../types/shifts.types';
import { rosterStatus, shiftTiming } from '../utils/shiftDay';

interface ShiftPeopleListProps {
  group: DayShiftGroup;
  day: string;
}

const COLUMNS =
  '@2xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,1.4fr)_9rem] @2xl:items-center';
/** Below the column layout, details sit under the name, lined up with it past the avatar. */
const DETAIL_CELL = 'col-span-2 min-w-0 pl-12 @2xl:col-span-1 @2xl:pl-0';

/** Everyone on the selected shift that day, presented as in the employee directory. */
export function ShiftPeopleList({ group, day }: ShiftPeopleListProps) {
  const [visible, setVisible] = useState(SHIFT_PEOPLE_BATCH);
  const { people, shift } = group;
  const remaining = people.length - visible;
  const status = rosterStatus(shift, day);

  if (people.length === 0) {
    return (
      <p className="rounded-lg border border-dashed py-6 text-center text-sm text-muted-foreground">
        {shift ? `No one is on the ${group.name} shift this day.` : 'No one has a weekly off this day.'}
      </p>
    );
  }

  return (
    <div className="@container space-y-3">
      <div className="overflow-hidden rounded-lg border">
        <div
          className={cn(
            'hidden gap-3 border-b bg-muted/40 px-4 py-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase @2xl:grid',
            COLUMNS,
          )}
          aria-hidden
        >
          <span>Employee</span>
          <span>Designation</span>
          <span>Shift timing</span>
          <span>Status</span>
        </div>
        <ul className="divide-y">
          {people.slice(0, visible).map((row) => (
            <li
              key={row.employee.id}
              className={cn(
                'grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 px-4 py-3',
                COLUMNS,
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                <PreviewableEmployeeAvatar
                  name={row.employee.fullName}
                  src={row.employee.avatarUrl}
                  employee={row.employee}
                />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold">{row.employee.fullName}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{row.employee.code}</p>
                </div>
              </div>
              <div className={DETAIL_CELL}>
                <p className="truncate text-[13px]">{row.designation}</p>
                <p className="truncate text-[11px] text-muted-foreground">{row.departmentName}</p>
              </div>
              <div className={cn(DETAIL_CELL, 'flex flex-wrap items-center gap-x-2 gap-y-1')}>
                <span
                  className={cn(
                    'rounded-md px-1.5 py-0.5 text-[11px] font-medium',
                    shift ? TONE_STYLES[shift.tone].soft : 'bg-muted text-muted-foreground',
                  )}
                >
                  {group.name}
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {shift ? shiftTiming(shift) : 'Not working'}
                </span>
              </div>
              <div className="col-start-2 row-start-1 self-center @2xl:col-start-auto @2xl:row-start-auto">
                <StatusBadge tone={status.tone} label={status.label} />
              </div>
            </li>
          ))}
        </ul>
      </div>
      {people.length > SHIFT_PEOPLE_BATCH && (
        <div className="flex flex-col items-center gap-1">
          {remaining > 0 ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setVisible((count) => count + SHIFT_PEOPLE_BATCH)}
            >
              <ChevronDown />
              Show more
            </Button>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setVisible(SHIFT_PEOPLE_BATCH)}>
              <ChevronUp />
              Show less
            </Button>
          )}
          <p className="text-[11px] text-muted-foreground" aria-live="polite">
            Showing {Math.min(visible, people.length)} of {people.length} employees
          </p>
        </div>
      )}
    </div>
  );
}
