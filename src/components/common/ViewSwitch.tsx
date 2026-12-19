import type { LucideIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';

export interface ViewSwitchOption<TValue extends string> {
  value: TValue;
  /** Accessible name, e.g. "Grid view". */
  label: string;
  icon: LucideIcon;
}

interface ViewSwitchProps<TValue extends string> {
  options: readonly ViewSwitchOption<TValue>[];
  value: TValue;
  onChange: (value: TValue) => void;
  label?: string;
}

/** Icon buttons that pick one way of laying out the same data. */
export function ViewSwitch<TValue extends string>({
  options,
  value,
  onChange,
  label = 'Layout',
}: ViewSwitchProps<TValue>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex rounded-md border bg-muted/50 p-0.5"
    >
      {options.map(({ value: option, label: optionLabel, icon: Icon }) => (
        <Button
          key={option}
          variant="ghost"
          size="icon-sm"
          aria-label={optionLabel}
          aria-pressed={value === option}
          title={optionLabel}
          onClick={() => onChange(option)}
          className={cn(
            'size-7 text-muted-foreground',
            value === option && 'bg-background text-primary shadow-xs hover:bg-background',
          )}
        >
          <Icon aria-hidden />
        </Button>
      ))}
    </div>
  );
}
