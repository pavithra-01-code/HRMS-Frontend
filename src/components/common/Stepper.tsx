import { Check } from 'lucide-react';

import { cn } from '@/utils/cn';

export interface StepperStep {
  key: string;
  label: string;
  description?: string;
}

interface StepperProps {
  steps: readonly StepperStep[];
  /** Index of the current step; earlier steps show as done. */
  current: number;
  /** `compact` stacks labels under the markers so many steps fit in a side sheet. */
  variant?: 'default' | 'compact';
  className?: string;
}

function StepMarker({ index, done, active }: { index: number; done: boolean; active: boolean }) {
  return (
    <span
      className={cn(
        'relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border bg-card text-sm font-semibold',
        done && 'border-transparent bg-success text-success-foreground',
        active && 'border-transparent bg-primary text-primary-foreground',
        !done && !active && 'text-muted-foreground',
      )}
    >
      {done ? <Check className="size-4" aria-hidden /> : index + 1}
    </span>
  );
}

/** Horizontal progress through a multi-step flow; scrolls sideways on narrow screens. */
export function Stepper({ steps, current, variant = 'default', className }: StepperProps) {
  if (variant === 'compact') {
    return (
      <ol className={cn('flex', className)} aria-label="Progress">
        {steps.map((step, index) => {
          const done = index < current;
          const active = index === current;
          return (
            <li
              key={step.key}
              aria-current={active ? 'step' : undefined}
              className="relative flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center"
            >
              {index < steps.length - 1 && (
                <span
                  className={cn(
                    'absolute top-4 left-1/2 h-px w-full',
                    done ? 'bg-success' : 'bg-border',
                  )}
                  aria-hidden
                />
              )}
              <StepMarker index={index} done={done} active={active} />
              <span
                className={cn(
                  'line-clamp-2 w-full px-0.5 text-xs leading-tight font-semibold',
                  !done && !active && 'text-muted-foreground',
                )}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <ol className={cn('flex gap-2 overflow-x-auto pb-1', className)} aria-label="Progress">
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li
            key={step.key}
            aria-current={active ? 'step' : undefined}
            className="flex min-w-36 flex-1 items-center gap-3"
          >
            <StepMarker index={index} done={done} active={active} />
            <span className="min-w-0">
              <span
                className={cn(
                  'block truncate text-[13px] font-semibold',
                  !done && !active && 'text-muted-foreground',
                )}
              >
                {step.label}
              </span>
              {step.description && (
                <span className="block truncate text-xs text-muted-foreground">
                  {step.description}
                </span>
              )}
            </span>
            {index < steps.length - 1 && (
              <span
                className={cn('hidden h-px flex-1 lg:block', done ? 'bg-success' : 'bg-border')}
                aria-hidden
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
