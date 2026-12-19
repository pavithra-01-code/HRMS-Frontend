import { Badge } from '@/components/ui/badge';

import { usePayrollAuditTrail } from '../hooks/useGlobalPayroll';
import { formatShortDate } from '../utils/status';

export function AuditReconciliationWorkspacePanel() {
  const audit = usePayrollAuditTrail();

  return (
    <div className="flex h-full min-h-[420px] flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div>
          <p className="text-sm font-semibold text-foreground">Audit & Reconciliation</p>
          <p className="text-xs text-muted-foreground">
            Recent Global Payroll activity and calculation traces.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">Phase 15</Badge>
        </div>
      </div>

      <div className="overflow-hidden rounded-md border">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">When</th>
              <th className="px-3 py-2 font-medium">Source</th>
              <th className="px-3 py-2 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {(audit.data ?? []).slice(0, 10).map((row) => (
              <tr key={row.id} className="border-t">
                <td className="px-3 py-2">{formatShortDate(row.createdDate)}</td>
                <td className="px-3 py-2">{row.source}</td>
                <td className="px-3 py-2">{row.action}</td>
              </tr>
            ))}
            {(audit.data ?? []).length === 0 && (
              <tr>
                <td colSpan={3} className="px-3 py-6 text-center text-muted-foreground">
                  No audit activity yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
