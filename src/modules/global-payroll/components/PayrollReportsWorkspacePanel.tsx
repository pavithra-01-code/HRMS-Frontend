import { Badge } from '@/components/ui/badge';

export function PayrollReportsWorkspacePanel() {
  return (
    <div className="flex h-full min-h-[420px] flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div>
          <p className="text-sm font-semibold text-foreground">Payroll Reports</p>
          <p className="text-xs text-muted-foreground">
            Register export and variance summary for Global Payroll runs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">Phase 15</Badge>
        </div>
      </div>
      <div className="flex min-h-[280px] flex-col items-center justify-center rounded-lg border border-dashed px-6 text-center">
        <p className="text-sm text-muted-foreground">
          Select a payroll run from Run Desk, then export Excel/CSV register files from this
          workspace module.
        </p>
      </div>
    </div>
  );
}
