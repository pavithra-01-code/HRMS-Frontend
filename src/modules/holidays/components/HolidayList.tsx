import { Trash2, type LucideIcon } from 'lucide-react';

import { countryName } from '@/components/common/countries';
import { CountryFlag } from '@/components/common/CountryFlag';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import { HOLIDAY_TYPE_META } from '../constants/holidays.constants';
import type { Holiday } from '../types/holidays.types';

interface HolidayListProps {
  title: string;
  description: string;
  icon: LucideIcon;
  /** Already in display order. */
  holidays: readonly Holiday[];
  /** ISO code or name of the calendar's country, for the flag on each row. */
  country?: string;
  empty: { title: string; description: string };
  /** Past holidays can no longer be removed. */
  past?: boolean;
  canManage: boolean;
  onRemove: (holiday: Holiday) => void;
  className?: string;
}

export function HolidayList({
  title,
  description,
  icon: Icon,
  holidays,
  country,
  empty,
  past = false,
  canManage,
  onRemove,
  className,
}: HolidayListProps) {
  const format = useFormatters();

  return (
    <Card className={cn('gap-0', className)}>
      <CardHeader className="flex flex-row items-center gap-3 pb-4">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
          <Icon className="size-[18px]" aria-hidden />
        </span>
        <div className="min-w-0 space-y-1">
          <CardTitle className="text-base">{title}</CardTitle>
          <CardDescription className="text-[13px]">{description}</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex min-h-0 flex-1 flex-col px-0">
        {holidays.length === 0 ? (
          <div className="border-t">
            <EmptyState title={empty.title} description={empty.description} />
          </div>
        ) : (
          <ul className="max-h-96 min-h-0 flex-1 divide-y overflow-y-auto border-t xl:max-h-none">
            {holidays.map((holiday) => {
              const meta = HOLIDAY_TYPE_META[holiday.type];
              return (
                <li key={holiday.id} className="flex items-center gap-3 px-6 py-3">
                  <div className="flex w-11 shrink-0 flex-col items-center rounded-lg border py-1">
                    <span className="text-[10px] font-medium text-muted-foreground uppercase">
                      {format.pattern(holiday.date, 'MMM')}
                    </span>
                    <span className="text-base leading-5 font-semibold tabular-nums">
                      {format.pattern(holiday.date, 'd')}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium">{holiday.name}</p>
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      {country && (
                        <>
                          <CountryFlag country={country} />
                          <span className="truncate">{countryName(country)}</span>
                          <span aria-hidden>·</span>
                        </>
                      )}
                      <span className="shrink-0">{format.pattern(holiday.date, 'EEEE')}</span>
                    </p>
                  </div>
                  <StatusBadge tone={meta.tone} label={meta.label} dot={false} />
                  {canManage && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove ${holiday.name}`}
                      disabled={past}
                      onClick={() => onRemove(holiday)}
                    >
                      <Trash2 />
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
