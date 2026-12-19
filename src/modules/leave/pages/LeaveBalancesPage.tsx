import { CalendarDays, CalendarPlus, Hourglass, PlaneTakeoff, Wallet } from 'lucide-react';
import { useState } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useDepartmentOptions } from '@/modules/employee';
import { PERMISSIONS } from '@/permissions/permissions';
import { toISODate } from '@/utils/date/parseDate';

import { AccrualHistoryCard } from '../components/AccrualHistoryCard';
import { AdjustBalanceDialog } from '../components/AdjustBalanceDialog';
import { BalanceSheet } from '../components/BalanceSheet';
import { BalancesTable } from '../components/BalancesTable';
import { LeavePolicyCards } from '../components/LeavePolicyCards';
import { LEAVE_ROUTES, LOW_BALANCE_DAYS } from '../constants/leave.constants';
import { useLeaveBalances, useRunAccrual } from '../hooks/useLeaveBalances';
import type { EmployeeBalances } from '../types/leave.types';
import { encashableDays, formatDays, monthlyCredit, totalsOf } from '../utils/leaveBalances';

/** HR-15: every employee's leave balances, monthly accruals and manual adjustments. */
export default function LeaveBalancesPage() {
  const title = useNavItemLabel(LEAVE_ROUTES.balances, 'Leave Balances & Accruals');
  usePageTitle(title);

  const format = useFormatters();
  const { can } = usePermission();
  const overview = useLeaveBalances();
  const departments = useDepartmentOptions();
  const runAccrual = useRunAccrual();
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [adjusting, setAdjusting] = useState<EmployeeBalances | null>(null);
  const [confirmingRun, setConfirmingRun] = useState(false);

  const data = overview.data;
  const employees = data?.employees ?? [];
  const policies = data?.policies ?? [];
  const totals = totalsOf(employees);
  const monthlyPolicies = policies.filter((policy) => policy.accrual === 'MONTHLY');
  const nextPeriodStart = data ? `${data.nextPeriod}-01` : undefined;
  const accrualDue = nextPeriodStart !== undefined && nextPeriodStart <= toISODate(new Date());
  const nextPeriodLabel = nextPeriodStart ? format.pattern(nextPeriodStart, 'MMMM') : '';
  const encashableCodes = new Set(
    policies.filter((policy) => policy.encashable).map((policy) => policy.code),
  );
  const lowBalance = employees.filter((employee) =>
    employee.balances.some(
      (balance) => encashableCodes.has(balance.code) && balance.available < LOW_BALANCE_DAYS,
    ),
  ).length;
  const opened = employees.find((employee) => employee.employee.id === openedId) ?? null;

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Balances by leave type for everyone, the monthly accrual run and manual adjustments."
        actions={
          data &&
          can(PERMISSIONS.LEAVE.MANAGE_BALANCES) &&
          (accrualDue ? (
            <Button onClick={() => setConfirmingRun(true)}>
              <CalendarPlus aria-hidden />
              Run {nextPeriodLabel} accrual
            </Button>
          ) : (
            <Button variant="outline" disabled>
              <CalendarPlus aria-hidden />
              Next accrual on 1 {nextPeriodLabel}
            </Button>
          ))
        }
      />

      <StatGrid>
        <KpiCard
          label="Days available"
          value={format.number(totals.available)}
          icon={CalendarDays}
          tone="primary"
          footnote={`Across ${employees.length} employees`}
        />
        <KpiCard
          label="Days taken this year"
          value={format.number(totals.used)}
          icon={PlaneTakeoff}
          tone="info"
          footnote={
            employees.length
              ? `${(totals.used / employees.length).toFixed(1)} per person on average`
              : ''
          }
        />
        <KpiCard
          label="Pending approval"
          value={format.number(totals.pending)}
          icon={Hourglass}
          tone="warning"
          footnote="Days held against balances"
        />
        <KpiCard
          label="Encashable days"
          value={format.number(encashableDays(employees, policies))}
          icon={Wallet}
          tone="violet"
          footnote={`${lowBalance} people under ${formatDays(LOW_BALANCE_DAYS)} of encashable leave`}
        />
      </StatGrid>

      <QueryState query={overview} loading={<LoadingState variant="page" />}>
        {(loaded) => (
          <>
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
              <LeavePolicyCards policies={loaded.policies} />
              <AccrualHistoryCard runs={loaded.runs} />
            </div>
            <BalancesTable
              employees={loaded.employees}
              policies={loaded.policies}
              departments={departments.data ?? []}
              onOpen={(employee) => setOpenedId(employee.employee.id)}
              onAdjust={setAdjusting}
            />
          </>
        )}
      </QueryState>

      <BalanceSheet
        employee={opened}
        policies={policies}
        onOpenChange={(open) => !open && setOpenedId(null)}
        onAdjust={setAdjusting}
      />
      <AdjustBalanceDialog
        employee={adjusting}
        policies={policies}
        onOpenChange={(open) => !open && setAdjusting(null)}
      />
      <ConfirmDialog
        open={confirmingRun}
        onOpenChange={setConfirmingRun}
        title={`Run the ${nextPeriodLabel} accrual?`}
        description={`Credits ${monthlyPolicies
          .map((policy) => `${formatDays(monthlyCredit(policy))} of ${policy.name.toLowerCase()}`)
          .join(
            ' and ',
          )} to each of the ${employees.length} active employees. This cannot be undone, but individual balances can still be adjusted.`}
        confirmLabel="Run accrual"
        onConfirm={() => data && runAccrual.mutateAsync(data.nextPeriod)}
      />
    </PageTransition>
  );
}
