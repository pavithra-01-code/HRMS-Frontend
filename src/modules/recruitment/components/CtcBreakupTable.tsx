import { Fragment } from 'react';

import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import type { CtcBreakup, CtcComponent } from '../utils/ctcBreakup';

interface CtcBreakupTableProps {
  breakup: CtcBreakup;
  className?: string;
}

/** Salary structure as the candidate sees it in the offer annexure. */
export function CtcBreakupTable({ breakup, className }: CtcBreakupTableProps) {
  const format = useFormatters();
  const groups: Array<{ title: string; lines: CtcComponent[] }> = [
    { title: 'Monthly earnings', lines: breakup.earnings },
    { title: 'Employer contributions', lines: breakup.benefits },
    ...(breakup.variable ? [{ title: 'Variable pay', lines: [breakup.variable] }] : []),
  ];

  return (
    <div className={cn('overflow-x-auto rounded-lg border', className)}>
      <table className="w-full min-w-[22rem] text-[13px]">
        <thead className="bg-muted/60 text-xs text-muted-foreground">
          <tr>
            <th className="px-3 py-2 text-left font-medium">Component</th>
            <th className="px-3 py-2 text-right font-medium">Monthly</th>
            <th className="px-3 py-2 text-right font-medium">Annual</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {groups.map((group) => (
            <Fragment key={group.title}>
              <tr className="border-t">
                <th
                  colSpan={3}
                  scope="colgroup"
                  className="bg-muted/25 px-3 py-1.5 text-left text-[11px] font-semibold tracking-wide text-muted-foreground uppercase"
                >
                  {group.title}
                </th>
              </tr>
              {group.lines.map((line) => (
                <tr key={line.key} className="border-t">
                  <td className="px-3 py-2">{line.label}</td>
                  <td className="px-3 py-2 text-right">{format.currency(line.monthly)}</td>
                  <td className="px-3 py-2 text-right">{format.currency(line.annual)}</td>
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
        <tfoot className="border-t bg-primary/5 font-semibold">
          <tr>
            <td className="px-3 py-2.5">Total cost to company</td>
            <td className="px-3 py-2.5 text-right">{format.currency(breakup.total / 12)}</td>
            <td className="px-3 py-2.5 text-right text-primary">
              {format.currency(breakup.total)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
