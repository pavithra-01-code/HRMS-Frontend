import { Badge } from '@/components/ui/badge';

import { useGlobalPayrollPayslips } from '../hooks/useGlobalPayroll';
import { formatShortDate } from '../utils/status';

export function PayslipsWorkspacePanel() {
  const payslips = useGlobalPayrollPayslips();

  return (
    <div className="flex h-full min-h-[420px] flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div>
          <p className="text-sm font-semibold text-foreground">Payslips</p>
          <p className="text-xs text-muted-foreground">Outputs generated from Locked/Released runs.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">Phase 14</Badge>
        </div>
      </div>

      <div className="overflow-hidden rounded-md border">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Legal entity</th>
              <th className="px-3 py-2 font-medium">Period</th>
              <th className="px-3 py-2 font-medium">Net</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Updated</th>
            </tr>
          </thead>
          <tbody>
            {(payslips.data ?? []).slice(0, 10).map((row) => (
              <tr key={row.id} className="border-t">
                <td className="px-3 py-2">{row.legalEntityName ?? row.legalEntityId}</td>
                <td className="px-3 py-2 text-xs text-muted-foreground">
                  {formatShortDate(row.periodStart)} – {formatShortDate(row.periodEnd)}
                </td>
                <td className="px-3 py-2 tabular-nums">{row.netPay}</td>
                <td className="px-3 py-2">{row.status}</td>
                <td className="px-3 py-2 text-xs text-muted-foreground">
                  {formatShortDate(row.createdDate)}
                </td>
              </tr>
            ))}
            {!payslips.isLoading && (payslips.data ?? []).length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-sm text-muted-foreground">
                  No payslips yet for this company.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
