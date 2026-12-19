import { ProgressBar } from '@/components/common/ProgressBar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { CYCLE_PHASE_META, type CyclePhase } from '../constants/performance.constants';
import type { DepartmentProgress } from '../utils/cycleProgress';

interface DepartmentProgressCardProps {
  phase: CyclePhase;
  rows: readonly DepartmentProgress[];
}

export function DepartmentProgressCard({ phase, rows }: DepartmentProgressCardProps) {
  const closed = phase === 'CLOSED';
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">By department</CardTitle>
        <CardDescription className="text-[13px]">
          {closed
            ? 'Everyone reviewed in this cycle'
            : `${CYCLE_PHASE_META[phase].label} completion, slowest first`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-4">
          {rows.map((row) => {
            const percent = row.total ? Math.round((row.done / row.total) * 100) : 0;
            return (
              <li key={row.departmentId} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-[13px]">
                  <span className="truncate font-medium">{row.departmentName}</span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {row.done}/{row.total} · {percent}%
                  </span>
                </div>
                <ProgressBar value={percent} label={`${row.departmentName} completion`} />
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
