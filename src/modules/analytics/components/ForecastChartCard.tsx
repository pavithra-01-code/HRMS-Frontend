import { useState } from 'react';

import { AreaChart } from '@/components/charts/AreaChart';
import { ChartCard } from '@/components/charts/ChartCard';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useFormatters } from '@/hooks/ui/useFormatters';

import type { ActualMonth } from '../types/analytics.types';
import type { ForecastMonth } from '../utils/forecast';

const VIEWS = { HEADCOUNT: 'HEADCOUNT', COST: 'COST' } as const;
type View = (typeof VIEWS)[keyof typeof VIEWS];

const LAKH = 100_000;
const ACTUAL_COLOR = 'var(--primary)';
const FORECAST_COLOR = 'var(--violet)';
const SERIES = [
  { key: 'actual', label: 'Actual', color: ACTUAL_COLOR },
  { key: 'forecast', label: 'Forecast', color: FORECAST_COLOR },
];

interface ForecastChartCardProps {
  actuals: readonly ActualMonth[];
  projection: readonly ForecastMonth[];
}

export function ForecastChartCard({ actuals, projection }: ForecastChartCardProps) {
  const format = useFormatters();
  const [view, setView] = useState<View>(VIEWS.HEADCOUNT);
  const figure = (month: ActualMonth | ForecastMonth) =>
    view === VIEWS.HEADCOUNT
      ? Math.round(month.headcount)
      : Math.round((month.monthlyCost / LAKH) * 10) / 10;
  const label = (month: string) => format.pattern(`${month}-01`, 'MMM yy');
  const lastActual = actuals.at(-1);
  const firstForecast = projection[0];

  const data = [
    ...actuals.map((month) => ({
      label: label(month.month),
      actual: figure(month),
      // The forecast line starts from the last actual month so the two connect.
      forecast: month === lastActual ? figure(month) : null,
    })),
    ...projection.map((month) => ({
      label: label(month.month),
      actual: null,
      forecast: figure(month),
    })),
  ];

  return (
    <ChartCard
      title={view === VIEWS.HEADCOUNT ? 'Headcount forecast' : 'Monthly people cost (₹ lakh)'}
      description={`${actuals.length} months of actuals, then ${projection.length} months forecast from the scenario`}
      action={
        <Tabs value={view} onValueChange={(value) => setView(value as View)}>
          <TabsList>
            <TabsTrigger value={VIEWS.HEADCOUNT}>Headcount</TabsTrigger>
            <TabsTrigger value={VIEWS.COST}>Cost</TabsTrigger>
          </TabsList>
        </Tabs>
      }
    >
      <AreaChart data={data} xKey="label" series={SERIES} height={300} />
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="h-0.5 w-4 rounded"
            style={{ backgroundColor: ACTUAL_COLOR }}
          />
          Actual{lastActual ? ` to ${label(lastActual.month)}` : ''}
        </li>
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="h-3 w-4 rounded-sm opacity-40"
            style={{ backgroundColor: FORECAST_COLOR }}
          />
          Forecast (shaded){firstForecast ? ` from ${label(firstForecast.month)}` : ''}
        </li>
      </ul>
    </ChartCard>
  );
}
