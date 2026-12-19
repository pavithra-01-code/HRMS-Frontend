import { useCallback } from 'react';

import { useFormatters } from '@/hooks/ui/useFormatters';

import { METRIC_META, type Metric } from '../constants/analytics.constants';

/** Formats a metric value in its own unit, e.g. "14.2%", "2.6 yrs" or "₹14.5L". */
export function useMetricFormat() {
  const format = useFormatters();
  return useCallback(
    (metric: Metric, value: number) => {
      switch (METRIC_META[metric].unit) {
        case 'COUNT':
          return format.number(value);
        case 'PERCENT':
          return `${value}%`;
        case 'YEARS':
          return `${value} yrs`;
        case 'CURRENCY':
          return format.compactCurrency(value);
      }
    },
    [format],
  );
}
