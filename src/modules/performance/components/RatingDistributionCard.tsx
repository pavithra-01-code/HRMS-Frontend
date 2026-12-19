import { BarChart } from '@/components/charts/BarChart';
import { ChartCard } from '@/components/charts/ChartCard';
import { EmptyState } from '@/components/feedback/EmptyState';
import { BarChart3 } from 'lucide-react';

import { RATING_META } from '../constants/performance.constants';
import type { RatingShare } from '../utils/cycleProgress';

const SERIES = [
  { key: 'actual', label: 'Actual %', color: 'var(--primary)' },
  { key: 'target', label: 'Target %', color: 'var(--muted-foreground)' },
];

interface RatingDistributionCardProps {
  shares: readonly RatingShare[];
  rated: number;
}

export function RatingDistributionCard({ shares, rated }: RatingDistributionCardProps) {
  const data = shares.map((share) => ({
    rating: RATING_META[share.rating].label,
    actual: share.actual,
    target: share.target,
  }));
  return (
    <ChartCard
      title="Rating distribution"
      description={
        rated
          ? `Share of the ${rated} people rated so far against the target curve`
          : 'Ratings appear once managers submit their reviews'
      }
    >
      {rated ? (
        <BarChart data={data} xKey="rating" series={SERIES} height={250} />
      ) : (
        <EmptyState
          icon={BarChart3}
          title="No ratings yet"
          description="Managers propose ratings in the manager review phase."
        />
      )}
    </ChartCard>
  );
}
