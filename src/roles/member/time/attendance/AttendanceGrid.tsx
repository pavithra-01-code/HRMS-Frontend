import { format } from 'date-fns';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/utils/cn';

import {
  KIND_LABEL,
  KIND_STYLE,
  SHIFT,
  breakMinutes,
  clockOf,
  durationOf,
  earlyBy,
  firstIn,
  isRunning,
  lastOut,
  lateBy,
  workedMinutes,
  type DayRecord,
} from './attendanceData';

interface AttendanceGridProps {
  records: DayRecord[];
  now: Date;
  showDeviations: boolean;
  onSelect: (record: DayRecord) => void;
}

const HEADERS = [
  'Date',
  'Status',
  'Shift',
  'First in',
  'Last out',
  'Late by',
  'Early by',
  'Break',
  'Hrs worked',
];

/** One row per day, with late, early and break time alongside the punches. */
export function AttendanceGrid({ records, now, showDeviations, onSelect }: AttendanceGridProps) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            {HEADERS.map((header) => (
              <TableHead
                key={header}
                className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase"
              >
                {header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {records.map((record) => {
            const start = firstIn(record);
            const end = lastOut(record);
            const late = lateBy(record);
            const early = earlyBy(record);
            const style = KIND_STYLE[record.kind];
            return (
              <TableRow
                key={record.date.toISOString()}
                className={cn('cursor-pointer', record.kind === 'today' && 'bg-primary/5')}
                onClick={() => onSelect(record)}
              >
                <TableCell>
                  <button
                    type="button"
                    className="text-left font-medium hover:underline"
                    onClick={(event) => {
                      event.stopPropagation();
                      onSelect(record);
                    }}
                  >
                    {format(record.date, 'EEE, dd MMM')}
                  </button>
                </TableCell>
                <TableCell>
                  <span
                    className={cn(
                      'inline-flex rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap',
                      style.soft,
                    )}
                  >
                    {record.kind === 'today'
                      ? isRunning(record)
                        ? 'Checked in'
                        : record.punches.length > 0
                          ? 'Present'
                          : 'Not checked in'
                      : (record.title ?? KIND_LABEL[record.kind])}
                  </span>
                </TableCell>
                <TableCell className="text-muted-foreground">{record.shiftName || SHIFT.name}</TableCell>
                <TableCell className="tabular-nums">
                  {start === undefined ? '–' : clockOf(start)}
                </TableCell>
                <TableCell className="tabular-nums">
                  {isRunning(record) ? 'Running' : end === undefined ? '–' : clockOf(end)}
                </TableCell>
                <TableCell
                  className={cn('tabular-nums', showDeviations && late > 0 && 'text-destructive')}
                >
                  {late > 0 ? durationOf(late) : '–'}
                </TableCell>
                <TableCell
                  className={cn('tabular-nums', showDeviations && early > 0 && 'text-warning')}
                >
                  {early > 0 ? durationOf(early) : '–'}
                </TableCell>
                <TableCell className="tabular-nums">
                  {breakMinutes(record) > 0 ? durationOf(breakMinutes(record)) : '–'}
                </TableCell>
                <TableCell className="font-semibold tabular-nums">
                  {durationOf(workedMinutes(record, now))}
                </TableCell>
              </TableRow>
            );
          })}
          {records.length === 0 && (
            <TableRow>
              <TableCell
                colSpan={HEADERS.length}
                className="py-10 text-center text-muted-foreground"
              >
                No days match the filter.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
