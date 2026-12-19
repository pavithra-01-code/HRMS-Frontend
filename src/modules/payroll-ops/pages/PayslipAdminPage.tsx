import { Download, Eye, KeyRound, Search } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { monthTitle, PayslipPreview } from '@/modules/payroll-ops/components/PayslipPreview';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { payrollAdminApi } from '@/services/hrms/payrollAdmin';
import type { PayslipView } from '@/services/hrms/payslips';
import { notify } from '@/services/notification/toast.service';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { PayrollOpsShell } from '../components/PayrollOpsShell';
import { usePayrollAccess, usePayrollPayslips } from '../hooks/usePayrollOps';
import { dayLabel, money, payrollStatusTone } from '../utils/format';

const MONTHS = [
  { value: 'all', label: 'All months' },
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

export default function PayslipAdminPage() {
  const year = new Date().getFullYear();
  const [filters, setFilters] = useState({ searchTerm: '', year: String(year), month: 'all' });
  const [applied, setApplied] = useState({ searchTerm: '', year: String(year) });
  const [preview, setPreview] = useState<PayslipView | null>(null);
  const access = usePayrollAccess();
  const list = usePayrollPayslips(applied);
  const show = access.data?.canViewAmounts !== false;
  const allRows = list.data?.items ?? [];
  const rows =
    filters.month === 'all'
      ? allRows
      : allRows.filter((row) => String(row.month) === filters.month);

  return (
    <PayrollOpsShell
      title="Payslips"
      description="Published slips for this company. Open a row to preview or download the PDF."
    >
      <form
        className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4"
        onSubmit={(event) => {
          event.preventDefault();
          setApplied({ searchTerm: filters.searchTerm, year: filters.year });
        }}
      >
        <div className="space-y-1">
          <Label htmlFor="payslip-search">Search</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="payslip-search"
              className="w-64 pl-8"
              value={filters.searchTerm}
              onChange={(e) => setFilters((c) => ({ ...c, searchTerm: e.target.value }))}
              placeholder="Employee name or code"
            />
          </div>
        </div>
        <div className="space-y-1">
          <Label htmlFor="payslip-year">Year</Label>
          <Input
            id="payslip-year"
            className="w-28"
            inputMode="numeric"
            value={filters.year}
            onChange={(e) => setFilters((c) => ({ ...c, year: e.target.value }))}
          />
        </div>
        <div className="space-y-1">
          <Label>Month</Label>
          <Select
            value={filters.month}
            onValueChange={(value) => setFilters((c) => ({ ...c, month: value }))}
          >
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MONTHS.map((m) => (
                <SelectItem key={m.value} value={m.value}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button type="submit">Apply</Button>
      </form>

      {list.isLoading ? <LoadingState variant="rows" /> : null}
      {list.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(list.error)}
        </p>
      ) : null}

      {rows.length === 0 && !list.isLoading ? (
        <EmptyState title="No payslips" description="Release a payroll run to generate payslips." />
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
              <div className="min-w-0">
                <p className="font-medium">
                  {row.employeeName}
                  <span className="ml-2 text-sm font-normal text-muted-foreground">{row.employeeCode}</span>
                </p>
                <p className="text-sm text-muted-foreground">
                  {monthTitle(row.year, row.month)}
                  {row.publishedDate ? ` · Published ${dayLabel(row.publishedDate)}` : ''}
                </p>
                <p className="text-sm tabular-nums">
                  Gross {money(row.grossEarnings, show)} · Net {money(row.netPay, show)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge label={row.status} tone={payrollStatusTone(row.status)} />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    try {
                      setPreview(await payrollAdminApi.payslipDetail(row.id));
                    } catch (error) {
                      notify.error(error, 'Preview failed');
                    }
                  }}
                >
                  <Eye className="size-4" />
                  View
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={async () => {
                    try {
                      await payrollAdminApi.downloadPayslip(row.id);
                      notify.success('Payslip downloaded');
                    } catch (error) {
                      notify.error(error, 'Download failed');
                    }
                  }}
                >
                  <Download className="size-4" />
                  Download
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={Boolean(preview)} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="max-h-[92vh] w-[min(76rem,calc(100%-1.5rem))] overflow-y-auto sm:max-w-[76rem]">
          <DialogHeader>
            <div className="flex flex-wrap items-center justify-between gap-2 pr-8">
              <DialogTitle>
                {preview ? `${preview.employeeName} · ${monthTitle(preview.year, preview.month, preview.locale)}` : 'Payslip'}
              </DialogTitle>
              {preview ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={async () => {
                    try {
                      await payrollAdminApi.downloadPayslip(preview.id);
                      notify.success('Payslip downloaded');
                    } catch (error) {
                      notify.error(error, 'Download failed');
                    }
                  }}
                >
                  <Download className="size-4" />
                  Download PDF
                </Button>
              ) : null}
            </div>
          </DialogHeader>
          {preview ? (
            <div className="space-y-3">
              {preview.passwordHint ? (
                <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                  <KeyRound className="size-3.5 shrink-0 text-primary" />
                  <span>{preview.passwordHint}</span>
                </div>
              ) : null}
              <PayslipPreview slip={preview} />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </PayrollOpsShell>
  );
}
