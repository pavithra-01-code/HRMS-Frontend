import { SlidersHorizontal } from 'lucide-react';

import { SheetSection, SideSheet } from '@/components/common/SideSheet';
import { TONE_STYLES } from '@/components/common/tones';
import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { usePermission } from '@/hooks/auth/usePermission';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';
import { cn } from '@/utils/cn';

import type { EmployeeBalances, LeavePolicy } from '../types/leave.types';
import { formatDays } from '../utils/leaveBalances';

interface BalanceSheetProps {
  employee: EmployeeBalances | null;
  policies: readonly LeavePolicy[];
  onOpenChange: (open: boolean) => void;
  onAdjust: (employee: EmployeeBalances) => void;
}

const COLUMNS = ['Opening', 'Accrued', 'Adjusted', 'Used', 'Pending', 'Available'] as const;

export function BalanceSheet({ employee, policies, onOpenChange, onAdjust }: BalanceSheetProps) {
  const format = useFormatters();
  const { can } = usePermission();
  const policyName = (code: string) =>
    policies.find((policy) => policy.code === code)?.name ?? code;

  return (
    <SideSheet
      open={employee !== null}
      onOpenChange={onOpenChange}
      width="lg"
      title={employee?.employee.fullName}
      description={employee && `${employee.designation} · ${employee.departmentName}`}
      header={
        employee && (
          <PreviewableEmployeeAvatar
            name={employee.employee.fullName}
            src={employee.employee.avatarUrl}
            size="lg"
            employee={employee.employee}
            designation={employee.designation}
          />
        )
      }
      footer={
        employee &&
        can(PERMISSIONS.LEAVE.MANAGE_BALANCES) && (
          <Button onClick={() => onAdjust(employee)}>
            <SlidersHorizontal aria-hidden />
            Adjust balance
          </Button>
        )
      }
    >
      {employee && (
        <>
          <SheetSection title="Balances this year">
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4 text-xs">Leave type</TableHead>
                    {COLUMNS.map((label) => (
                      <TableHead key={label} className="text-right text-xs last:pr-4">
                        {label}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {policies.map((policy) => {
                    const balance = employee.balances.find((item) => item.code === policy.code);
                    if (!balance) return null;
                    const values = [
                      balance.opening,
                      balance.accrued,
                      balance.adjusted,
                      balance.used,
                      balance.pending,
                    ];
                    return (
                      <TableRow key={policy.code}>
                        <TableCell className="pl-4 text-[13px] font-medium">
                          <span className="flex items-center gap-2">
                            <span
                              className={cn('size-2 rounded-full', TONE_STYLES[policy.tone].solid)}
                              aria-hidden
                            />
                            {policy.name}
                          </span>
                        </TableCell>
                        {values.map((value, index) => (
                          <TableCell
                            key={COLUMNS[index]}
                            className={cn(
                              'text-right text-[13px] tabular-nums',
                              value === 0 && 'text-muted-foreground',
                            )}
                          >
                            {value > 0 && index === 2 ? `+${value}` : value || '—'}
                          </TableCell>
                        ))}
                        <TableCell className="pr-4 text-right text-[13px] font-semibold tabular-nums">
                          {balance.available}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            <p className="text-xs text-muted-foreground">
              Pending days are held against the balance until the request is approved or rejected.
            </p>
          </SheetSection>

          <SheetSection title="Manual adjustments">
            {employee.adjustments.length ? (
              <ul className="divide-y rounded-lg border">
                {employee.adjustments.map((adjustment) => (
                  <li key={adjustment.id} className="flex items-start justify-between gap-3 p-3">
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium">{policyName(adjustment.code)}</p>
                      <p className="text-xs text-muted-foreground">{adjustment.reason}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p
                        className={cn(
                          'text-sm font-semibold tabular-nums',
                          adjustment.days > 0 ? 'text-success' : 'text-destructive',
                        )}
                      >
                        {adjustment.days > 0 ? '+' : ''}
                        {formatDays(adjustment.days)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {adjustment.by}, {format.date(adjustment.at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                className="rounded-lg border py-8"
                title="No adjustments this year"
                description="Balances only changed through accruals and approved leave."
              />
            )}
          </SheetSection>
        </>
      )}
    </SideSheet>
  );
}
