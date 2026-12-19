import { ProgressBar } from '@/components/common/ProgressBar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/utils/cn';

import type { EngagementDriver } from '../types/engagement.types';
import { signed } from '../utils/enps';

/** Favourable scores under this are called out. */
const WEAK_DRIVER = 60;

export function DriversCard({ drivers }: { drivers: readonly EngagementDriver[] }) {
  const sorted = [...drivers].sort((a, b) => b.favourable - a.favourable);
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">Engagement drivers</CardTitle>
        <CardDescription className="text-[13px]">
          Favourable answers by theme, change against the last survey
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3.5">
          {sorted.map((driver) => (
            <li key={driver.key} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2 text-[13px]">
                <span className="truncate font-medium">{driver.label}</span>
                <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
                  <span
                    className={cn(
                      'text-xs font-medium',
                      driver.change > 0 && 'text-success',
                      driver.change < 0 && 'text-destructive',
                      driver.change === 0 && 'text-muted-foreground',
                    )}
                  >
                    {signed(driver.change)} pts
                  </span>
                  <span className="font-semibold">{driver.favourable}%</span>
                </span>
              </div>
              <ProgressBar
                value={driver.favourable}
                label={`${driver.label} favourable`}
                barClassName={driver.favourable < WEAK_DRIVER ? 'bg-warning' : 'bg-primary'}
              />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
