import { Download } from 'lucide-react';
import { useMemo } from 'react';

import aetramLogo from '@/assets/images/brand/aetram-logo.png';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { GlobalPayrollPayslipDetail } from '@/services/hrms/globalPayroll';

import { countryFlagEmoji, formatShortDate } from '../utils/status';

type SlipLineItem = { code?: string; name?: string; amount?: number };

function monthLabel(value?: string | null) {
  if (!value) return '—';
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value.slice(0, 7);
  return date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

function fmtSlipAmount(val: number | undefined | null) {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '0.00';
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function displayLegalEntityName(name?: string | null) {
  const value = (name || '').trim();
  if (!value) return 'AETRAM Business Solutions';
  if (/aetram technologies uae/i.test(value) || /^aetram-ae$/i.test(value)) {
    return 'AETRAM Business Solutions';
  }
  return value;
}

export function GlobalPayslipPreviewCard({
  slip,
  countryCode,
  onDownload,
  showDownload = true,
}: {
  slip: GlobalPayrollPayslipDetail;
  countryCode?: string | null;
  onDownload?: (id: string) => void | Promise<void>;
  showDownload?: boolean;
}) {
  const parsed = useMemo(() => {
    try {
      return JSON.parse(slip.contentJson) as Record<string, unknown>;
    } catch {
      return null;
    }
  }, [slip.contentJson]);

  const attendance = useMemo(() => {
    const raw = parsed?.attendanceSummary;
    if (!raw) return null;
    if (typeof raw === 'string') {
      try {
        return JSON.parse(raw) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
    return raw as Record<string, unknown>;
  }, [parsed]);

  const earnings: SlipLineItem[] = Array.isArray(parsed?.earnings)
    ? (parsed.earnings as SlipLineItem[])
    : [];
  const deductions: SlipLineItem[] = Array.isArray(parsed?.deductions)
    ? (parsed.deductions as SlipLineItem[])
    : [];

  const gross = Number(parsed?.gross ?? slip.grossPay ?? 0);
  const totalDeductions = Number(parsed?.totalDeductions ?? slip.totalDeductions ?? 0);
  const netPay = Number(parsed?.net ?? slip.netPay ?? 0);

  const findEarning = (codes: string[]) => {
    const hit = earnings.find((e) =>
      codes.some(
        (c) =>
          (e.code || '').toUpperCase().includes(c) ||
          (e.name || '').toUpperCase().includes(c),
      ),
    );
    return hit ? Number(hit.amount ?? 0) : 0;
  };

  const basicAmt = findEarning(['BASIC']);
  const hraAmt = findEarning(['HRA', 'HOUSE RENT']);
  const bonusAmt = findEarning(['BONUS', 'STATUTORY BONUS']);
  const specialAmt = findEarning(['SPECIAL']);
  const othersAmt = Math.max(0, gross - (basicAmt + hraAmt + bonusAmt + specialAmt));

  const displayEarnings: { label: string; amount: number }[] =
    earnings.length > 0
      ? earnings.map((e) => ({ label: e.name || e.code || 'Earning', amount: Number(e.amount ?? 0) }))
      : [
          { label: 'Basic', amount: basicAmt },
          { label: 'HRA', amount: hraAmt },
          { label: 'Statutory Bonus', amount: bonusAmt },
          { label: 'Special Allowance', amount: specialAmt },
          { label: 'Other Allowance', amount: othersAmt },
        ];

  const displayDeductions: { label: string; amount: number }[] =
    deductions.length > 0
      ? deductions.map((d) => ({
          label: d.name || d.code || 'Deduction',
          amount: Number(d.amount ?? 0),
        }))
      : [
          { label: 'PF', amount: 0 },
          { label: 'ESI', amount: 0 },
          { label: 'Professional Tax', amount: 0 },
          { label: 'VPF', amount: 0 },
          { label: 'TDS', amount: 0 },
          { label: 'Other Deductions', amount: 0 },
        ];

  const maxRows = Math.max(displayEarnings.length, displayDeductions.length);

  const workingDays = Number(attendance?.workingDays ?? attendance?.WorkingDays ?? 30);
  const presentDays = Number(attendance?.presentDays ?? attendance?.PresentDays ?? workingDays);
  const paidLeave = Number(attendance?.paidLeaveDays ?? attendance?.PaidLeaveDays ?? 0);
  const unpaidLeave = Number(attendance?.unpaidLeaveDays ?? attendance?.UnpaidLeaveDays ?? 0);
  const totalLeave = paidLeave + unpaidLeave;

  const isUae = (countryCode || '').toUpperCase() === 'AE' || slip.currencyCode === 'AED';
  const legalEntityLabel = displayLegalEntityName(slip.legalEntityName);

  const handleDownload = () => {
    if (onDownload) {
      void onDownload(slip.id);
      return;
    }
  };

  if (isUae) {
    const uaeEarnings =
      earnings.length > 0
        ? earnings.map((e) => ({
            label: e.name || e.code || 'Earning',
            amount: Number(e.amount ?? 0),
          }))
        : [{ label: 'Basic Salary', amount: gross }];
    const uaeDeductions =
      deductions.length > 0
        ? deductions.map((d) => ({
            label: d.name || d.code || 'Deduction',
            amount: Number(d.amount ?? 0),
          }))
        : [{ label: 'Personal Income Tax (UAE)', amount: 0 }];

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge variant="outline">
              {countryFlagEmoji('AE')} UAE · AED
            </Badge>
            <StatusBadge
              label={slip.status}
              tone={slip.status === 'Released' ? 'success' : 'warning'}
            />
            {slip.releasedAt ? (
              <span className="text-xs text-muted-foreground">
                Released {formatShortDate(slip.releasedAt)}
              </span>
            ) : null}
          </div>
          {showDownload && onDownload ? (
            <Button type="button" size="sm" variant="outline" onClick={handleDownload}>
              <Download className="mr-1.5 size-3.5" />
              Download PDF
            </Button>
          ) : null}
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-md">
          <div className="border-b border-slate-200 bg-white px-6 py-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <img
                  src={aetramLogo}
                  alt="AETRAM"
                  className="h-9 w-auto object-contain"
                />
                <div className="hidden h-9 w-px bg-slate-200 sm:block" />
                <div>
                  <h3 className="text-base font-semibold tracking-tight text-slate-900">
                    {legalEntityLabel}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Business Bay, Bay Square, Building 4, Dubai, United Arab Emirates
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-slate-900">
                  Salary Statement · {monthLabel(slip.periodStart)}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {formatShortDate(slip.periodStart)} – {formatShortDate(slip.periodEnd)}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-5 bg-white p-6">
            <div className="grid gap-6 rounded-xl border border-slate-200 bg-white p-5 text-xs md:grid-cols-2">
              <div className="space-y-2">
                <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Employee Information
                </p>
                <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                  <span className="text-slate-500">Employee Name</span>
                  <span className="font-semibold text-slate-900">
                    {String(parsed?.employeeName || slip.employeeName || '—')}
                  </span>
                </div>
                <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                  <span className="text-slate-500">Employee ID</span>
                  <span className="font-semibold text-slate-900">
                    {String(parsed?.employeeCode || slip.employeeCode || '—')}
                  </span>
                </div>
                <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                  <span className="text-slate-500">Designation</span>
                  <span className="font-semibold text-slate-900">
                    {String(parsed?.designation || '—')}
                  </span>
                </div>
                <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                  <span className="text-slate-500">Emirate / Location</span>
                  <span className="font-semibold text-slate-900">
                    {String(parsed?.location || 'Dubai, United Arab Emirates')}
                  </span>
                </div>
                <div className="flex justify-between gap-2 pt-0.5">
                  <span className="text-slate-500">Date of Joining</span>
                  <span className="font-semibold text-slate-900">
                    {String(parsed?.dateOfJoining || '—')}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  UAE WPS & Attendance Details
                </p>
                <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                  <span className="text-slate-500">Emirates ID</span>
                  <span className="font-mono font-medium text-slate-900">
                    {String(parsed?.emiratesId || '—')}
                  </span>
                </div>
                <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                  <span className="text-slate-500">MOHRE / Labor Card</span>
                  <span className="font-mono font-medium text-slate-900">
                    {String(parsed?.mohreNumber || '—')}
                  </span>
                </div>
                <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                  <span className="text-slate-500">IBAN (WPS Transfer)</span>
                  <span className="font-mono font-medium text-slate-900">
                    {String(parsed?.iban || '—')}
                  </span>
                </div>
                <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                  <span className="text-slate-500">Bank</span>
                  <span className="font-semibold text-slate-900">
                    {String(parsed?.bankName || 'Emirates NBD')}
                  </span>
                </div>
                <div className="flex justify-between gap-2 pt-0.5">
                  <span className="text-slate-500">Attendance (Worked / Working)</span>
                  <span className="font-semibold tabular-nums text-slate-900">
                    {presentDays} / {workingDays} days
                    {totalLeave > 0 ? ` · Leave: ${totalLeave}` : ''}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <span>Earnings</span>
                  <span>Amount (AED)</span>
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  {uaeEarnings.map((row, i) => (
                    <div key={i} className="flex items-center justify-between px-4 py-2.5">
                      <span className="text-slate-700">{row.label}</span>
                      <span className="font-semibold tabular-nums text-slate-900">
                        {fmtSlipAmount(row.amount)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between px-4 py-3 font-bold text-slate-900">
                    <span>Total Earnings</span>
                    <span className="tabular-nums">AED {fmtSlipAmount(gross)}</span>
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <span>Deductions</span>
                  <span>Amount (AED)</span>
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  {uaeDeductions.map((row, i) => (
                    <div key={i} className="flex items-center justify-between px-4 py-2.5">
                      <span className="text-slate-700">{row.label}</span>
                      <span className="font-semibold tabular-nums text-slate-900">
                        {fmtSlipAmount(row.amount)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between px-4 py-3 font-bold text-slate-900">
                    <span>Total Deductions</span>
                    <span className="tabular-nums">AED {fmtSlipAmount(totalDeductions)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Net Pay
              </span>
              <span className="text-lg font-bold tabular-nums text-slate-900">
                AED {fmtSlipAmount(netPay)}
              </span>
            </div>

            <div className="border-t border-slate-200 pt-4 text-center text-xs text-slate-500">
              This is a computer-generated UAE WPS salary statement issued by{' '}
              <strong className="text-slate-700">{legalEntityLabel}</strong> and does not require a
              physical signature.
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="outline">
            {countryFlagEmoji(countryCode)} {countryCode || 'IN'} · {slip.currencyCode}
          </Badge>
          <StatusBadge label={slip.status} tone={slip.status === 'Released' ? 'success' : 'warning'} />
          {slip.releasedAt ? (
            <span className="text-xs text-muted-foreground">
              Released {formatShortDate(slip.releasedAt)}
            </span>
          ) : null}
        </div>
        {showDownload && onDownload ? (
          <Button type="button" size="sm" variant="outline" onClick={handleDownload}>
            <Download className="mr-1.5 size-3.5" />
            Download PDF
          </Button>
        ) : null}
      </div>

      <div className="overflow-x-auto rounded-md border border-neutral-800 bg-white p-4 text-neutral-950 shadow-sm">
        <table className="w-full border-collapse border border-neutral-900 font-serif text-[12px] leading-snug text-neutral-950">
          <tbody>
            <tr>
              <td colSpan={3} className="border border-neutral-900 px-4 py-3 align-middle">
                <div className="flex items-center justify-center">
                  <img
                    src={aetramLogo}
                    alt="AETRAM"
                    className="h-10 w-auto object-contain"
                  />
                </div>
              </td>
              <td colSpan={3} className="border border-neutral-900 px-4 py-3 text-center align-middle">
                <div className="font-bold">{legalEntityLabel}</div>
                <div className="text-[11px] text-neutral-700">India Operations</div>
              </td>
            </tr>
            <tr>
              <td colSpan={6} className="border border-neutral-900 bg-neutral-100 px-3 py-2 text-center font-bold">
                Salary Slip for {monthLabel(slip.periodStart)}
              </td>
            </tr>
            <tr>
              <td className="border border-neutral-900 px-2 py-1 font-semibold">Employee Name</td>
              <td className="border border-neutral-900 px-2 py-1" colSpan={2}>
                {String(parsed?.employeeName || slip.employeeName || '—')}
              </td>
              <td className="border border-neutral-900 px-2 py-1 font-semibold">Employee Code</td>
              <td className="border border-neutral-900 px-2 py-1" colSpan={2}>
                {String(parsed?.employeeCode || slip.employeeCode || '—')}
              </td>
            </tr>
            <tr>
              <td className="border border-neutral-900 px-2 py-1 font-semibold">Designation</td>
              <td className="border border-neutral-900 px-2 py-1" colSpan={2}>
                {String(parsed?.designation || '—')}
              </td>
              <td className="border border-neutral-900 px-2 py-1 font-semibold">Location</td>
              <td className="border border-neutral-900 px-2 py-1" colSpan={2}>
                {String(parsed?.location || '—')}
              </td>
            </tr>
            {Array.from({ length: maxRows }).map((_, i) => {
              const earn = displayEarnings[i];
              const ded = displayDeductions[i];
              return (
                <tr key={i}>
                  <td className="border border-neutral-900 px-2 py-1">{earn?.label ?? ''}</td>
                  <td className="border border-neutral-900 px-2 py-1 text-right tabular-nums" colSpan={2}>
                    {earn ? fmtSlipAmount(earn.amount) : ''}
                  </td>
                  <td className="border border-neutral-900 px-2 py-1">{ded?.label ?? ''}</td>
                  <td className="border border-neutral-900 px-2 py-1 text-right tabular-nums" colSpan={2}>
                    {ded ? fmtSlipAmount(ded.amount) : ''}
                  </td>
                </tr>
              );
            })}
            <tr>
              <td className="border border-neutral-900 px-2 py-1 font-bold">Total Earnings</td>
              <td className="border border-neutral-900 px-2 py-1 text-right font-semibold tabular-nums" colSpan={2}>
                {fmtSlipAmount(gross)}
              </td>
              <td className="border border-neutral-900 px-2 py-1 font-bold">Total Deductions</td>
              <td className="border border-neutral-900 px-2 py-1 text-right font-semibold tabular-nums" colSpan={2}>
                {fmtSlipAmount(totalDeductions)}
              </td>
            </tr>
            <tr>
              <td className="border border-neutral-900 px-2 py-1 font-bold">Net Pay</td>
              <td className="border border-neutral-900 px-2 py-1 text-right font-bold tabular-nums" colSpan={2}>
                {fmtSlipAmount(netPay)}
              </td>
              <td className="border border-neutral-900 px-2 py-1" colSpan={3} />
            </tr>
            <tr>
              <td colSpan={6} className="border border-neutral-900 py-4 text-center text-[11px] font-bold italic">
                *This is auto Generated Payslip, No Signature is required
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
