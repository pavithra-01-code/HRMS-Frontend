import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { StatusBadge } from '@/components/common/StatusBadge';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { timeKeys, timeMastersApi } from '@/services/hrms/timeMasters';

import { SectionCard } from './SectionCard';

/** Upcoming holidays from time-masters (the HRMS holiday calendar). */
export function CountryHolidays({
  className,
  onOpen,
}: {
  className?: string;
  onOpen?: () => void;
}) {
  const format = useFormatters();
  const holidaysQuery = useQuery({
    queryKey: timeKeys.holidays({ upcoming: '1' }),
    queryFn: () => timeMastersApi.holidays({ isActive: 'true' }),
  });

  const holidays = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return (holidaysQuery.data?.items ?? [])
      .filter((row) => {
        const date = new Date(row.holidayDate);
        return !Number.isNaN(date.getTime()) && date >= today;
      })
      .sort((a, b) => a.holidayDate.localeCompare(b.holidayDate))
      .slice(0, 6);
  }, [holidaysQuery.data?.items]);

  return (
    <SectionCard
      title="Holidays"
      description="From the company holiday calendar"
      className={className}
      onOpen={onOpen}
    >
      {holidaysQuery.isError ? (
        <p className="text-sm text-muted-foreground">Could not load holidays.</p>
      ) : holidays.length === 0 ? (
        <p className="text-sm text-muted-foreground">No upcoming holidays.</p>
      ) : (
        <ul className="space-y-2">
          {holidays.map((holiday) => {
            const day = `${holiday.holidayDate.slice(0, 10)}T00:00:00`;
            return (
              <li key={holiday.id} className="flex items-center gap-3 rounded-xl bg-muted/40 px-3 py-2.5">
                <span className="flex size-11 shrink-0 flex-col items-center justify-center rounded-lg bg-background shadow-sm">
                  <span className="text-[15px] leading-none font-semibold tabular-nums">
                    {format.pattern(day, 'd')}
                  </span>
                  <span className="mt-0.5 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                    {format.pattern(day, 'MMM')}
                  </span>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{holiday.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{format.pattern(day, 'EEEE, yyyy')}</p>
                </div>
                <StatusBadge
                  label={holiday.isOptional ? 'Optional' : 'Public'}
                  tone={holiday.isOptional ? 'neutral' : 'info'}
                />
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}
