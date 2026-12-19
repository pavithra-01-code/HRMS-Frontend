import { FolderOpen, Save, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import { BASELINE_SCENARIO_ID } from '../constants/analytics.constants';
import type { SavedScenario, ScenarioInputs } from '../types/analytics.types';
import {
  projectForecast,
  sameInputs,
  summariseForecast,
  type ForecastStart,
  type ForecastSummary,
} from '../utils/forecast';

interface Row {
  label: string;
  value: (summary: ForecastSummary) => number;
  format: (value: number) => string;
  /** Rising is bad news for this figure. */
  costly?: boolean;
}

const inputsSummary = (inputs: ScenarioInputs) =>
  `${inputs.hiresPerQuarter} hires/qtr · ${inputs.incrementPct}% increment · ${inputs.attritionPct}% attrition · ${inputs.benefitsUpliftPct}% uplift`;

interface ScenarioCompareCardProps {
  start: ForecastStart;
  inputs: ScenarioInputs;
  baseline: ScenarioInputs;
  scenarios: readonly SavedScenario[];
  onSave: () => void;
  onLoad: (scenario: SavedScenario) => void;
  onDelete: (scenario: SavedScenario) => void;
}

export function ScenarioCompareCard({
  start,
  inputs,
  baseline,
  scenarios,
  onSave,
  onLoad,
  onDelete,
}: ScenarioCompareCardProps) {
  const format = useFormatters();
  const selectId = useId();
  const [compareId, setCompareId] = useState<string>(BASELINE_SCENARIO_ID);
  const target = scenarios.find((scenario) => scenario.id === compareId);
  const targetInputs = target?.inputs ?? baseline;
  const targetName = target?.name ?? 'Baseline';

  const current = summariseForecast(start, projectForecast(start, inputs));
  const compared = summariseForecast(start, projectForecast(start, targetInputs));
  const signed = (value: number, text: string) =>
    `${value > 0 ? '+' : value < 0 ? '−' : ''}${text}`;

  const rows: Row[] = [
    {
      label: 'Headcount in 12 months',
      value: (summary) => summary.endHeadcount,
      format: (value) => format.number(value),
    },
    { label: 'Hires', value: (summary) => summary.hires, format: (value) => format.number(value) },
    {
      label: 'Exits',
      value: (summary) => summary.leavers,
      format: (value) => format.number(value),
      costly: true,
    },
    {
      label: 'People cost, 12 months',
      value: (summary) => summary.annualCost,
      format: (value) => format.compactCurrency(value),
      costly: true,
    },
    {
      label: 'Change vs run rate',
      value: (summary) => summary.costChangePct,
      format: (value) => `${value}%`,
      costly: true,
    },
  ];

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <CardTitle className="text-base">Compare scenarios</CardTitle>
          <CardDescription className="text-[13px]">
            Current slider inputs against the baseline or a saved scenario
          </CardDescription>
        </div>
        <Button size="sm" onClick={onSave}>
          <Save aria-hidden />
          Save scenario
        </Button>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-1.5">
          <Label htmlFor={selectId} className="text-xs text-muted-foreground">
            Compare with
          </Label>
          <Select value={compareId} onValueChange={setCompareId}>
            <SelectTrigger id={selectId} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={BASELINE_SCENARIO_ID}>Baseline (today's trends)</SelectItem>
              {scenarios.map((scenario) => (
                <SelectItem key={scenario.id} value={scenario.id}>
                  {scenario.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">{inputsSummary(targetInputs)}</p>
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-96 text-[13px]">
            <thead className="bg-muted/60 text-[11px] tracking-wide text-muted-foreground uppercase">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Figure</th>
                <th className="px-3 py-2 text-right font-medium">
                  <span className="block max-w-28 truncate">{targetName}</span>
                </th>
                <th className="px-3 py-2 text-right font-medium">Current</th>
                <th className="px-3 py-2 text-right font-medium">Difference</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const before = row.value(compared);
                const after = row.value(current);
                const delta = Math.round((after - before) * 10) / 10;
                const worse = row.costly ? delta > 0 : delta < 0;
                return (
                  <tr key={row.label} className="border-t">
                    <td className="px-3 py-2 font-medium">{row.label}</td>
                    <td className="px-3 py-2 text-right text-muted-foreground tabular-nums">
                      {row.format(before)}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums">
                      {row.format(after)}
                    </td>
                    <td
                      className={cn(
                        'px-3 py-2 text-right tabular-nums',
                        delta === 0
                          ? 'text-muted-foreground'
                          : worse
                            ? 'text-destructive'
                            : 'text-success',
                      )}
                    >
                      {delta === 0 ? '—' : signed(delta, row.format(Math.abs(delta)))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Saved scenarios
          </p>
          {scenarios.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">
              Nothing saved yet. Adjust the sliders and choose Save scenario.
            </p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {scenarios.map((scenario) => (
                <li key={scenario.id} className="flex items-center gap-2 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold">
                      {scenario.name}
                      {sameInputs(scenario.inputs, inputs) && (
                        <span className="ml-2 text-xs font-normal text-success">Loaded</span>
                      )}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {inputsSummary(scenario.inputs)}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {scenario.createdBy} · {format.date(scenario.createdAt)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Load ${scenario.name}`}
                    onClick={() => onLoad(scenario)}
                  >
                    <FolderOpen aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground"
                    aria-label={`Delete ${scenario.name}`}
                    onClick={() => onDelete(scenario)}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Increments land in April, the start of the financial year. New joiners are costed at
          today's average CTC.
        </p>
      </CardContent>
    </Card>
  );
}
