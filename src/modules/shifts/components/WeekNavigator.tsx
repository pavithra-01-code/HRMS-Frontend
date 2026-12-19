import { addDays, addWeeks, isSameWeek, subWeeks } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { toISODate } from '@/utils/date/parseDate';

import { DAYS_PER_WEEK } from '../constants/shifts.constants';

interface WeekNavigatorProps {
  /** Monday, yyyy-MM-dd */
  value: string;
  onChange: (value: string) => void;
  onThisWeek: () => void;
}

export function WeekNavigator({ value, onChange, onThisWeek }: WeekNavigatorProps) {
  const format = useFormatters();
  const start = new Date(`${value}T00:00:00`);
  const end = addDays(start, DAYS_PER_WEEK - 1);
  const current = isSameWeek(start, new Date(), { weekStartsOn: 1 });

  return (
    <div className="flex items-center gap-1 rounded-lg border bg-card p-1">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Previous week"
        onClick={() => onChange(toISODate(subWeeks(start, 1)))}
      >
        <ChevronLeft />
      </Button>
      <span className="min-w-40 text-center text-sm font-medium tabular-nums" aria-live="polite">
        {format.pattern(start, 'd MMM')} – {format.pattern(end, 'd MMM yyyy')}
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Next week"
        onClick={() => onChange(toISODate(addWeeks(start, 1)))}
      >
        <ChevronRight />
      </Button>
      {!current && (
        <Button variant="ghost" size="sm" onClick={onThisWeek}>
          This week
        </Button>
      )}
    </div>
  );
}
