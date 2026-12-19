import { Check } from 'lucide-react';

import { cn } from '@/utils/cn';

export const APPLICATION_STEPS = [
  'Job Details',
  'Create Account',
  'Resume',
  'My Information',
  'My Experience',
  'Application Questions',
  'Disclosures',
  'Review & Submit',
] as const;

type StepState = 'done' | 'current' | 'upcoming';

function stateFor(number: number, activeStep: number): StepState {
  if (number < activeStep) return 'done';
  if (number === activeStep) return 'current';
  return 'upcoming';
}

function circleClass(state: StepState) {
  if (state === 'current') {
    return 'bg-[#f2c138] text-[#11151e] font-bold shadow-[0_0_18px_rgba(242,193,56,0.32)]';
  }
  if (state === 'done') {
    return 'bg-[#22c55e] text-white font-semibold';
  }
  return 'bg-[#1a2232] text-[#d5deea] border border-[#3a4962] font-medium';
}

function labelClass(state: StepState) {
  if (state === 'current') return 'font-semibold text-[#f2c138]';
  if (state === 'done') return 'text-[#d5deea]';
  return 'text-[#b9c5d8]';
}

/** Horizontal application progress. `activeStep` is 1–8; values above 8 mark every step complete. */
export function ApplicationProgressStepper({
  activeStep,
  className,
}: {
  activeStep: number;
  className?: string;
}) {
  const current = Math.max(0, activeStep);
  const segments = APPLICATION_STEPS.length - 1;
  const completedSpans = Math.max(0, Math.min(segments, current - 1));
  const fillPercent = (completedSpans / segments) * 100;
  const hasNextFade = current >= 1 && current <= segments;
  const fadeStartPercent = ((current - 1) / segments) * 100;
  const segmentWidthPercent = 100 / segments;

  return (
    <div className={className}>
      <ol className="relative hidden lg:grid lg:grid-cols-8">
        <span className="absolute top-[18px] right-[6.25%] left-[6.25%] h-px bg-[#2c3a50]" aria-hidden />
        {completedSpans > 0 ? (
          <span
            className="absolute top-[18px] left-[6.25%] h-px bg-[#f2c138]"
            style={{ width: `calc((100% - 12.5%) * ${fillPercent / 100})` }}
            aria-hidden
          />
        ) : null}
        {hasNextFade ? (
          <span
            className="absolute top-[18px] h-px bg-gradient-to-r from-[#f2c138]/85 via-[#8b7636]/55 to-transparent"
            style={{
              left: `calc(6.25% + (100% - 12.5%) * ${fadeStartPercent / 100})`,
              width: `calc((100% - 12.5%) * ${segmentWidthPercent / 100})`,
            }}
            aria-hidden
          />
        ) : null}
        {APPLICATION_STEPS.map((label, index) => {
          const number = index + 1;
          const state = stateFor(number, current);
          return (
            <li key={label} className="relative flex flex-col items-center px-1.5 text-center">
              <span
                className={cn(
                  'relative z-10 flex size-9 items-center justify-center rounded-full text-[13px]',
                  circleClass(state),
                )}
                aria-current={state === 'current' ? 'step' : undefined}
              >
                {state === 'done' ? <Check className="size-4" aria-hidden /> : number}
              </span>
              <span className={cn('mt-2.5 max-w-[6.25rem] text-[12.5px] leading-[1.35]', labelClass(state))}>
                {label}
              </span>
            </li>
          );
        })}
      </ol>

      <ol className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-4 lg:hidden">
        {APPLICATION_STEPS.map((label, index) => {
          const number = index + 1;
          const state = stateFor(number, current);
          return (
            <li key={label} className="flex items-center gap-2.5">
              <span
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-full text-xs',
                  circleClass(state),
                )}
                aria-current={state === 'current' ? 'step' : undefined}
              >
                {state === 'done' ? <Check className="size-3.5" aria-hidden /> : number}
              </span>
              <span className={cn('text-xs leading-snug', labelClass(state))}>{label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function ApplicationProgressCard({
  activeStep,
  className,
}: {
  activeStep: number;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'rounded-2xl border border-[#223047] bg-[#0b1220] px-5 py-5 shadow-[0_8px_28px_rgba(0,0,0,0.28)] sm:px-7 sm:py-6',
        className,
      )}
    >
      <h2 className="text-[15px] font-semibold tracking-tight text-white">Application Progress</h2>
      <ApplicationProgressStepper activeStep={activeStep} className="mt-5" />
    </section>
  );
}
