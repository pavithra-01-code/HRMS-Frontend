import { addMonths, format, startOfMonth, subMonths } from 'date-fns';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { exportTable } from '@/roles/common/demoExport';
import { cn } from '@/utils/cn';

import { ManagerScreen } from '../components/ManagerScreen';

interface LeaveChip {
  day: number;
  label: string;
  tone: 'success' | 'warning' | 'info' | 'danger';
}

const OCTOBER: LeaveChip[] = [];

const TONE = {
  success: 'bg-success/15 text-success',
  warning: 'bg-warning/20 text-warning',
  info: 'bg-info/15 text-info',
  danger: 'bg-destructive/15 text-destructive',
};

/** M-5 · Leave Calendar. */
export default function LeaveCalendar() {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const startPad = (month.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();

  return (
    <ManagerScreen
      title="Leave calendar"
      documentTitle="Leave Calendar"
      description="Who's out in Engineering. Days below minimum squad coverage are flagged."
      actions={
        <Button
          variant="outline"
          onClick={() =>
            exportTable(
              'leave-calendar-oct-2026.csv',
              OCTOBER,
              [
                { header: 'Day', value: (row) => row.day },
                { header: 'Label', value: (row) => row.label },
                { header: 'Type', value: (row) => row.tone },
              ],
              'Leave calendar exported',
            )
          }
        >
          <Download aria-hidden /> Export
        </Button>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous month"
            onClick={() => setMonth((value) => subMonths(value, 1))}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <p className="min-w-36 text-center text-sm font-semibold">{format(month, 'MMMM yyyy')}</p>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next month"
            onClick={() => setMonth((value) => addMonths(value, 1))}
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
        <p className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span className="text-success">Approved</span>
          <span className="text-warning">Pending / WFH</span>
          <span className="text-info">Holiday</span>
          <span className="text-destructive">Low coverage</span>
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="grid grid-cols-7 border-b text-center text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
            <div key={day} className="px-2 py-2">
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {Array.from({ length: startPad }, (_, index) => (
            <div key={`pad-${index}`} className="min-h-24 border-t border-r p-1.5" />
          ))}
          {Array.from({ length: days }, (_, index) => {
            const day = index + 1;
            const chips = OCTOBER.filter((item) => item.day === day);
            const low = chips.some((chip) => chip.tone === 'danger');
            return (
              <div
                key={day}
                className={cn('min-h-24 border-t border-r p-1.5', low && 'bg-destructive/8')}
              >
                <p className="text-xs text-muted-foreground">{day}</p>
                <div className="mt-1 space-y-1">
                  {chips.map((chip) => (
                    <p
                      key={chip.label}
                      className={cn(
                        'truncate rounded px-1 py-0.5 text-[11px] font-medium',
                        TONE[chip.tone],
                      )}
                    >
                      {chip.label}
                    </p>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </ManagerScreen>
  );
}
