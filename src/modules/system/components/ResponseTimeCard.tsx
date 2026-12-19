import { ChartCard } from '@/components/charts/ChartCard';
import { LineChart } from '@/components/charts/LineChart';
import { TONE_STYLES } from '@/components/common/tones';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import { LATENCY_WARN_MS } from '../constants/system.constants';
import type { ResponseTimePoint } from '../types/system.types';

const SERIES = [
  { key: 'p50', label: 'Median (p50)', color: TONE_STYLES.primary.color },
  { key: 'p95', label: 'p95', color: TONE_STYLES.warning.color },
];

export function ResponseTimeCard({ points }: { points: readonly ResponseTimePoint[] }) {
  const format = useFormatters();
  const data = points.map((point) => ({
    label: format.pattern(point.hour, 'HH:mm'),
    p50: point.p50,
    p95: point.p95,
  }));
  const peak = points.reduce<ResponseTimePoint | undefined>(
    (worst, point) => (!worst || point.p95 > worst.p95 ? point : worst),
    undefined,
  );

  return (
    <ChartCard
      title="API response time"
      description="Core API, hourly over the last 24 hours (ms)"
      action={
        peak && (
          <div className="text-right text-xs text-muted-foreground">
            Peak p95{' '}
            <span
              className={cn(
                'font-semibold text-foreground tabular-nums',
                peak.p95 > LATENCY_WARN_MS && 'text-warning',
              )}
            >
              {peak.p95} ms
            </span>{' '}
            at {format.pattern(peak.hour, 'HH:mm')}
          </div>
        )
      }
    >
      <LineChart data={data} xKey="label" series={SERIES} height={260} />
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
        {SERIES.map((series) => (
          <li key={series.key} className="flex items-center gap-1.5">
            <span
              aria-hidden
              className="h-0.5 w-4 rounded"
              style={{ backgroundColor: series.color }}
            />
            {series.label}
          </li>
        ))}
        <li>Above {LATENCY_WARN_MS} ms p95 is flagged</li>
      </ul>
    </ChartCard>
  );
}
