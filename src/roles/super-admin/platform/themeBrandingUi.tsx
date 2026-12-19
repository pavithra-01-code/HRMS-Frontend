import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
  size = 'default',
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  size?: 'default' | 'sm';
}) {
  return (
    <div
      role="group"
      className={cn(
        'inline-flex flex-wrap gap-1 rounded-xl border bg-card/70 p-1',
        size === 'sm' && 'text-xs',
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'rounded-lg px-3 py-1.5 font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground',
              size === 'sm' && 'px-2 py-1',
              active && 'bg-primary/12 font-semibold text-primary shadow-sm',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
      {children}
    </p>
  );
}

export const BRAND_GRADIENT =
  'linear-gradient(90deg, #D4A03C 0%, #E7C050 33%, #C58C30 66%, #BE802B 100%)';
