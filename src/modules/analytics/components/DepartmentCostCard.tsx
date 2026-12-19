import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import type { DepartmentProjection } from '../utils/forecast';

const HEAD = 'h-10 text-[11px] font-medium tracking-wide text-muted-foreground uppercase';

export function DepartmentCostCard({ rows }: { rows: readonly DepartmentProjection[] }) {
  const format = useFormatters();
  const sorted = [...rows].sort((a, b) => b.annualCost - a.annualCost);
  const runRate = rows.reduce((total, row) => total + row.runRate, 0);
  const annual = rows.reduce((total, row) => total + row.annualCost, 0);
  const change = runRate ? Math.round(((annual - runRate) / runRate) * 1000) / 10 : 0;
  const changeText = (value: number) => `${value > 0 ? '+' : ''}${value}%`;

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">Cost by department, next 12 months</CardTitle>
        <CardDescription className="text-[13px]">
          Projected CTC under the current scenario against today's run rate
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className={cn(HEAD, 'pl-6')}>Department</TableHead>
              <TableHead className={cn(HEAD, 'text-right')}>People</TableHead>
              <TableHead className={cn(HEAD, 'text-right')}>Run rate</TableHead>
              <TableHead className={cn(HEAD, 'text-right')}>Projected</TableHead>
              <TableHead className={cn(HEAD, 'pr-6 text-right')}>Change</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sorted.map((row) => (
              <TableRow key={row.id} className="text-[13px]">
                <TableCell className="pl-6 font-medium">{row.name}</TableCell>
                <TableCell className="text-right whitespace-nowrap tabular-nums">
                  {row.headcount} → {row.endHeadcount}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {format.compactCurrency(row.runRate)}
                </TableCell>
                <TableCell className="text-right font-semibold tabular-nums">
                  {format.compactCurrency(row.annualCost)}
                </TableCell>
                <TableCell className="pr-6 text-right tabular-nums">
                  {changeText(row.costChangePct)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow className="text-[13px] font-semibold">
              <TableCell className="pl-6">Total</TableCell>
              <TableCell />
              <TableCell className="text-right tabular-nums">
                {format.compactCurrency(runRate)}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {format.compactCurrency(annual)}
              </TableCell>
              <TableCell className="pr-6 text-right tabular-nums">{changeText(change)}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </CardContent>
    </Card>
  );
}
