import { ProgressBar } from '@/components/common/ProgressBar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import type { DepartmentAttendance } from '../utils/attendanceSummary';

const HEALTHY_RATE = 90;
const WATCH_RATE = 75;

function barClass(rate: number) {
  if (rate >= HEALTHY_RATE) return 'bg-success';
  if (rate >= WATCH_RATE) return 'bg-warning';
  return 'bg-destructive';
}

export function DepartmentAttendanceCard({ rows }: { rows: DepartmentAttendance[] }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">By department</CardTitle>
        <CardDescription className="text-[13px]">
          Attended of expected, excluding leave and weekly offs
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-4">
          {rows.map((row) => (
            <li key={row.departmentId} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="truncate font-medium">{row.departmentName}</span>
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  {row.attended}/{row.expected}
                  <span className="ml-2 font-semibold text-foreground">{row.rate}%</span>
                </span>
              </div>
              <ProgressBar
                value={row.rate}
                label={`${row.departmentName} attendance`}
                barClassName={barClass(row.rate)}
              />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
