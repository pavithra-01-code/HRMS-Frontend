import { MetricCard } from '@/components/common/MetricCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getErrorMessage } from '@/services/api/apiErrorHandler';

import { PayrollOpsShell } from '../components/PayrollOpsShell';
import { usePayrollAccess, usePayrollDashboard, usePayrollDashboardLock } from '../hooks/usePayrollOps';
import { dayLabel, money, payrollStatusTone } from '../utils/format';

const STEPS = [
  'Draft',
  'Processing',
  'Processed',
  'HrVerified',
  'FinanceApproved',
  'Locked',
  'Released',
];

export default function PayrollDashboardPage() {
  const board = usePayrollDashboard();
  const access = usePayrollAccess();
  const lock = usePayrollDashboardLock();
  const data = board.data;
  const show = access.data?.canViewAmounts !== false;
  const status = data?.currentMonthPayrollStatus ?? 'Not Started';
  const stepIndex = STEPS.findIndex((step) => step.toLowerCase() === status.toLowerCase());

  return (
    <PayrollOpsShell
      title="Pay overview"
      description="Current-month payroll status, salary coverage, and recent activity."
      actions={
        access.data?.canApprove ? (
          <Button type="button" variant="outline" disabled={lock.isPending} onClick={() => lock.mutate()}>
            Lock period
          </Button>
        ) : null
      }
    >
      {board.isLoading ? <LoadingState variant="page" /> : null}
      {board.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(board.error)}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Employees" value={String(data?.totalEmployees ?? '—')} />
        <Stat label="Salary configured" value={String(data?.employeesWithSalaryConfigured ?? '—')} />
        <Stat
          label="Without salary"
          value={String(data?.employeesWithoutSalaryConfigured ?? '—')}
        />
        <Stat label="Pending approvals" value={String(data?.pendingPayrollApprovals ?? '—')} />
        <Stat label="Gross (month)" value={money(data?.totalGrossPay, show)} />
        <Stat label="Net (month)" value={money(data?.totalNetPay, show)} />
        <div className="sm:col-span-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Current month status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <StatusBadge label={status} tone={payrollStatusTone(status)} />
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Lifecycle</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="flex flex-wrap gap-2">
            {STEPS.map((step, index) => (
              <li
                key={step}
                className={`rounded-md border px-3 py-1.5 text-sm ${
                  index <= stepIndex ? 'border-primary/40 bg-primary/10 text-primary' : 'text-muted-foreground'
                }`}
              >
                {index + 1}. {step}
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent activity</CardTitle>
        </CardHeader>
        <CardContent>
          {(data?.recentActivities.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">No recent payroll activity.</p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {data?.recentActivities.map((item) => (
                <li key={item.id} className="flex flex-wrap justify-between gap-2 px-4 py-3 text-sm">
                  <span>
                    {item.actionType} · {item.actionStatus}
                    {item.reason ? ` — ${item.reason}` : ''}
                  </span>
                  <span className="text-muted-foreground">{dayLabel(item.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </PayrollOpsShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return <MetricCard label={label} value={value} tone="neutral" />;
}
