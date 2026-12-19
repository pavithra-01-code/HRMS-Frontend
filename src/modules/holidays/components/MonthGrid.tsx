import { eachDayOfInterval, endOfMonth, getDay, isWeekend, startOfMonth } from 'date-fns';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';
import { toISODate } from '@/utils/date/parseDate';

import { HOLIDAY_TYPE_META } from '../constants/holidays.constants';
import type { Holiday } from '../types/holidays.types';

const WEEKDAY_INITIALS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

interface MonthGridProps {
  month: Date;
  holidays: ReadonlyMap<string, Holiday>;
  today: string;
}

export function MonthGrid({ month, holidays, today }: MonthGridProps) {
  const format = useFormatters();
  const days = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) });
  const leadingBlanks = (getDay(days[0] ?? month) + 6) % 7;
  const count = days.filter((day) => holidays.has(toISODate(day))).length;

  return (
    <section
      aria-label={format.pattern(month, 'MMMM yyyy')}
      className="flex h-full min-h-44 flex-col gap-2"
    >
      <div className="flex items-baseline justify-between">
        <h3 className="text-[13px] font-semibold">{format.pattern(month, 'MMMM')}</h3>
        {count > 0 && <span className="text-[11px] text-muted-foreground">{count}</span>}
      </div>
      <div className="grid flex-1 content-start grid-cols-7 gap-0.5 text-center text-[11px]">
        {WEEKDAY_INITIALS.map((initial, index) => (
          <span key={index} className="py-0.5 font-medium text-muted-foreground" aria-hidden>
            {initial}
          </span>
        ))}
        {Array.from({ length: leadingBlanks }, (_, index) => (
          <span key={`blank-${index}`} aria-hidden />
        ))}
        {days.map((day) => {
          const iso = toISODate(day);
          const holiday = holidays.get(iso);
          const cell = (
            <span
              className={cn(
                'mx-auto flex size-6 items-center justify-center rounded-md tabular-nums',
                isWeekend(day) && !holiday && 'text-muted-foreground/60',
                holiday && cn('font-semibold', HOLIDAY_TYPE_META[holiday.type].cell),
                iso === today && 'ring-2 ring-foreground/70',
              )}
            >
              {day.getDate()}
            </span>
          );
          if (!holiday) return <span key={iso}>{cell}</span>;
          return (
            <Tooltip key={iso}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {cell}
                  <span className="sr-only">{holiday.name}</span>
                </button>
              </TooltipTrigger>
              <TooltipContent>
                {holiday.name} · {HOLIDAY_TYPE_META[holiday.type].label}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </section>
  );
}
