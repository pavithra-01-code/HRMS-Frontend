import { Download, Eye, Search } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';

import { MetricCard } from '@/components/common/MetricCard';
import { SideSheet } from '@/components/common/SideSheet';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  globalPayrollApi,
  type GlobalPayrollPayslipDetail,
  type GlobalPayrollPayslipListItem,
  type GlobalPayrollRunLine,
  type GlobalPayrollRunListItem,
} from '@/services/hrms/globalPayroll';

import { GlobalPayrollShell } from '../components/GlobalPayrollShell';
import {
  useGlobalPayrollPayslips,
  useGlobalPayrollRun,
  useGlobalPayrollRuns,
  useReleasePayslip,
  useReleaseRunPayslips,
} from '../hooks/useGlobalPayroll';
import { GlobalPayslipPreviewCard } from '../components/GlobalPayslipPreviewCard';
import { countryFlagEmoji, formatShortDate } from '../utils/status';

const PAGE_SIZE = 10;

type MonthChoice = { key: string; label: string };

function monthChoices(anchor = new Date()): MonthChoice[] {
  const choices: MonthChoice[] = [];
  for (let offset = -11; offset <= 1; offset += 1) {
    const date = new Date(anchor.getFullYear(), anchor.getMonth() + offset, 1);
    choices.push({
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      label: date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
    });
  }
  return choices;
}

function monthKey(value?: string | null) {
  return (value ?? '').slice(0, 7);
}

function monthLabel(value?: string | null) {
  if (!value) return '—';
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value.slice(0, 7);
  return date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

function money(value?: number | null, currencyCode?: string | null) {
  if (value == null || !Number.isFinite(value)) return '—';
  const code = (currencyCode || 'INR').toUpperCase();
  if (code === 'INR') {
    return `₹${value.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  return `${code} ${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

async function triggerPdfDownload(id: string) {
  try {
    await globalPayrollApi.downloadPayslipPdf(id);
  } catch (err) {
    toast.error(getErrorMessage(err));
  }
}

export default function GlobalPayrollPayslipsPage() {
  const runsQuery = useGlobalPayrollRuns();
  const payslipsQuery = useGlobalPayrollPayslips();
  const [tab, setTab] = useState<'release' | 'admin'>('release');

  const runs = runsQuery.data ?? [];
  const slips = payslipsQuery.data ?? [];

  return (
    <GlobalPayrollShell
      title="Release Payslip"
      description="Release locked payroll to employees and manage multi-country (India & UAE) payslip distribution."
    >
      <div className="flex gap-2 border-b pb-3">
        <div className="inline-flex items-center gap-1 rounded-xl border bg-muted/40 p-1">
          <button
            type="button"
            onClick={() => setTab('release')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === 'release'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Release
          </button>
          <button
            type="button"
            onClick={() => setTab('admin')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === 'admin'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Payslip Admin
          </button>
        </div>
      </div>

      {runsQuery.isLoading || payslipsQuery.isLoading ? (
        <LoadingState />
      ) : runsQuery.isError ? (
        <EmptyState
          title="Payroll runs could not be loaded"
          description={getErrorMessage(runsQuery.error)}
        />
      ) : tab === 'release' ? (
        <ReleaseTab runs={runs} slips={slips} />
      ) : (
        <AdminTab
          runs={runs}
          slips={slips}
          error={payslipsQuery.isError ? getErrorMessage(payslipsQuery.error) : ''}
        />
      )}
    </GlobalPayrollShell>
  );
}

function ReleaseTab({
  runs,
  slips,
}: {
  runs: GlobalPayrollRunListItem[];
  slips: GlobalPayrollPayslipListItem[];
}) {
  const months = useMemo(() => monthChoices(), []);
  const releasable = useMemo(
    () => runs.filter((row) => row.status === 'Locked' || row.status === 'Released'),
    [runs],
  );
  const [country, setCountry] = useState('all');
  const [month, setMonth] = useState(
    releasable[0]
      ? monthKey(releasable[0].periodStart)
      : (months[months.length - 2]?.key ?? months[0]?.key ?? ''),
  );
  const [group, setGroup] = useState('all');
  const [runId, setRunId] = useState(releasable[0]?.id ?? '');
  const [employeeId, setEmployeeId] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [preview, setPreview] = useState<GlobalPayrollPayslipDetail | null>(null);
  const [readyLine, setReadyLine] = useState<GlobalPayrollRunLine | null>(null);

  const releaseRun = useReleaseRunPayslips();
  const detail = useGlobalPayrollRun(runId || null);

  const runChoices = useMemo(
    () =>
      releasable.filter(
        (row) =>
          (country === 'all' || (row.countryCode ?? '') === country) &&
          monthKey(row.periodStart) === month &&
          (group === 'all' || row.frequency === group),
      ),
    [releasable, country, month, group],
  );

  useEffect(() => {
    if (releasable.length === 0) return;
    const countryFiltered =
      country === 'all'
        ? releasable
        : releasable.filter((r) => (r.countryCode ?? '') === country);
    if (countryFiltered.length === 0) {
      setRunId('');
      return;
    }
    const monthHasRun = countryFiltered.some((row) => monthKey(row.periodStart) === month);
    if (!monthHasRun) {
      const next = countryFiltered[0];
      if (next) {
        setMonth(monthKey(next.periodStart));
        setRunId(next.id);
      }
      return;
    }
    if (!runId || !runChoices.some((row) => row.id === runId)) {
      const preferred =
        runChoices[0] ?? countryFiltered.find((row) => monthKey(row.periodStart) === month);
      if (preferred) setRunId(preferred.id);
    }
  }, [releasable, runChoices, country, month, runId]);

  const selected = runChoices.find((row) => row.id === runId) ?? null;
  const lines = detail.data?.lines ?? [];
  const visibleLines = lines.filter(
    (row) => employeeId === 'all' || row.employeePublicId === employeeId,
  );
  const pages = Math.max(1, Math.ceil(visibleLines.length / pageSize));
  const current = Math.min(page, pages);
  const rows = visibleLines.slice((current - 1) * pageSize, current * pageSize);

  const released = selected?.status === 'Released';
  const locked = selected?.status === 'Locked';
  const canReleaseSelected = locked && !released;

  const pendingRuns = runs.filter((row) => row.status === 'Locked').length;
  const releasedRuns = runs.filter(
    (row) => row.status === 'Released' && monthKey(row.periodStart) === month,
  ).length;
  const groups = Array.from(new Set(releasable.map((row) => row.frequency).filter(Boolean)));
  const countries = Array.from(
    new Set(releasable.map((row) => row.countryCode).filter((c): c is string => Boolean(c))),
  );

  const openPreview = async (line: GlobalPayrollRunLine) => {
    const slip = slips.find(
      (item) =>
        item.runLineId === line.id ||
        (item.runId === selected?.id && item.employeePublicId === line.employeePublicId),
    );
    if (!slip) {
      setReadyLine(line);
      return;
    }
    try {
      setPreview(await globalPayrollApi.getPayslip(slip.id));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <section className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Pending Release" value={String(pendingRuns)} note="Locked runs" tone="violet" />
        <MetricCard label="Released Runs" value={String(releasedRuns)} note="This month" tone="green" />
        <MetricCard label="Employees" value={String(lines.length)} note="In selected run" tone="blue" />
        <MetricCard
          label="Payslips"
          value={String(locked || released ? lines.length : 0)}
          note={selected?.currencyCode ? `Currency: ${selected.currencyCode}` : 'To be released'}
          tone="rose"
        />
      </div>

      <section className="rounded-2xl border bg-card">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
          <div>
            <h2 className="text-base font-semibold">Release Payslips</h2>
            <p className="text-sm text-muted-foreground">
              Select a locked payroll run (India, UAE, or any configured country) and release payslips to employees. Lock the period in Run Payroll Desk first.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={!selected}
              onClick={() => {
                if (selected) {
                  void globalPayrollApi
                    .exportPayrollRunSummary(selected.id)
                    .catch((err) => toast.error(getErrorMessage(err)));
                }
              }}
            >
              View Run Summary
            </Button>
            <Button
              type="button"
              disabled={!selected || !canReleaseSelected || releaseRun.isPending}
              onClick={async () => {
                if (!selected) return;
                try {
                  await releaseRun.mutateAsync(selected.id);
                  toast.success('Payslips released to employees');
                } catch (err) {
                  toast.error(getErrorMessage(err));
                }
              }}
            >
              {releaseRun.isPending ? 'Releasing…' : 'Release Payslips'}
            </Button>
          </div>
        </div>

        <div className="grid gap-3 px-5 py-4 md:grid-cols-5">
          <Filter
            label="Country"
            value={country}
            onChange={(value) => {
              setCountry(value);
              setRunId('');
              setPage(1);
            }}
          >
            <SelectItem value="all">All Countries</SelectItem>
            {countries.map((code) => (
              <SelectItem key={code} value={code}>
                {countryFlagEmoji(code)} {code === 'AE' ? 'UAE (AE)' : code === 'IN' ? 'India (IN)' : code}
              </SelectItem>
            ))}
          </Filter>
          <Filter
            label="Month"
            value={month}
            onChange={(value) => {
              setMonth(value);
              setRunId('');
              setPage(1);
            }}
          >
            {months.map((item) => (
              <SelectItem key={item.key} value={item.key}>
                {item.label}
              </SelectItem>
            ))}
          </Filter>
          <Filter
            label="Pay Group"
            value={group}
            onChange={(value) => {
              setGroup(value);
              setRunId('');
              setPage(1);
            }}
          >
            <SelectItem value="all">All Pay Groups</SelectItem>
            {groups.map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </Filter>
          <Filter
            label="Payroll Run"
            value={runId || 'none'}
            onChange={(value) => {
              setRunId(value === 'none' ? '' : value);
              setPage(1);
            }}
          >
            <SelectItem value="none">Select a run</SelectItem>
            {runChoices.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.name || item.id.slice(0, 8)} · {item.countryCode || '—'} ({item.status})
              </SelectItem>
            ))}
          </Filter>
          <Filter
            label="Employee"
            value={employeeId}
            onChange={(value) => {
              setEmployeeId(value);
              setPage(1);
            }}
          >
            <SelectItem value="all">All Employees</SelectItem>
            {lines.map((item) => (
              <SelectItem key={item.employeePublicId} value={item.employeePublicId}>
                {item.employeeName || item.employeeCode || item.employeePublicId.slice(0, 8)}
              </SelectItem>
            ))}
          </Filter>
        </div>

        {detail.isLoading ? (
          <LoadingState />
        ) : runChoices.length === 0 ? (
          <EmptyState
            title="No locked payroll run"
            description="Lock the period in Run Payroll Desk after finance approve, then select it here."
          />
        ) : !selected ? (
          <EmptyState
            title="Select a payroll run"
            description="Choose a locked or released run to see its employees."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-sm">
                <thead className="border-y bg-muted/40 text-left text-muted-foreground">
                  <tr>
                    {[
                      '#',
                      'Employee ID',
                      'Employee Name',
                      'Country / Currency',
                      'Gross Salary',
                      'Total Deductions',
                      'Net Payable',
                      'Payslip Status',
                      'Released On',
                      'Actions',
                    ].map((heading) => (
                      <th key={heading} className="px-3 py-2 font-medium">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td className="px-3 py-8 text-center text-muted-foreground" colSpan={10}>
                        No employees match these filters.
                      </td>
                    </tr>
                  ) : (
                    rows.map((row, index) => {
                      const slip = slips.find(
                        (item) =>
                          item.runLineId === row.id ||
                          (item.runId === selected.id &&
                            item.employeePublicId === row.employeePublicId),
                      );
                      const isRowReleased = released || slip?.status === 'Released';
                      return (
                        <tr key={row.id} className="border-b last:border-0">
                          <td className="px-3 py-3">{(current - 1) * pageSize + index + 1}</td>
                          <td className="px-3 py-3 font-medium">
                            {row.employeeCode ?? row.employeePublicId.slice(0, 8)}
                          </td>
                          <td className="px-3 py-3">{row.employeeName || '—'}</td>
                          <td className="px-3 py-3">
                            {countryFlagEmoji(selected.countryCode)}{' '}
                            {selected.countryCode || '—'} · {selected.currencyCode || 'INR'}
                          </td>
                          <td className="px-3 py-3 tabular-nums">
                            {money(row.gross, selected.currencyCode)}
                          </td>
                          <td className="px-3 py-3 tabular-nums">
                            {money(row.deductions, selected.currencyCode)}
                          </td>
                          <td className="px-3 py-3 tabular-nums">
                            {money(row.net, selected.currencyCode)}
                          </td>
                          <td className="px-3 py-3">
                            <Pill tone={isRowReleased ? 'green' : 'blue'}>
                              {isRowReleased ? 'Released' : 'Ready'}
                            </Pill>
                          </td>
                          <td className="px-3 py-3">
                            {slip?.releasedAt ? formatShortDate(slip.releasedAt) : '—'}
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => void openPreview(row)}
                              >
                                Preview
                              </Button>
                              {slip ? (
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  title="Download PDF"
                                  onClick={() => void triggerPdfDownload(slip.id)}
                                >
                                  <Download className="size-4" />
                                </Button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <Pager
              page={current}
              pages={pages}
              total={visibleLines.length}
              pageSize={pageSize}
              onPage={setPage}
              onSize={setPageSize}
            />
          </>
        )}
      </section>

      <Sheet open={Boolean(preview)} onOpenChange={(open) => !open && setPreview(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-4xl">
          <SheetHeader>
            <SheetTitle>Payslip Preview</SheetTitle>
          </SheetHeader>
          {preview ? (
            <SheetBody>
              <GlobalPayslipPreviewCard slip={preview} countryCode={selected?.countryCode ?? preview.countryCode} onDownload={(id) => void triggerPdfDownload(id)} />
            </SheetBody>
          ) : null}
        </SheetContent>
      </Sheet>

      <SideSheet
        open={Boolean(readyLine)}
        onOpenChange={(open) => !open && setReadyLine(null)}
        title={readyLine?.employeeName || readyLine?.employeeCode || 'Employee'}
        description={
          readyLine && selected
            ? `${readyLine.employeeCode ?? readyLine.employeePublicId.slice(0, 8)} · ${selected.legalEntityName} (${selected.countryCode || '—'})`
            : undefined
        }
        width="lg"
      >
        {readyLine && selected ? (
          <div className="grid gap-3 text-sm">
            <p>
              <strong>Gross Salary:</strong> {money(readyLine.gross, selected.currencyCode)}
            </p>
            <p>
              <strong>Total Deductions:</strong> {money(readyLine.deductions, selected.currencyCode)}
            </p>
            <p>
              <strong>Net Payable:</strong> {money(readyLine.net, selected.currencyCode)}
            </p>
            {selected.countryCode === 'AE' ? (
              <p className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                UAE Payroll (AED · 0% Personal Income Tax · WPS / EOSB compliant).
              </p>
            ) : null}
            <p className="text-muted-foreground">
              The payslip PDF is generated automatically when you click <strong>Release Payslips</strong>.
            </p>
          </div>
        ) : null}
      </SideSheet>
    </section>
  );
}

function AdminTab({
  runs,
  slips,
  error,
}: {
  runs: GlobalPayrollRunListItem[];
  slips: GlobalPayrollPayslipListItem[];
  error: string;
}) {
  const releaseSingle = useReleasePayslip();
  const [search, setSearch] = useState('');
  const [country, setCountry] = useState('all');
  const [month, setMonth] = useState('all');
  const [status, setStatus] = useState('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [preview, setPreview] = useState<GlobalPayrollPayslipDetail | null>(null);

  const runById = useMemo(() => new Map(runs.map((r) => [r.id, r])), [runs]);
  const countries = useMemo(
    () =>
      Array.from(
        new Set(
          slips
            .map((s) => s.countryCode || runById.get(s.runId)?.countryCode)
            .filter((c): c is string => Boolean(c)),
        ),
      ),
    [slips, runById],
  );
  const months = useMemo(
    () => Array.from(new Set(slips.map((s) => monthKey(s.periodStart)))),
    [slips],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return slips.filter((s) => {
      const cc = s.countryCode || runById.get(s.runId)?.countryCode || '';
      const matchesTerm =
        !q ||
        (s.employeeCode ?? '').toLowerCase().includes(q) ||
        (s.employeeName ?? '').toLowerCase().includes(q) ||
        s.legalEntityName.toLowerCase().includes(q);
      return (
        matchesTerm &&
        (country === 'all' || cc === country) &&
        (month === 'all' || monthKey(s.periodStart) === month) &&
        (status === 'all' || s.status === status)
      );
    });
  }, [slips, runById, search, country, month, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * pageSize, current * pageSize);

  if (error) {
    return <EmptyState title="Payslips could not be loaded" description={error} />;
  }

  return (
    <section className="space-y-4">
      <section className="rounded-2xl border bg-card">
        <div className="flex flex-wrap items-center gap-2 px-4 py-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search employee ID, name, or legal entity..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <Select
            value={country}
            onValueChange={(v) => {
              setCountry(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Countries</SelectItem>
              {countries.map((code) => (
                <SelectItem key={code} value={code}>
                  {countryFlagEmoji(code)} {code === 'AE' ? 'UAE (AE)' : code === 'IN' ? 'India (IN)' : code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={month}
            onValueChange={(v) => {
              setMonth(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Months</SelectItem>
              {months.map((m) => (
                <SelectItem key={m} value={m}>
                  {monthLabel(`${m}-01`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="Generated">Generated</SelectItem>
              <SelectItem value="Released">Released</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-sm">
            <thead className="border-y bg-muted/40 text-left text-muted-foreground">
              <tr>
                <th className="w-10 px-3 py-2">
                  <Checkbox
                    checked={
                      visible.length > 0 && visible.every((s) => selectedIds.includes(s.id))
                    }
                    onCheckedChange={(checked) => {
                      if (checked) setSelectedIds(visible.map((s) => s.id));
                      else setSelectedIds([]);
                    }}
                  />
                </th>
                <th className="px-3 py-2 font-medium">Employee</th>
                <th className="px-3 py-2 font-medium">Legal Entity</th>
                <th className="px-3 py-2 font-medium">Month</th>
                <th className="px-3 py-2 font-medium">Net Pay</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Released On</th>
                <th className="px-3 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">
                    No generated payslips found. Release a locked payroll run to generate payslips.
                  </td>
                </tr>
              ) : (
                visible.map((slip) => {
                  const cc = slip.countryCode || runById.get(slip.runId)?.countryCode;
                  return (
                    <tr key={slip.id} className="border-b last:border-0">
                      <td className="px-3 py-3">
                        <Checkbox
                          checked={selectedIds.includes(slip.id)}
                          onCheckedChange={(checked) => {
                            setSelectedIds((prev) =>
                              checked
                                ? [...prev, slip.id]
                                : prev.filter((id) => id !== slip.id),
                            );
                          }}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-medium">
                          {slip.employeeCode || slip.employeePublicId.slice(0, 8)}
                        </p>
                        {slip.employeeName ? (
                          <p className="text-xs text-muted-foreground">{slip.employeeName}</p>
                        ) : null}
                      </td>
                      <td className="px-3 py-3">
                        {countryFlagEmoji(cc)} {slip.legalEntityName}
                      </td>
                      <td className="px-3 py-3">{monthLabel(slip.periodStart)}</td>
                      <td className="px-3 py-3 tabular-nums">
                        {money(slip.netPay, slip.currencyCode)}
                      </td>
                      <td className="px-3 py-3">
                        <Pill tone={slip.status === 'Released' ? 'green' : 'blue'}>
                          {slip.status}
                        </Pill>
                      </td>
                      <td className="px-3 py-3">
                        {slip.releasedAt ? formatShortDate(slip.releasedAt) : '—'}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            title="Preview"
                            onClick={async () => {
                              try {
                                setPreview(await globalPayrollApi.getPayslip(slip.id));
                              } catch (err) {
                                toast.error(getErrorMessage(err));
                              }
                            }}
                          >
                            <Eye className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            title="Download PDF"
                            onClick={() => void triggerPdfDownload(slip.id)}
                          >
                            <Download className="size-4" />
                          </Button>
                          {slip.status !== 'Released' ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs"
                              disabled={releaseSingle.isPending}
                              onClick={async () => {
                                try {
                                  await releaseSingle.mutateAsync(slip.id);
                                  toast.success('Payslip released');
                                } catch (err) {
                                  toast.error(getErrorMessage(err));
                                }
                              }}
                            >
                              Release
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pager
          page={current}
          pages={pages}
          total={filtered.length}
          pageSize={pageSize}
          onPage={setPage}
          onSize={setPageSize}
        />
      </section>

      <Sheet open={Boolean(preview)} onOpenChange={(open) => !open && setPreview(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-4xl">
          <SheetHeader>
            <SheetTitle>Payslip Preview</SheetTitle>
          </SheetHeader>
          {preview ? (
            <SheetBody>
              <GlobalPayslipPreviewCard slip={preview} countryCode={preview.countryCode || runById.get(preview.runId)?.countryCode} onDownload={(id) => void triggerPdfDownload(id)} />
            </SheetBody>
          ) : null}
        </SheetContent>
      </Sheet>
    </section>
  );
}

function Filter({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="grid gap-1 text-xs text-muted-foreground">
      <span>{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>{children}</SelectContent>
      </Select>
    </label>
  );
}

function Pill({ tone, children }: { tone: 'green' | 'blue'; children: ReactNode }) {
  return (
    <span
      className={`rounded-full border px-2 py-0.5 text-xs font-medium ${
        tone === 'green'
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
          : 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400'
      }`}
    >
      {children}
    </span>
  );
}

function Pager({
  page,
  pages,
  total,
  pageSize,
  onPage,
  onSize,
}: {
  page: number;
  pages: number;
  total: number;
  pageSize: number;
  onPage: (page: number) => void;
  onSize: (size: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm text-muted-foreground">
      <span>
        Showing {total === 0 ? 0 : (page - 1) * pageSize + 1} to{' '}
        {Math.min(page * pageSize, total)} of {total}
      </span>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          Previous
        </Button>
        <span>
          {page} / {pages}
        </span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
        >
          Next
        </Button>
        <Select
          value={String(pageSize)}
          onValueChange={(v) => {
            onSize(Number(v));
            onPage(1);
          }}
        >
          <SelectTrigger className="w-[110px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[10, 25, 50].map((size) => (
              <SelectItem key={size} value={String(size)}>
                {size} / page
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
