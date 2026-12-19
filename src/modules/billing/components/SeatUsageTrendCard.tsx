import { ChartCard } from '@/components/charts/ChartCard';
import { LineChart } from '@/components/charts/LineChart';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { SEAT_PRODUCT_META } from '../constants/billing.constants';
import type { UsageMonth } from '../types/billing.types';

const SERIES = [
  { key: 'active', label: 'Active employees', color: 'var(--primary)' },
  { key: 'licensed', label: 'Licensed seats', color: 'var(--muted-foreground)' },
];

export function SeatUsageTrendCard({ usage }: { usage: readonly UsageMonth[] }) {
  const format = useFormatters();
  const data = usage.map(({ month, active, licensed }) => ({
    label: format.pattern(`${month}-01`, 'MMM'),
    active,
    licensed,
  }));

  return (
    <ChartCard
      title="Seat usage"
      description={`${SEAT_PRODUCT_META.CORE.label} seats, peak active employees per month over the last ${usage.length} months`}
    >
      <LineChart data={data} xKey="label" series={SERIES} height={280} />
    </ChartCard>
  );
}
