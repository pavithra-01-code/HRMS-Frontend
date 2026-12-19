import { StatusBadge } from '@/components/common/StatusBadge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import type { DepartmentEngagement } from '../types/engagement.types';
import { enpsTone, signed } from '../utils/enps';

export function DepartmentScoresCard({
  departments,
}: {
  departments: readonly DepartmentEngagement[];
}) {
  const sorted = [...departments].sort((a, b) => b.enps - a.enps);
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">By department</CardTitle>
        <CardDescription className="text-[13px]">
          eNPS and response rate, latest survey
        </CardDescription>
      </CardHeader>
      <CardContent>
        <table className="w-full text-[13px]">
          <thead>
            <tr className="text-left text-xs text-muted-foreground">
              <th className="pb-2 font-medium">Department</th>
              <th className="pb-2 text-right font-medium">Responses</th>
              <th className="w-20 pb-2 text-right font-medium">eNPS</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {sorted.map((row) => (
              <tr key={row.departmentId}>
                <td className="py-2.5 pr-2 font-medium">{row.departmentName}</td>
                <td className="py-2.5 text-right text-muted-foreground tabular-nums">
                  {row.responseRate}%
                </td>
                <td className="py-2.5 text-right">
                  <StatusBadge
                    className="tabular-nums"
                    tone={enpsTone(row.enps)}
                    label={signed(row.enps)}
                    dot={false}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
