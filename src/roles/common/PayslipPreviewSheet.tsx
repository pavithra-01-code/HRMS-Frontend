import { Download, FileText } from 'lucide-react';

import { DetailList } from '@/components/common/DetailList';
import { SheetSection, SideSheet } from '@/components/common/SideSheet';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import type { PayslipData, PayslipLine } from '@/utils/export/payslip';

const inr = (amount: number) => `₹ ${amount.toLocaleString('en-IN')}`;
const sum = (lines: readonly PayslipLine[]) =>
  lines.reduce((total, line) => total + line.amount, 0);

function LineTable({
  title,
  lines,
  sign,
}: {
  title: string;
  lines: readonly PayslipLine[];
  sign?: '−';
}) {
  const total = sum(lines);
  const prefix = (amount: number) => (sign && amount ? `${sign} ` : '');
  return (
    <div className="overflow-hidden rounded-lg border">
      <p className="flex justify-between gap-3 border-b bg-muted/50 px-4 py-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        <span>{title}</span>
        <span>This month</span>
      </p>
      <dl className="divide-y">
        {lines.map((line) => (
          <div key={line.label} className="flex justify-between gap-3 px-4 py-2 text-[13px]">
            <dt>
              {line.label}
              {line.ytd !== undefined && (
                <span className="block text-[11px] text-muted-foreground">YTD {inr(line.ytd)}</span>
              )}
            </dt>
            <dd className="tabular-nums">
              {prefix(line.amount)}
              {inr(line.amount)}
            </dd>
          </div>
        ))}
        <div className="flex justify-between gap-3 px-4 py-2 text-[13px] font-semibold">
          <dt>Total</dt>
          <dd className="tabular-nums">
            {prefix(total)}
            {inr(total)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

interface PayslipPreviewSheetProps {
  data: PayslipData | null;
  status?: { label: string; tone: StatusTone };
  onOpenChange: (open: boolean) => void;
  onDownload: () => void;
}

/** Read-only payslip with the same figures as the printed PDF. */
export function PayslipPreviewSheet({
  data,
  status,
  onOpenChange,
  onDownload,
}: PayslipPreviewSheetProps) {
  const gross = data ? sum(data.earnings) : 0;
  const deductions = data ? sum(data.deductions) : 0;
  const account = data?.details?.find((item) => item.label === 'Bank account')?.value;

  return (
    <SideSheet
      open={data !== null}
      onOpenChange={onOpenChange}
      width="lg"
      title={data ? `Payslip · ${data.period}` : undefined}
      description={data && `${data.employee.name} · ${data.employee.code}`}
      header={
        data && (
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FileText className="size-5" aria-hidden />
            </span>
            {status && <StatusBadge label={status.label} tone={status.tone} />}
          </div>
        )
      }
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button onClick={onDownload}>
            <Download aria-hidden />
            Download PDF
          </Button>
        </>
      }
    >
      {data && (
        <>
          <div className="rounded-xl bg-brand-gradient p-5 text-primary-foreground">
            <p className="text-xs font-medium opacity-90">Net pay · {data.period}</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
              {inr(gross - deductions)}
            </p>
            <p className="mt-1 text-xs opacity-90">
              Paid on {data.payDate}
              {account ? ` · credited to ${account}` : ''}
            </p>
          </div>

          <DetailList
            items={[
              { label: 'Designation', value: data.employee.designation ?? '—' },
              { label: 'Department', value: data.employee.department ?? '—' },
              {
                label: 'Paid days',
                value: data.daysInMonth
                  ? `${data.paidDays} of ${data.daysInMonth}`
                  : String(data.paidDays),
              },
              { label: 'Loss of pay', value: data.lopDays ? `${data.lopDays} days` : 'None' },
              ...(data.details ?? [])
                .filter((item) => ['PAN', 'UAN', 'Bank name'].includes(item.label))
                .map((item) => ({ label: item.label, value: item.value })),
            ]}
          />

          <SheetSection title="Salary statement">
            <div className="grid gap-4 sm:grid-cols-2">
              <LineTable title="Earnings" lines={data.earnings} />
              <LineTable title="Deductions" lines={data.deductions} sign="−" />
            </div>
          </SheetSection>

          {data.employerContributions && data.employerContributions.length > 0 && (
            <SheetSection title="Employer contributions">
              <LineTable title="Contribution" lines={data.employerContributions} />
            </SheetSection>
          )}
        </>
      )}
    </SideSheet>
  );
}
