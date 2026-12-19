import { Download, PauseCircle, PlayCircle } from 'lucide-react';

import { DetailList } from '@/components/common/DetailList';
import { SheetSection, SideSheet } from '@/components/common/SideSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { Button } from '@/components/ui/button';
import { usePermission } from '@/hooks/auth/usePermission';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';
import { printPayslip } from '@/utils/export/payslip';

import { PAYROLL_FLAG_META } from '../constants/payroll.constants';
import type { PayComponent, PayrollEntry, PayrollRun } from '../types/payroll.types';

interface PayslipSheetProps {
  entry: PayrollEntry | null;
  run: PayrollRun | undefined;
  editable: boolean;
  onOpenChange: (open: boolean) => void;
  onToggleHold: (entry: PayrollEntry) => void;
}

function downloadPayslip(entry: PayrollEntry, run: PayrollRun, period: string, payDate: string) {
  printPayslip({
    filename: `payslip-${entry.employee.code}-${run.period}.pdf`,
    period,
    payDate,
    employee: {
      name: entry.employee.fullName,
      code: entry.employee.code,
      designation: entry.designation,
      department: entry.departmentName,
    },
    paidDays: entry.payDays,
    daysInMonth: run.daysInMonth,
    lopDays: entry.lopDays,
    details: [
      { label: 'Bank account', value: entry.bankAccount },
      { label: 'Payment mode', value: entry.held ? 'On hold' : 'Bank transfer' },
    ],
    earnings: entry.earnings,
    deductions: entry.deductions,
    employerContributions: entry.employerContributions
      ? [{ label: 'Employer PF and ESI', amount: entry.employerContributions }]
      : [],
  });
}

function ComponentTable({
  title,
  rows,
  total,
  sign,
}: {
  title: string;
  rows: PayComponent[];
  total: number;
  sign: '' | '−';
}) {
  const format = useFormatters();
  return (
    <div className="overflow-hidden rounded-lg border">
      <p className="border-b bg-muted/50 px-4 py-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {title}
      </p>
      <dl className="divide-y">
        {rows.map((row) => (
          <div key={row.key} className="flex justify-between gap-3 px-4 py-2 text-[13px]">
            <dt>{row.label}</dt>
            <dd className="tabular-nums">
              {sign && row.amount ? `${sign} ` : ''}
              {format.currency(row.amount)}
            </dd>
          </div>
        ))}
        <div className="flex justify-between gap-3 px-4 py-2 text-[13px] font-semibold">
          <dt>Total</dt>
          <dd className="tabular-nums">
            {sign && total ? `${sign} ` : ''}
            {format.currency(total)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function PayslipSheet({
  entry,
  run,
  editable,
  onOpenChange,
  onToggleHold,
}: PayslipSheetProps) {
  const format = useFormatters();
  const { can } = usePermission();
  const period = run ? format.pattern(`${run.period}-01`, 'MMMM yyyy') : '';

  return (
    <SideSheet
      open={entry !== null}
      onOpenChange={onOpenChange}
      width="lg"
      title={entry?.employee.fullName}
      description={entry && `${entry.designation} · ${entry.departmentName}`}
      header={
        entry && (
          <div className="flex items-center gap-3">
            <PreviewableEmployeeAvatar
              name={entry.employee.fullName}
              src={entry.employee.avatarUrl}
              size="lg"
              employee={entry.employee}
              designation={entry.designation}
            />
            <div className="flex flex-wrap gap-1.5">
              {entry.flags.map((flag) => (
                <StatusBadge
                  key={flag}
                  tone={PAYROLL_FLAG_META[flag].tone}
                  label={PAYROLL_FLAG_META[flag].label}
                />
              ))}
            </div>
          </div>
        )
      }
      footer={
        entry && (
          <>
            {editable && can(PERMISSIONS.PAYROLL.PROCESS) && (
              <Button
                variant={entry.held ? 'default' : 'outline'}
                onClick={() => onToggleHold(entry)}
              >
                {entry.held ? <PlayCircle aria-hidden /> : <PauseCircle aria-hidden />}
                {entry.held ? 'Release salary' : 'Hold salary'}
              </Button>
            )}
            {run && (
              <Button
                variant="outline"
                onClick={() => downloadPayslip(entry, run, period, format.date(run.payDate))}
              >
                <Download aria-hidden />
                Download payslip
              </Button>
            )}
          </>
        )
      }
    >
      {entry && run && (
        <>
          <div className="rounded-xl bg-brand-gradient p-5 text-primary-foreground">
            <p className="text-xs font-medium opacity-90">Net pay · {period}</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
              {format.currency(entry.net)}
            </p>
            <p className="mt-1 text-xs opacity-90">
              {entry.held
                ? `On hold${entry.holdReason ? ` · ${entry.holdReason}` : ''}`
                : `Credited to ${entry.bankAccount} on ${format.date(run.payDate)}`}
            </p>
          </div>

          <DetailList
            items={[
              { label: 'Employee code', value: entry.employee.code },
              { label: 'Pay period', value: period },
              { label: 'Paid days', value: `${entry.payDays} of ${run.daysInMonth}` },
              {
                label: 'Loss of pay',
                value: entry.lopDays ? `${entry.lopDays} days` : 'None',
              },
              {
                label: 'Last month net',
                value: entry.previousNet ? format.currency(entry.previousNet) : 'First payroll',
              },
              {
                label: 'Employer contributions',
                value: format.currency(entry.employerContributions),
              },
            ]}
          />

          <SheetSection title="Salary statement">
            <div className="grid gap-4 sm:grid-cols-2">
              <ComponentTable title="Earnings" rows={entry.earnings} total={entry.gross} sign="" />
              <ComponentTable
                title="Deductions"
                rows={entry.deductions}
                total={entry.totalDeductions}
                sign="−"
              />
            </div>
          </SheetSection>
        </>
      )}
    </SideSheet>
  );
}
