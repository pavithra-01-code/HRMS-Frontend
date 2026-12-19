import { STATUS_TONE_FILL } from '@/components/common/tones';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/utils/cn';

import { RISK_LEVEL_META, RISK_LEVELS } from '../constants/analytics.constants';
import type { AttritionRisk } from '../types/analytics.types';
import { flightRiskByDepartment } from '../utils/forecast';

/** Each department's people split by risk level, most exposed first. */
export function FlightRiskCard({ risks }: { risks: readonly AttritionRisk[] }) {
  const rows = flightRiskByDepartment(risks);
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">Flight risk by department</CardTitle>
        <CardDescription className="text-[13px]">
          High and medium risk people per team
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="space-y-3.5">
          {rows.map((row) => {
            const total = row.HIGH + row.MEDIUM + row.LOW;
            return (
              <li key={row.department} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-[13px]">
                  <span className="truncate font-medium">{row.department}</span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    <span className="font-semibold text-destructive">{row.HIGH} high</span> ·{' '}
                    {row.MEDIUM} medium · {total} people
                  </span>
                </div>
                <div
                  className="flex h-2 overflow-hidden rounded-full bg-muted"
                  role="img"
                  aria-label={`${row.department}: ${row.HIGH} high, ${row.MEDIUM} medium, ${row.LOW} low risk`}
                >
                  {RISK_LEVELS.map((level) => (
                    <span
                      key={level}
                      className={cn(
                        'h-full',
                        STATUS_TONE_FILL[RISK_LEVEL_META[level].tone],
                        level === 'LOW' && 'opacity-30',
                      )}
                      style={{ width: `${total ? (row[level] / total) * 100 : 0}%` }}
                    />
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {RISK_LEVELS.map((level) => (
            <li key={level} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className={cn(
                  'size-2 rounded-full',
                  STATUS_TONE_FILL[RISK_LEVEL_META[level].tone],
                  level === 'LOW' && 'opacity-30',
                )}
              />
              {RISK_LEVEL_META[level].label}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
