import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { GLOBAL_PAYROLL_ROUTES } from '../constants/globalPayroll.constants';
import { useWorkspaceContext } from '../context/WorkspaceContext';
import { useGlobalPayrollRuns } from '../hooks/useGlobalPayroll';
import { formatShortDate, templateStatusTone } from '../utils/status';
import { StatusBadge } from '@/components/common/StatusBadge';

/** Compact workspace preview — full operations live on the standalone Run Desk page. */
export function PayrollRunDeskWorkspacePanel() {
  const workspace = useWorkspaceContext();
  const runs = useGlobalPayrollRuns(
    workspace.legalEntityId ? { legalEntityId: workspace.legalEntityId } : undefined,
  );

  const deskHref = workspace.legalEntityId
    ? `${GLOBAL_PAYROLL_ROUTES.runDesk}?legalEntityId=${encodeURIComponent(workspace.legalEntityId)}`
    : GLOBAL_PAYROLL_ROUTES.runDesk;

  return (
    <div className="flex h-full min-h-[420px] flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div>
          <p className="text-sm font-semibold text-foreground">Payroll Run Desk</p>
          <p className="text-xs text-muted-foreground">
            Full create wizard, attendance, register, exceptions and lifecycle live on the dedicated
            Run Desk page.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">Operations</Badge>
          <Button asChild size="sm">
            <Link to={deskHref}>
              Open full Run Desk
              <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {!workspace.legalEntityId ? (
        <div className="flex min-h-[280px] items-center justify-center rounded-lg border border-dashed px-6 text-center text-sm text-muted-foreground">
          Select a legal entity to preview recent payroll runs, or open the full Run Desk.
        </div>
      ) : (
        <div className="overflow-hidden rounded-md border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Period</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Employees</th>
                <th className="px-3 py-2 font-medium">Net</th>
              </tr>
            </thead>
            <tbody>
              {(runs.data ?? []).slice(0, 8).map((row) => (
                <tr key={row.id} className="border-t">
                  <td className="px-3 py-2">
                    {formatShortDate(row.periodStart)} – {formatShortDate(row.periodEnd)}
                  </td>
                  <td className="px-3 py-2">
                    <StatusBadge label={row.status} tone={templateStatusTone(row.status)} />
                  </td>
                  <td className="px-3 py-2">{row.employeeCount}</td>
                  <td className="px-3 py-2">{row.totalNet.toLocaleString()}</td>
                </tr>
              ))}
              {(runs.data ?? []).length === 0 && (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-center text-muted-foreground">
                    No runs for this legal entity yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
