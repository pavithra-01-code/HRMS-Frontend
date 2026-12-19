import { StatusBadge } from '@/components/common/StatusBadge';
import { cn } from '@/utils/cn';

import { PAYROLL_FLAG_META, PAYROLL_FLAGS } from '../constants/payroll.constants';
import type { PayrollEntry } from '../types/payroll.types';

interface AttentionStripProps {
  entries: readonly PayrollEntry[];
  selected?: string;
  onSelect: (flag: string | undefined) => void;
}

/** One tile per payroll flag; picking a tile filters the register below. */
export function AttentionStrip({ entries, selected, onSelect }: AttentionStripProps) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {PAYROLL_FLAGS.map((flag) => {
        const meta = PAYROLL_FLAG_META[flag];
        const count = entries.filter((entry) => entry.flags.includes(flag)).length;
        const active = selected === flag;
        return (
          <button
            key={flag}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(active ? undefined : flag)}
            className={cn(
              'rounded-xl border bg-card p-4 text-left shadow-xs transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              active && 'border-primary ring-1 ring-primary',
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-[13px] font-medium">{meta.label}</p>
              <StatusBadge
                className="shrink-0 tabular-nums"
                tone={count ? meta.tone : 'neutral'}
                label={String(count)}
                dot={false}
              />
            </div>
            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{meta.hint}</p>
          </button>
        );
      })}
    </div>
  );
}
