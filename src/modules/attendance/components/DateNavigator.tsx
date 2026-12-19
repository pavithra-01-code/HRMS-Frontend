import { addDays, isToday, subDays } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { toISODate } from '@/utils/date/parseDate';

interface DateNavigatorProps {
  /** yyyy-MM-dd */
  value: string;
  onChange: (value: string) => void;
}

/** Day picker for a daily console; days after today are not reachable. */
export function DateNavigator({ value, onChange }: DateNavigatorProps) {
  const format = useFormatters();
  const date = new Date(`${value}T00:00:00`);
  const today = isToday(date);

  return (
    <div className="flex items-center gap-1 rounded-lg border bg-card p-1">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Previous day"
        onClick={() => onChange(toISODate(subDays(date, 1)))}
      >
        <ChevronLeft />
      </Button>
      <span className="min-w-36 text-center text-sm font-medium tabular-nums" aria-live="polite">
        {today ? 'Today · ' : ''}
        {format.pattern(date, today ? 'd MMM' : 'EEE, d MMM yyyy')}
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Next day"
        disabled={today}
        onClick={() => onChange(toISODate(addDays(date, 1)))}
      >
        <ChevronRight />
      </Button>
      {!today && (
        <Button variant="ghost" size="sm" onClick={() => onChange(toISODate(new Date()))}>
          Today
        </Button>
      )}
    </div>
  );
}
