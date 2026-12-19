import { useQuery } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { Calendar, Download, Eye, FileText, KeyRound } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { MetricCard } from '@/components/common/MetricCard';
import { SearchInput } from '@/components/common/SearchInput';
import type { AccentTone } from '@/components/common/tones';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { GlobalPayslipPreviewCard } from '@/modules/global-payroll/components/GlobalPayslipPreviewCard';
import {
  formatCurrencyAmount,
  periodTitle,
  PayslipPreview,
} from '@/modules/payroll-ops/components/PayslipPreview';
import { essDownloadPayslip, useEssPayslips } from '@/modules/ess/hooks/useEssPayslips';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type { GlobalPayrollPayslipDetail } from '@/services/hrms/globalPayroll';
import { payslipApi, payslipKeys, type MyPayslip, type PayslipView } from '@/services/hrms/payslips';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';

function available(status: string) {
  const value = status.toLowerCase();
  return value === 'released' || value === 'published' || value === 'available';
}

function isGlobalPayrollSlip(slip: PayslipView) {
  return (
    slip.source === 'GlobalPayroll' ||
    Boolean(slip.contentJson) ||
    (slip.countryCode || '').toUpperCase() === 'AE' ||
    (slip.currencyCode || '').toUpperCase() === 'AED'
  );
}

function toGlobalPayslipDetail(slip: PayslipView): GlobalPayrollPayslipDetail {
  const periodStart =
    slip.periodStart ||
    (slip.year && slip.month
      ? `${slip.year}-${String(slip.month).padStart(2, '0')}-01`
      : `${slip.period}-01`);
  const periodEnd =
    slip.periodEnd ||
    (() => {
      const date = new Date(`${periodStart.slice(0, 10)}T00:00:00`);
      if (Number.isNaN(date.getTime())) return periodStart;
      const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
      return end.toISOString().slice(0, 10);
    })();

  return {
    id: slip.id,
    runId: '',
    runLineId: '',
    employeePublicId: slip.id,
    employeeId: 0,
    legalEntityId: '',
    legalEntityName: slip.companyName || 'AETRAM Business Solutions',
    periodStart,
    periodEnd,
    currencyCode: slip.currencyCode || 'AED',
    netPay: slip.netPay,
    version: 1,
    status: 'Released',
    releasedAt: null,
    createdDate: periodStart,
    countryCode: slip.countryCode || 'AE',
    employeeCode: slip.employeeCode,
    employeeName: slip.employeeName,
    grossPay: slip.grossEarnings,
    totalDeductions: slip.totalDeductions,
    contentJson: slip.contentJson || '{}',
  };
}

const column = createColumnHelper<MyPayslip>();

function PayslipsScreen() {
  const currentYear = new Date().getFullYear();
  // Include next year so Released payroll ahead of calendar (e.g. Jan 2027 in Dec 2026) is visible.
  const years = useMemo(
    () => Array.from({ length: 6 }, (_, index) => currentYear + 1 - index),
    [currentYear],
  );
  const [year, setYear] = useState(() => {
    const now = new Date();
    // Late year: default to next year when Release Payslip often targets next January.
    return now.getMonth() >= 11 ? now.getFullYear() + 1 : now.getFullYear();
  });
  const [status, setStatus] = useState<string>();
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const slips = useEssPayslips(year);
  const rows = slips.data ?? [];
  const needle = query.trim().toLowerCase();
  const visible = rows.filter((row) => {
    const matchesStatus = !status || (status === 'available' ? available(row.status) : true);
    const matchesQuery =
      !needle ||
      `${periodTitle(row.period, row.locale)} ${row.status} ${row.grossEarnings} ${row.netPay}`
        .toLowerCase()
        .includes(needle);
    return matchesStatus && matchesQuery;
  });
  const latest = rows[0];
  const ready = rows.filter((row) => available(row.status)).length;
  const detail = useQuery({
    queryKey: [...payslipKeys.list(year), 'detail', previewId],
    queryFn: () => payslipApi.detail(previewId!),
    enabled: Boolean(previewId),
  });
  const previewRow = rows.find((row) => row.id === previewId);

  const columns = useMemo(
    () => [
      column.display({
        id: 'index',
        header: '#',
        meta: { label: '#' },
        enableHiding: false,
        cell: ({ row }) => row.index + 1,
      }),
      column.accessor((row) => periodTitle(row.period, row.locale), {
        id: 'month',
        header: 'Month',
        meta: { label: 'Month' },
        enableHiding: false,
        cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
      }),
      column.accessor('grossEarnings', {
        header: 'Gross Salary',
        meta: { label: 'Gross Salary' },
        cell: ({ row: { original }, getValue }) => (
          <span className="tabular-nums">
            {formatCurrencyAmount(getValue(), original.currencyCode, original.locale)}
          </span>
        ),
      }),
      column.accessor('netPay', {
        header: 'Net Payable',
        meta: { label: 'Net Payable' },
        cell: ({ row: { original }, getValue }) => (
          <span className="tabular-nums font-medium">
            {formatCurrencyAmount(getValue(), original.currencyCode, original.locale)}
          </span>
        ),
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <span className="rounded-full bg-success/12 px-2 py-0.5 text-xs font-medium text-success">
            {available(getValue()) ? 'Available' : getValue()}
          </span>
        ),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        cell: ({ row: { original } }) => (
          <div className="flex items-center justify-end gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setPreviewId(original.id)}
            >
              <Eye className="size-4" />
              View
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() =>
                void essDownloadPayslip(
                  original.id,
                  periodTitle(original.period, original.locale),
                )
              }
            >
              <Download className="size-4" />
              PDF
            </Button>
          </div>
        ),
      }),
    ],
    [],
  );

  return (
    <MemberScreen
      title="My Payslips"
      description="View and download your monthly payslips."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <CompactKpi label="Total Payslips" value={String(rows.length)} note={String(year)} icon={FileText} tone="info" />
        <CompactKpi label="Available for Download" value={String(ready)} note="Released to you" icon={Download} tone="success" />
        <CompactKpi
          label="Latest Payslip"
          value={latest ? periodTitle(latest.period, latest.locale) : '—'}
          note={latest ? 'Most recent month' : 'None released'}
          icon={Calendar}
          tone="primary"
        />
      </div>

      {slips.isError ? <PageNotice tone="danger">{getErrorMessage(slips.error)}</PageNotice> : null}

      <section className="space-y-3 rounded-2xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid min-w-[8rem] gap-1.5 text-sm">
            <span className="text-muted-foreground">Year</span>
            <Select
              value={String(year)}
              onValueChange={(value) => {
                setYear(Number(value));
                setPreviewId(null);
              }}
            >
              <SelectTrigger className="w-full" aria-label="Year">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((item) => (
                  <SelectItem key={item} value={String(item)}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
        </div>

        {slips.isLoading ? (
          <LoadingState variant="rows" />
        ) : (
          <DataTable
            columns={columns}
            data={visible}
            getRowId={(row) => row.id}
            onRowClick={(row) => setPreviewId(row.id)}
            empty={
              <EmptyState
                title="No payslips"
                description="Payslips appear here after payroll is released for your profile."
              />
            }
            toolbar={(table) => (
              <DataTableToolbar
                table={table}
                search={
                  <SearchInput
                    key={searchKey}
                    onSearch={setQuery}
                    placeholder="Search month, amount, or status"
                  />
                }
                filters={
                  <FilterPanel
                    activeCount={status ? 1 : 0}
                    onReset={() => {
                      setStatus(undefined);
                      setQuery('');
                      setSearchKey((key) => key + 1);
                    }}
                  >
                    <FilterSelect
                      label="Status"
                      value={status}
                      options={[{ value: 'available', label: 'Available' }]}
                      onChange={setStatus}
                    />
                  </FilterPanel>
                }
              />
            )}
          />
        )}
      </section>

      <Dialog open={Boolean(previewId)} onOpenChange={(open) => { if (!open) setPreviewId(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <div className="flex flex-wrap items-start justify-between gap-3 pr-8">
              <div>
                <DialogTitle>
                  {previewRow
                    ? `Payslip — ${periodTitle(previewRow.period, previewRow.locale)}`
                    : 'Payslip'}
                </DialogTitle>
                <p className="text-sm text-muted-foreground">View your itemized salary statement</p>
              </div>
              {previewId ? (
                <Button
                  type="button"
                  onClick={() =>
                    void essDownloadPayslip(
                      previewId,
                      previewRow ? periodTitle(previewRow.period, previewRow.locale) : undefined,
                    )
                  }
                >
                  <Download className="size-4" />
                  Download PDF
                </Button>
              ) : null}
            </div>
          </DialogHeader>
          {detail.isLoading ? <LoadingState variant="rows" /> : null}
          {detail.isError ? <PageNotice tone="danger">{getErrorMessage(detail.error)}</PageNotice> : null}
          {detail.data ? (
            <div className="space-y-3">
              {detail.data.passwordHint ? (
                <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                  <KeyRound className="size-3.5 shrink-0 text-primary" />
                  <span>{detail.data.passwordHint}</span>
                </div>
              ) : null}
              <div className="rounded-xl border bg-muted/20 p-3">
                {isGlobalPayrollSlip(detail.data) ? (
                  <GlobalPayslipPreviewCard
                    slip={toGlobalPayslipDetail(detail.data)}
                    countryCode={detail.data.countryCode || 'AE'}
                    showDownload={false}
                  />
                ) : (
                  <PayslipPreview slip={detail.data} />
                )}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </MemberScreen>
  );
}

function CompactKpi({
  label,
  value,
  note,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  note: string;
  icon: typeof FileText;
  tone: AccentTone;
}) {
  return <MetricCard label={label} value={value} hint={note} icon={Icon} tone={tone} />;
}

export default memberOnly(PayslipsScreen);
