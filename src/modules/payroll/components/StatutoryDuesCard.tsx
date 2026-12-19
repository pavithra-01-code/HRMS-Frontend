import { differenceInCalendarDays, parseISO } from 'date-fns';
import { CheckCircle2, Landmark } from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import type { StatutoryDue } from '../types/payroll.types';

/** Dues closer than this are highlighted. */
const DUE_SOON_DAYS = 7;

export function StatutoryDuesCard({ dues }: { dues: readonly StatutoryDue[] }) {
  const format = useFormatters();
  const today = new Date();
  const period = dues[0] ? format.pattern(`${dues[0].period}-01`, 'MMMM') : '';

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">Statutory dues</CardTitle>
        <CardDescription className="text-[13px]">Deposits for {period} payroll</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {dues.map((due) => {
            const days = differenceInCalendarDays(parseISO(due.dueDate), today);
            const paid = due.status === 'PAID';
            return (
              <li key={due.key} className="flex items-start gap-3">
                <span
                  className={cn(
                    'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full',
                    paid ? 'bg-success/12 text-success' : 'bg-primary/10 text-primary',
                  )}
                >
                  {paid ? (
                    <CheckCircle2 className="size-4" aria-hidden />
                  ) : (
                    <Landmark className="size-4" aria-hidden />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-[13px] font-medium">{due.label}</p>
                    <p className="shrink-0 text-[13px] font-medium tabular-nums">
                      {format.currency(due.amount)}
                    </p>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <p className="truncate text-xs text-muted-foreground">
                      {due.authority} ·{' '}
                      {paid && due.paidOn
                        ? `paid ${format.date(due.paidOn)}`
                        : `due ${format.date(due.dueDate)}`}
                    </p>
                    {!paid && (
                      <StatusBadge
                        className="shrink-0"
                        tone={days < 0 ? 'danger' : days <= DUE_SOON_DAYS ? 'warning' : 'neutral'}
                        label={
                          days < 0 ? `${-days}d overdue` : days === 0 ? 'Due today' : `In ${days}d`
                        }
                        dot={false}
                      />
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
