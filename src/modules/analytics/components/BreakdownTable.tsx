import { createColumnHelper } from '@tanstack/react-table';
import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { useMemo } from 'react';

import { ProgressCell } from '@/components/common/ProgressCell';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import { DIMENSION_LABELS, METRIC_META, type Metric } from '../constants/analytics.constants';
import { useMetricFormat } from '../hooks/useMetricFormat';
import type { ExploreResult, ExploreSlice } from '../types/analytics.types';
import { formatChange, metricChange } from '../utils/analyticsStats';

const column = createColumnHelper<ExploreSlice>();

export function ChangeValue({
  metric,
  value,
  previous,
}: {
  metric: Metric;
  value: number;
  previous: number;
}) {
  const change = metricChange(metric, value, previous);
  const Icon = change.delta > 0 ? TrendingUp : change.delta < 0 ? TrendingDown : Minus;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-[13px] font-medium whitespace-nowrap tabular-nums',
        change.improving === null && 'text-muted-foreground',
        change.improving === true && 'text-success',
        change.improving === false && 'text-destructive',
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {formatChange(change)}
    </span>
  );
}

export function BreakdownTable({ result }: { result: ExploreResult }) {
  const format = useFormatters();
  const formatMetric = useMetricFormat();
  const { metric, months } = result;
  const people = result.slices.reduce((total, slice) => total + slice.headcount, 0);

  const columns = useMemo(
    () => [
      column.accessor('label', {
        header: DIMENSION_LABELS[result.dimension],
        meta: { label: 'Slice' },
        cell: ({ getValue }) => <span className="text-[13px] font-semibold">{getValue()}</span>,
      }),
      column.accessor('headcount', {
        header: 'People',
        meta: { label: 'People', cellClassName: 'w-48' },
        cell: ({ getValue }) => (
          <ProgressCell value={people ? (getValue() / people) * 100 : 0} label="Share of people">
            <span className="text-[13px] font-medium text-foreground tabular-nums">
              {format.number(getValue())}
            </span>
          </ProgressCell>
        ),
      }),
      column.accessor('value', {
        header: METRIC_META[metric].label,
        meta: { label: 'Value', cellClassName: 'text-[13px] font-semibold tabular-nums' },
        cell: ({ getValue }) => formatMetric(metric, getValue()),
      }),
      column.accessor('previous', {
        header: `${months} months ago`,
        meta: {
          label: 'Previous',
          cellClassName: 'text-[13px] text-muted-foreground tabular-nums',
        },
        cell: ({ getValue }) => formatMetric(metric, getValue()),
      }),
      column.display({
        id: 'change',
        header: 'Change',
        meta: { label: 'Change' },
        cell: ({ row: { original } }) => (
          <ChangeValue metric={metric} value={original.value} previous={original.previous} />
        ),
      }),
    ],
    [format, formatMetric, metric, months, people, result.dimension],
  );

  return (
    <DataTable
      columns={columns}
      data={result.slices}
      getRowId={(slice) => slice.key}
      empty={<EmptyState title="No people in this slice" />}
      toolbar={() => (
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <div className="min-w-0">
            <p className="text-sm font-semibold">Breakdown</p>
            <p className="text-xs text-muted-foreground">
              Change is against {months} months ago; percentages change in points
            </p>
          </div>
          <p className="flex flex-wrap items-baseline gap-2 text-[13px]">
            <span className="text-muted-foreground">Company</span>
            <span className="font-semibold tabular-nums">
              {formatMetric(metric, result.total.value)}
            </span>
            <ChangeValue
              metric={metric}
              value={result.total.value}
              previous={result.total.previous}
            />
          </p>
        </div>
      )}
    />
  );
}
