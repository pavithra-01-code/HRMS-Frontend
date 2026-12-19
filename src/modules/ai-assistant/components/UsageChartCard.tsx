import { AreaChart } from '@/components/charts/AreaChart';
import { ChartCard } from '@/components/charts/ChartCard';
import { useFormatters } from '@/hooks/ui/useFormatters';

import type { AiUsage } from '../types/aiPolicies.types';

const SERIES = [{ key: 'messages', label: 'Messages', color: 'var(--primary)' }];

export function UsageChartCard({ usage }: { usage: AiUsage }) {
  const format = useFormatters();
  const data = usage.daily.map(({ date, messages }) => ({
    label: format.pattern(date, 'd MMM'),
    messages,
  }));

  return (
    <ChartCard
      title="Recent usage"
      description={`Messages per day, last ${usage.daily.length} days`}
    >
      <AreaChart data={data} xKey="label" series={SERIES} height={200} />
    </ChartCard>
  );
}
