import { CalendarCheck } from 'lucide-react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';

import type { AccrualRun } from '../types/leave.types';
import { formatDays } from '../utils/leaveBalances';

const VISIBLE_RUNS = 5;

export function AccrualHistoryCard({ runs }: { runs: readonly AccrualRun[] }) {
  const format = useFormatters();
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">Accrual runs</CardTitle>
        <CardDescription className="text-[13px]">Monthly credits posted this year</CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="space-y-3">
          {runs.slice(0, VISIBLE_RUNS).map((run) => (
            <li key={run.period} className="flex items-start gap-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-success/12 text-success">
                <CalendarCheck className="size-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[13px] font-medium">
                    {format.pattern(`${run.period}-01`, 'MMMM yyyy')}
                  </p>
                  <p className="shrink-0 text-xs font-medium text-success tabular-nums">
                    +{formatDays(run.daysCredited)}
                  </p>
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {run.employees} people · {run.runBy}, {format.date(run.runAt)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
