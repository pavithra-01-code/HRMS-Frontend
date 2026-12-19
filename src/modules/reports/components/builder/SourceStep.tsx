import {
  BriefcaseBusiness,
  CalendarCheck,
  CalendarDays,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

import { TONE_STYLES } from '@/components/common/tones';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import { BUILDER_SOURCE_META, type BuilderSource } from '../../constants/reports.constants';
import type { BuilderSourceInfo } from '../../types/reports.types';

const SOURCE_ICONS: Record<BuilderSource, LucideIcon> = {
  EMPLOYEES: Users,
  ATTENDANCE: CalendarCheck,
  LEAVE: CalendarDays,
  PAYROLL: Wallet,
  RECRUITMENT: BriefcaseBusiness,
};

interface SourceStepProps {
  sources: readonly BuilderSourceInfo[];
  value: BuilderSource;
  onChange: (source: BuilderSourceInfo) => void;
}

export function SourceStep({ sources, value, onChange }: SourceStepProps) {
  const format = useFormatters();
  return (
    <div
      role="radiogroup"
      aria-label="Data source"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
    >
      {sources.map((info) => {
        const meta = BUILDER_SOURCE_META[info.source];
        const Icon = SOURCE_ICONS[info.source];
        const selected = info.source === value;
        return (
          <button
            key={info.source}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(info)}
            className={cn(
              'flex min-w-0 items-start gap-3 rounded-xl border p-4 text-left transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              selected && 'border-primary bg-primary/5 ring-1 ring-primary',
            )}
          >
            <span
              className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-lg',
                TONE_STYLES[meta.tone].soft,
              )}
            >
              <Icon className="size-[18px]" aria-hidden />
            </span>
            <span className="min-w-0 space-y-0.5">
              <span className="block text-[13px] font-semibold">{meta.label}</span>
              <span className="block text-xs text-muted-foreground">{meta.description}</span>
              <span className="block text-xs text-muted-foreground tabular-nums">
                {format.number(info.rowCount)} rows · {info.fields.length} fields
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
