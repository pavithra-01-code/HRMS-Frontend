import { formatDayLabel } from '@/modules/ess/utils/dates';
import type { ExitContext } from '@/services/hrms/workspace';

type Props = {
  context: ExitContext;
  lastWorkingDate: string;
  reason: string;
  noticeDays: number;
  attachmentCount: number;
  caseNumber?: string | null;
};

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border/60 py-2 last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="max-w-[60%] text-right text-sm font-medium">{value}</span>
    </div>
  );
}

export function ExitRequestSummary({
  context,
  lastWorkingDate,
  reason,
  noticeDays,
  attachmentCount,
  caseNumber,
}: Props) {
  const lwd = lastWorkingDate ? formatDayLabel(lastWorkingDate) : '—';
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="text-sm font-semibold">Request summary</p>
      {caseNumber ? (
        <p className="mt-1 text-xs text-muted-foreground">Case {caseNumber}</p>
      ) : null}
      <div className="mt-2">
        <Row
          label="Employee"
          value={`${context.employeeName}${context.employeeCode ? ` (${context.employeeCode})` : ''}`}
        />
        <Row label="Department" value={context.departmentName?.trim() || '—'} />
        <Row label="Last working date" value={lwd} />
        <Row label="Reason for leaving" value={reason || '—'} />
        <Row label="Notice period" value={`${noticeDays} Days`} />
        <Row
          label="Attachments"
          value={attachmentCount === 0 ? 'None' : `${attachmentCount} file${attachmentCount === 1 ? '' : 's'}`}
        />
      </div>
    </div>
  );
}
