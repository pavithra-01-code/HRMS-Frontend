import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import type { SettlementLine } from '../types/offboarding.types';
import { settlementTotals } from '../utils/exitProgress';

/** The full and final statement: earnings, deductions and the net amount payable. */
export function SettlementStatement({ lines }: { lines: SettlementLine[] }) {
  const format = useFormatters();
  const totals = settlementTotals(lines);
  const groups = [
    { title: 'Earnings', kind: 'EARNING', total: totals.earnings },
    { title: 'Deductions', kind: 'DEDUCTION', total: totals.deductions },
  ] as const;

  return (
    <div className="overflow-hidden rounded-lg border text-[13px]">
      {groups.map((group) => (
        <div key={group.kind} className="border-b">
          <p className="bg-muted/40 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            {group.title}
          </p>
          <ul className="divide-y">
            {lines
              .filter((line) => line.kind === group.kind)
              .map((line) => (
                <li key={line.key} className="flex items-center justify-between gap-4 px-3 py-2">
                  <span className="min-w-0">{line.label}</span>
                  <span
                    className={cn(
                      'shrink-0 tabular-nums',
                      group.kind === 'DEDUCTION' && 'text-destructive',
                    )}
                  >
                    {group.kind === 'DEDUCTION' && '− '}
                    {format.currency(line.amount)}
                  </span>
                </li>
              ))}
          </ul>
          <p className="flex justify-between border-t px-3 py-2 text-xs font-medium text-muted-foreground">
            <span>Total {group.title.toLowerCase()}</span>
            <span className="tabular-nums">{format.currency(group.total)}</span>
          </p>
        </div>
      ))}
      {totals.net < 0 ? (
        <p className="flex items-center justify-between bg-destructive/5 px-3 py-3 font-semibold">
          <span>Recoverable from employee</span>
          <span className="text-base text-destructive tabular-nums">
            {format.currency(-totals.net)}
          </span>
        </p>
      ) : (
        <p className="flex items-center justify-between bg-primary/5 px-3 py-3 font-semibold">
          <span>Net payable</span>
          <span className="text-base text-primary tabular-nums">{format.currency(totals.net)}</span>
        </p>
      )}
    </div>
  );
}
