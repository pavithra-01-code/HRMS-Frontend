import { Sparkles } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { FORMULA_PRESETS, type FormulaPreset } from '../../utils/formulaAst';

type Props = {
  disabled?: boolean;
  onApply: (preset: FormulaPreset) => void;
};

export function FormulaPresetsPanel({ disabled, onApply }: Props) {
  return (
    <div className="rounded-lg border bg-card p-2">
      <p className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
        <Sparkles className="h-3 w-3 text-primary" />
        Formula presets
      </p>
      <div className="grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
        {FORMULA_PRESETS.map((preset) => (
          <Button
            key={preset.id}
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            className="h-auto flex-col items-start gap-0.5 whitespace-normal px-2 py-2 text-left"
            onClick={() => onApply(preset)}
          >
            <span className="font-mono text-[11px] text-primary">{preset.code}</span>
            <span className="text-xs font-medium text-foreground">{preset.name}</span>
            <span className="text-[10px] font-normal text-muted-foreground">{preset.description}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}
