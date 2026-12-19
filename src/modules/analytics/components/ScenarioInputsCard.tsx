import { RotateCcw } from 'lucide-react';
import { useId } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import {
  SCENARIO_INPUT_META,
  SCENARIO_INPUTS,
  type ScenarioInput,
} from '../constants/analytics.constants';
import type { ScenarioInputs } from '../types/analytics.types';
import { sameInputs } from '../utils/forecast';

function InputSlider({
  input,
  value,
  baseline,
  onChange,
}: {
  input: ScenarioInput;
  value: number;
  baseline: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  const meta = SCENARIO_INPUT_META[input];
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="min-w-0 text-[13px] font-medium">
          {meta.label}
        </label>
        <span className="shrink-0 text-sm font-semibold tabular-nums">
          {value}
          <span className="ml-1 text-xs font-normal text-muted-foreground">{meta.suffix}</span>
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={meta.min}
        max={meta.max}
        step={meta.step}
        value={value}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        className="w-full cursor-pointer accent-primary"
      />
      <p className="flex justify-between gap-2 text-xs text-muted-foreground">
        <span className="truncate">{meta.description}</span>
        <span className="shrink-0 tabular-nums">Baseline {baseline}</span>
      </p>
    </div>
  );
}

interface ScenarioInputsCardProps {
  inputs: ScenarioInputs;
  baseline: ScenarioInputs;
  onChange: (inputs: ScenarioInputs) => void;
}

export function ScenarioInputsCard({ inputs, baseline, onChange }: ScenarioInputsCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <CardTitle className="text-base">Scenario inputs</CardTitle>
          <CardDescription className="text-[13px]">
            The forecast recalculates as you move the sliders
          </CardDescription>
        </div>
        <Button
          variant="ghost"
          size="sm"
          disabled={sameInputs(inputs, baseline)}
          onClick={() => onChange(baseline)}
        >
          <RotateCcw aria-hidden />
          Reset
        </Button>
      </CardHeader>
      <CardContent className="space-y-5">
        {SCENARIO_INPUTS.map((input) => (
          <InputSlider
            key={input}
            input={input}
            value={inputs[input]}
            baseline={baseline[input]}
            onChange={(value) => onChange({ ...inputs, [input]: value })}
          />
        ))}
      </CardContent>
    </Card>
  );
}
