import { useId } from 'react';

import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { Option } from '@/types/common/common.types';

import {
  CHART_TYPE_LABELS,
  CHART_TYPES,
  DIMENSION_OPTIONS,
  EXPLORE_PERIOD_OPTIONS,
  METRIC_OPTIONS,
  type ChartType,
  type Dimension,
  type ExplorePeriod,
  type Metric,
} from '../constants/analytics.constants';
import type { ExploreQuery } from '../types/analytics.types';

function ControlSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly Option[];
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="grid min-w-0 gap-1.5">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

interface ExplorerControlsProps {
  query: ExploreQuery;
  chartType: ChartType;
  onQueryChange: (query: ExploreQuery) => void;
  onChartTypeChange: (chartType: ChartType) => void;
}

export function ExplorerControls({
  query,
  chartType,
  onQueryChange,
  onChartTypeChange,
}: ExplorerControlsProps) {
  return (
    <Card>
      <CardContent className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ControlSelect
          label="Metric"
          value={query.metric}
          options={METRIC_OPTIONS}
          onChange={(metric) => onQueryChange({ ...query, metric: metric as Metric })}
        />
        <ControlSelect
          label="Slice by"
          value={query.dimension}
          options={DIMENSION_OPTIONS}
          onChange={(dimension) => onQueryChange({ ...query, dimension: dimension as Dimension })}
        />
        <ControlSelect
          label="Period"
          value={String(query.months)}
          options={EXPLORE_PERIOD_OPTIONS}
          onChange={(months) =>
            onQueryChange({ ...query, months: Number(months) as ExplorePeriod })
          }
        />
        <div className="grid min-w-0 gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">Chart</span>
          <Tabs value={chartType} onValueChange={(value) => onChartTypeChange(value as ChartType)}>
            <TabsList className="w-full">
              {CHART_TYPES.map((type) => (
                <TabsTrigger key={type} value={type} className="flex-1">
                  {CHART_TYPE_LABELS[type]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </CardContent>
    </Card>
  );
}
