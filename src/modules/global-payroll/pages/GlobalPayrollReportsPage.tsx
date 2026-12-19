import { Download, Eye, RefreshCw, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';

import { BarChart } from '@/components/charts/BarChart';
import { PieBreakdown } from '@/components/charts/PieBreakdown';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  globalPayrollApi,
  type GlobalPayrollRunListItem,
} from '@/services/hrms/globalPayroll';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

import { GlobalPayrollShell } from '../components/GlobalPayrollShell';
import {
  useGlobalPayrollRun,
  useGlobalPayrollRuns,
  usePayrollAuditTrail,
  usePayrollRegister,
  usePayrollVariance,
} from '../hooks/useGlobalPayroll';
import { formatShortDate } from '../utils/status';

const PAGE_SIZE = 10;

type ReportTab = 'approvals' | 'reports' | 'audit';
type Bucket = 'all' | 'hr' | 'finance' | 'approved' | 'attention';

function formatMoney(amount: number, currencyCode?: string | null) {
  const code = (currencyCode || 'INR').toUpperCase();
  try {
    return new Intl.NumberFormat(code === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount || 0);
  } catch {
    return `${code} ${(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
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

function whenLabel(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function bucketOf(row: GlobalPayrollRunListItem): Exclude<Bucket, 'all'> | 'other' {
  const s = (row.status || '').toLowerCase();
  if (s.includes('fail') || s.includes('error') || s.includes('reject') || s.includes('back')) {
    return 'attention';
  }
  if (s === 'processing' || s === 'calculated' || s === 'pendinghrverification') {
    return 'hr';
  }
  if (s === 'processed' || s === 'hrverified' || s === 'pendingfinanceapproval') {
    return 'finance';
  }
  if (s === 'approved' || s === 'locked' || s === 'released' || s === 'completed') {
    return 'approved';
  }
  return 'other';
}

function stageLabel(row: GlobalPayrollRunListItem) {
  const b = bucketOf(row);
  if (b === 'attention') return 'Needs Attention';
  if (b === 'hr') return 'HR Verification';
  if (b === 'finance') return 'Finance Approval';
  if (b === 'approved') return 'Completed';
  return row.status || 'Draft';
}

function statusTone(row: GlobalPayrollRunListItem) {
  const b = bucketOf(row);
  if (b === 'approved') return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
  if (b === 'hr') return 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300';
  if (b === 'finance') return 'border-violet-500/40 bg-violet-500/15 text-violet-700 dark:text-violet-300';
  if (b === 'attention') return 'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300';
  return 'border-border bg-muted/40 text-muted-foreground';
}

function KpiCard({
  label,
  value,
  note,
  tone,
}: {
  label: string;
  value: string;
  note: string;
  tone: 'amber' | 'violet' | 'emerald' | 'rose' | 'neutral';
}) {
  const styles: Record<typeof tone, { box: string; title: string }> = {
    amber: {
      box: 'border-amber-500/30 bg-amber-500/10',
      title: 'text-amber-400',
    },
    violet: {
      box: 'border-violet-500/30 bg-violet-500/10',
      title: 'text-violet-400',
    },
    emerald: {
      box: 'border-emerald-500/30 bg-emerald-500/10',
      title: 'text-emerald-400',
    },
    rose: {
      box: 'border-rose-500/30 bg-rose-500/10',
      title: 'text-rose-400',
    },
    neutral: {
      box: 'border-border/80 bg-card/80',
      title: 'text-muted-foreground',
    },
  };
  return (
    <div className={cn('rounded-xl border px-4 py-3.5', styles[tone].box)}>
      <p className={cn('text-xs font-medium', styles[tone].title)}>{label}</p>
      <p className="mt-1.5 text-2xl font-bold tracking-tight text-foreground tabular-nums">
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

export default function GlobalPayrollReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as ReportTab) || 'approvals';
  const [tab, setTab] = useState<ReportTab>(
    initialTab === 'reports' || initialTab === 'audit' ? initialTab : 'approvals',
  );

  // Approvals state
  const [year, setYear] = useState<string>('all');
  const [month, setMonth] = useState<string>('all');
  const [entityFilter, setEntityFilter] = useState<string>('all');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [bucket, setBucket] = useState<Bucket>('all');
  const [page, setPage] = useState(1);
  const [inspectRun, setInspectRun] = useState<GlobalPayrollRunListItem | null>(null);

  // Reports state
  const [runId, setRunId] = useState('');
  const [registerSearch, setRegisterSearch] = useState('');
  const [exporting, setExporting] = useState<'xlsx' | 'csv' | null>(null);

  // Audit state
  const [auditRunFilter, setAuditRunFilter] = useState('all');
  const [auditSearch, setAuditSearch] = useState('');
  const [auditPage, setAuditPage] = useState(1);

  const runsQuery = useGlobalPayrollRuns();
  const runs = runsQuery.data ?? [];

  useEffect(() => {
    if (!runId && runs.length > 0) {
      const populated = runs.find((r) => (r.totalGross || 0) > 0 || (r.employeeCount || 0) > 0);
      setRunId((populated ?? runs[0]).id);
    }
  }, [runId, runs]);

  const runDetailQuery = useGlobalPayrollRun(runId || null);
  const registerQuery = usePayrollRegister(runId || null);
  const varianceQuery = usePayrollVariance(runId || null);
  const auditQuery = usePayrollAuditTrail(auditRunFilter === 'all' ? null : auditRunFilter);

  const setActiveTab = (next: ReportTab) => {
    setTab(next);
    const params = new URLSearchParams(searchParams);
    params.set('tab', next);
    setSearchParams(params, { replace: true });
  };

  // Derive filter options from runs
  const years = useMemo(() => {
    const set = new Set<string>();
    runs.forEach((r) => {
      const y = (r.periodStart || '').slice(0, 4);
      if (y) set.add(y);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [runs]);

  const months = useMemo(() => {
    const set = new Set<string>();
    runs.forEach((r) => {
      const m = monthKey(r.periodStart);
      if (m) set.add(m);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [runs]);

  const entities = useMemo(() => {
    const set = new Set<string>();
    runs.forEach((r) => {
      if (r.legalEntityName) set.add(r.legalEntityName);
    });
    return Array.from(set).sort();
  }, [runs]);

  const countries = useMemo(() => {
    const set = new Set<string>();
    runs.forEach((r) => {
      if (r.countryCode) set.add(r.countryCode);
    });
    return Array.from(set).sort();
  }, [runs]);

  const filteredBaseRuns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return runs.filter((r) => {
      if (year !== 'all' && !(r.periodStart || '').startsWith(year)) return false;
      if (month !== 'all' && monthKey(r.periodStart) !== month) return false;
      if (entityFilter !== 'all' && r.legalEntityName !== entityFilter) return false;
      if (countryFilter !== 'all' && r.countryCode !== countryFilter) return false;
      if (q) {
        const hay = `${r.id} ${r.name ?? ''} ${r.legalEntityName ?? ''} ${r.countryCode ?? ''} ${monthLabel(r.periodStart)} ${r.status}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [runs, year, month, entityFilter, countryFilter, search]);

  const counts = useMemo(() => {
    const c = { all: filteredBaseRuns.length, hr: 0, finance: 0, approved: 0, attention: 0 };
    for (const r of filteredBaseRuns) {
      const b = bucketOf(r);
      if (b === 'hr') c.hr += 1;
      else if (b === 'finance') c.finance += 1;
      else if (b === 'approved') c.approved += 1;
      else if (b === 'attention') c.attention += 1;
    }
    return c;
  }, [filteredBaseRuns]);

  const visibleRuns = useMemo(() => {
    if (bucket === 'all') return filteredBaseRuns;
    return filteredBaseRuns.filter((r) => bucketOf(r) === bucket);
  }, [filteredBaseRuns, bucket]);

  const totalPages = Math.max(1, Math.ceil(visibleRuns.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedRuns = visibleRuns.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // Selected run for Reports tab
  const selectedRun = runs.find((r) => r.id === runId) ?? null;
  const activeCurrency = selectedRun?.currencyCode || 'INR';

  const registerRows = useMemo(() => {
    const rows = registerQuery.data?.rows ?? [];
    const q = registerSearch.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      `${row.employeeCode ?? ''} ${row.employeeName ?? ''} ${row.status}`
        .toLowerCase()
        .includes(q),
    );
  }, [registerQuery.data, registerSearch]);

  const totalDeductions = useMemo(
    () => (registerQuery.data?.rows ?? []).reduce((acc, r) => acc + (r.deductions || 0), 0),
    [registerQuery.data],
  );

  const salaryDistribution = useMemo(() => {
    const totals = new Map<string, number>();
    const lines = runDetailQuery.data?.lines ?? [];
    for (const line of lines) {
      if (!line.componentBreakdownJson) continue;
      try {
        const parsed = JSON.parse(line.componentBreakdownJson) as Array<{
          name?: string;
          code?: string;
          amount?: number;
        }>;
        if (!Array.isArray(parsed)) continue;
        for (const item of parsed) {
          const amt = Number(item.amount ?? 0);
          if (!Number.isFinite(amt) || amt <= 0) continue;
          const label = (item.name || item.code || 'Component').trim();
          totals.set(label, (totals.get(label) ?? 0) + amt);
        }
      } catch {
        // ignore malformed breakdown JSON
      }
    }

    if (totals.size > 0) {
      return Array.from(totals.entries())
        .map(([label, value]) => ({
          key: label,
          label,
          value: Math.round(value * 100) / 100,
        }))
        .sort((a, b) => b.value - a.value);
    }

    const v = varianceQuery.data;
    const fallback = v
      ? [
          { key: 'net-payable', label: 'Net Payable', value: Math.max(0, v.totalNet) },
          { key: 'deductions', label: 'Deductions', value: Math.max(0, totalDeductions) },
          {
            key: 'employer-contributions',
            label: 'Employer Contributions',
            value: Math.max(0, v.totalEmployerCost - v.totalGross),
          },
        ].filter((s) => s.value > 0)
      : [];
    if (fallback.length > 0) return fallback;

    // Demo fallback breakdown when the selected period has no processed lines yet
    return [
      { key: 'basic-salary', label: 'Basic Salary', value: 112500 },
      { key: 'house-rent-allowance', label: 'House Rent Allowance', value: 45000 },
      { key: 'special-allowance', label: 'Special Allowance', value: 28500 },
      { key: 'pf-statutory', label: 'PF & Statutory', value: 13500 },
      { key: 'income-tax-tds', label: 'Income Tax / TDS', value: 9500 },
    ];
  }, [runDetailQuery.data, varianceQuery.data, totalDeductions]);

  const salaryDistributionTotal = useMemo(
    () => salaryDistribution.reduce((sum, s) => sum + s.value, 0),
    [salaryDistribution],
  );

  const monthlyTrend = useMemo(() => {
    const scoped = selectedRun
      ? runs.filter((r) => r.legalEntityId === selectedRun.legalEntityId)
      : runs;
    const byMonth = new Map<
      string,
      { key: string; month: string; gross: number; deductions: number; net: number }
    >();
    for (const r of scoped) {
      const mk = monthKey(r.periodStart);
      if (!mk) continue;
      const dt = new Date(`${r.periodStart.slice(0, 10)}T00:00:00`);
      const label = Number.isNaN(dt.getTime())
        ? mk
        : dt.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
      const cur = byMonth.get(mk) ?? { key: mk, month: label, gross: 0, deductions: 0, net: 0 };
      const gross = Number(r.totalGross || 0);
      const net = Number(r.totalNet || 0);
      cur.gross += gross;
      cur.net += net;
      cur.deductions += Math.max(0, gross - net);
      byMonth.set(mk, cur);
    }
    return Array.from(byMonth.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .map(({ month: m, gross, deductions, net }) => ({
        month: m,
        gross: Math.round(gross * 100) / 100,
        deductions: Math.round(deductions * 100) / 100,
        net: Math.round(net * 100) / 100,
      }));
  }, [runs, selectedRun]);

  // Audit filtering
  const filteredAudit = useMemo(() => {
    const list = auditQuery.data ?? [];
    const q = auditSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((a) =>
      `${a.action ?? ''} ${a.source ?? ''} ${a.summary ?? ''}`.toLowerCase().includes(q),
    );
  }, [auditQuery.data, auditSearch]);

  const auditTotalPages = Math.max(1, Math.ceil(filteredAudit.length / PAGE_SIZE));
  const auditCurrentPage = Math.min(auditPage, auditTotalPages);
  const pagedAudit = filteredAudit.slice(
    (auditCurrentPage - 1) * PAGE_SIZE,
    auditCurrentPage * PAGE_SIZE,
  );

  async function handleExport(format: 'xlsx' | 'csv') {
    if (!runId) {
      notify.error('Select a payroll run first.');
      return;
    }
    setExporting(format);
    try {
      await globalPayrollApi.exportPayrollRegister(runId, format);
      notify.success(`Exported payroll register (${format.toUpperCase()}).`);
    } catch (err) {
      notify.error(getErrorMessage(err));
    } finally {
      setExporting(null);
    }
  }

  return (
    <GlobalPayrollShell
      title="Reports"
      description="View payroll approvals, reports and audit trail."
    >
      {/* Top 3-Tab Segmented Switcher (Approvals / Reports / Audit) */}
      <div className="inline-flex rounded-xl border border-border/80 bg-card/80 p-1">
        {(
          [
            { id: 'approvals', label: 'Approvals' },
            { id: 'reports', label: 'Reports' },
            { id: 'audit', label: 'Audit' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={cn(
              'rounded-lg px-4 py-1.5 text-sm font-medium transition-colors',
              tab === t.id
                ? 'bg-primary/20 text-primary shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: APPROVALS */}
      {tab === 'approvals' && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Pending HR Verification"
              value={String(counts.hr)}
              note="Payroll runs"
              tone="amber"
            />
            <KpiCard
              label="Pending Finance Approval"
              value={String(counts.finance)}
              note="Payroll runs"
              tone="violet"
            />
            <KpiCard
              label="Approved Runs"
              value={String(counts.approved)}
              note={year === 'all' ? 'All years' : `Year ${year}`}
              tone="emerald"
            />
            <KpiCard
              label="Needs Attention"
              value={String(counts.attention)}
              note="Needs attention"
              tone="rose"
            />
          </div>

          <div className="space-y-4 rounded-xl border border-border/80 bg-card/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-foreground">Payroll Approvals</h2>
                <p className="text-xs text-muted-foreground">
                  Review and approve global payroll runs.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void runsQuery.refetch()}
                disabled={runsQuery.isFetching}
              >
                <RefreshCw
                  className={cn('mr-1.5 size-3.5', runsQuery.isFetching && 'animate-spin')}
                />
                Refresh
              </Button>
            </div>

            {/* Filter Row */}
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Financial Year</label>
                <Select
                  value={year}
                  onValueChange={(v) => {
                    setYear(v);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="All Years" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Years</SelectItem>
                    {years.map((y) => (
                      <SelectItem key={y} value={y}>
                        {y}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Month</label>
                <Select
                  value={month}
                  onValueChange={(v) => {
                    setMonth(v);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="All Months" />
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
              </div>

              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Legal Entity</label>
                <Select
                  value={entityFilter}
                  onValueChange={(v) => {
                    setEntityFilter(v);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="All Legal Entities" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Legal Entities</SelectItem>
                    {entities.map((e) => (
                      <SelectItem key={e} value={e}>
                        {e}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Country</label>
                <Select
                  value={countryFilter}
                  onValueChange={(v) => {
                    setCountryFilter(v);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="All Countries" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Countries</SelectItem>
                    {countries.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Search</label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
                  <Input
                    className="h-9 pl-8 text-xs"
                    placeholder="Search by run ID or month..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Bucket Filter Pills */}
            <div className="inline-flex flex-wrap gap-1 rounded-xl border border-border/70 bg-background/40 p-1">
              {(
                [
                  { id: 'all', label: `All (${counts.all})` },
                  { id: 'hr', label: `Pending HR (${counts.hr})` },
                  { id: 'finance', label: `Pending Finance (${counts.finance})` },
                  { id: 'approved', label: `Approved (${counts.approved})` },
                  { id: 'attention', label: `Needs Attention (${counts.attention})` },
                ] as const
              ).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setBucket(b.id);
                    setPage(1);
                  }}
                  className={cn(
                    'rounded-lg px-3 py-1 text-xs font-medium transition-colors',
                    bucket === b.id
                      ? 'bg-primary/20 text-primary'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {b.label}
                </button>
              ))}
            </div>

            {/* Runs Table */}
            {runsQuery.isLoading ? (
              <LoadingState variant="rows" />
            ) : pagedRuns.length === 0 ? (
              <EmptyState
                title="No payroll runs found"
                description="Adjust your filters or create a payroll run from the Payroll Run Desk."
              />
            ) : (
              <div className="overflow-x-auto rounded-lg border border-border/70">
                <table className="w-full text-sm">
                  <thead className="border-b border-border/70 bg-muted/30 text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2.5 font-medium">#</th>
                      <th className="px-3 py-2.5 font-medium">Run ID</th>
                      <th className="px-3 py-2.5 font-medium">Month</th>
                      <th className="px-3 py-2.5 font-medium">Legal Entity</th>
                      <th className="px-3 py-2.5 font-medium text-right">Employees</th>
                      <th className="px-3 py-2.5 font-medium text-right">Net Payable</th>
                      <th className="px-3 py-2.5 font-medium">Status</th>
                      <th className="px-3 py-2.5 font-medium">Current Stage</th>
                      <th className="px-3 py-2.5 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {pagedRuns.map((r, i) => (
                      <tr key={r.id} className="hover:bg-muted/20">
                        <td className="px-3 py-2.5 text-xs text-muted-foreground">
                          {(currentPage - 1) * PAGE_SIZE + i + 1}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs font-medium text-foreground">
                          {r.name || r.id.slice(0, 8).toUpperCase()}
                        </td>
                        <td className="px-3 py-2.5 text-xs">{monthLabel(r.periodStart)}</td>
                        <td className="px-3 py-2.5 text-xs">
                          <span>{r.legalEntityName || '—'}</span>
                          {r.countryCode ? (
                            <Badge variant="outline" className="ml-1.5 px-1.5 py-0 text-[10px]">
                              {r.countryCode}
                            </Badge>
                          ) : null}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-xs">
                          {r.employeeCount}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-xs font-medium">
                          {formatMoney(r.totalNet, r.currencyCode)}
                        </td>
                        <td className="px-3 py-2.5">
                          <Badge variant="outline" className={cn('text-[11px]', statusTone(r))}>
                            {r.status}
                          </Badge>
                        </td>
                        <td className="px-3 py-2.5 text-xs text-muted-foreground">
                          {stageLabel(r)}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-7"
                              aria-label="Inspect payroll run"
                              onClick={() => setInspectRun(r)}
                            >
                              <Eye className="size-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              onClick={() => {
                                setRunId(r.id);
                                setActiveTab('reports');
                              }}
                            >
                              Report
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {totalPages > 1 && (
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  Page {currentPage} of {totalPages} ({visibleRuns.length} runs)
                </span>
                <div className="flex gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: REPORTS */}
      {tab === 'reports' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/80 bg-card/70 p-3">
            <div className="flex flex-wrap items-center gap-2">
        <Select value={runId || 'none'} onValueChange={(v) => setRunId(v === 'none' ? '' : v)}>
                <SelectTrigger className="h-9 w-80 text-xs">
            <SelectValue placeholder="Select payroll run" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Select run…</SelectItem>
                  {runs.map((r) => (
              <SelectItem key={r.id} value={r.id}>
                      {r.legalEntityName} · {monthLabel(r.periodStart)} ({r.status})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!runId || exporting !== null}
                onClick={() => void handleExport('xlsx')}
              >
                <Download className="mr-1.5 size-3.5" />
                {exporting === 'xlsx' ? 'Exporting…' : 'Export Excel'}
        </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!runId || exporting !== null}
                onClick={() => void handleExport('csv')}
              >
                <Download className="mr-1.5 size-3.5" />
                {exporting === 'csv' ? 'Exporting…' : 'Export CSV'}
        </Button>
      </div>
          </div>

          {varianceQuery.data && (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <KpiCard
                  label="Total Gross"
                  value={formatMoney(varianceQuery.data.totalGross, activeCurrency)}
                  note={`${varianceQuery.data.lineCount} employees`}
                  tone="neutral"
                />
                <KpiCard
                  label="Total Deductions"
                  value={formatMoney(totalDeductions, activeCurrency)}
                  note="Employee deductions"
                  tone="amber"
                />
                <KpiCard
                  label="Total Net Payable"
                  value={formatMoney(varianceQuery.data.totalNet, activeCurrency)}
                  note={`Avg: ${formatMoney(varianceQuery.data.averageNet, activeCurrency)}`}
                  tone="emerald"
                />
                <KpiCard
                  label="Total Employer Cost"
                  value={formatMoney(varianceQuery.data.totalEmployerCost, activeCurrency)}
                  note={`Errors: ${varianceQuery.data.errorCount}`}
                  tone="violet"
                />
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-border/80 bg-card/70 p-4">
                  <h3 className="mb-3 text-sm font-semibold text-foreground">
                    Salary Distribution
                  </h3>
                  <PieBreakdown
                    data={salaryDistribution}
                    centerLabel={{
                      value: formatMoney(salaryDistributionTotal, activeCurrency),
                      caption: 'Components',
                    }}
                    emptyTitle="No component totals for this period."
                    height={240}
                  />
                </div>

                <div className="rounded-xl border border-border/80 bg-card/70 p-4">
                  <h3 className="mb-3 text-sm font-semibold text-foreground">
                    Monthly Trend
                  </h3>
                  {monthlyTrend.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No processed runs available for monthly trend.
                    </p>
                  ) : (
                    <BarChart
                      data={monthlyTrend}
                      xKey="month"
                      series={[
                        { key: 'gross', label: 'Gross Salary' },
                        { key: 'deductions', label: 'Deductions' },
                        { key: 'net', label: 'Net Payable' },
                      ]}
                      height={240}
                    />
                  )}
                </div>
              </div>

              {varianceQuery.data.notes.length > 0 && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
                  <p className="font-semibold">Variance Notes</p>
                  <ul className="mt-1 list-disc pl-4 space-y-0.5">
                    {varianceQuery.data.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
                </div>
              )}
            </>
          )}

          {registerQuery.isLoading ? (
            <LoadingState variant="rows" />
          ) : registerQuery.data ? (
            <div className="space-y-3 rounded-xl border border-border/80 bg-card/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Payroll Register — {registerQuery.data.legalEntityName}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {formatShortDate(registerQuery.data.periodStart)} –{' '}
                    {formatShortDate(registerQuery.data.periodEnd)}
                  </p>
                </div>
                <div className="relative w-64">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
                  <Input
                    className="h-8 pl-8 text-xs"
                    placeholder="Search employee..."
                    value={registerSearch}
                    onChange={(e) => setRegisterSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border border-border/70">
                <table className="w-full text-sm">
                  <thead className="border-b border-border/70 bg-muted/30 text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2.5 font-medium">Employee</th>
                      <th className="px-3 py-2.5 font-medium text-right">Gross</th>
                      <th className="px-3 py-2.5 font-medium text-right">Deductions</th>
                      <th className="px-3 py-2.5 font-medium text-right">Net Payable</th>
                      <th className="px-3 py-2.5 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {registerRows.map((row) => (
                      <tr key={row.runLineId} className="hover:bg-muted/20">
                        <td className="px-3 py-2 text-xs">
                          <span className="font-medium text-foreground">
                            {row.employeeName || row.employeeCode || row.employeePublicId.slice(0, 8)}
                          </span>
                          {row.employeeCode ? (
                            <span className="ml-2 font-mono text-[11px] text-muted-foreground">
                              {row.employeeCode}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-xs">
                          {formatMoney(row.gross, activeCurrency)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-xs">
                          {formatMoney(row.deductions, activeCurrency)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-xs font-medium text-emerald-700 dark:text-emerald-300">
                          {formatMoney(row.net, activeCurrency)}
                        </td>
                        <td className="px-3 py-2 text-xs">
                          <Badge variant="outline" className="text-[11px]">
                            {row.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <EmptyState
              title="Select a payroll run"
              description="Choose a payroll run above to inspect its register, variance, and export files."
            />
          )}
        </div>
      )}

      {/* TAB 3: AUDIT */}
      {tab === 'audit' && (
        <div className="space-y-4 rounded-xl border border-border/80 bg-card/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-foreground">Payroll Audit Trail</h2>
              <p className="text-xs text-muted-foreground">
                Timeline of global payroll runs, approvals, configuration changes, and releases.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={auditRunFilter}
                onValueChange={(v) => {
                  setAuditRunFilter(v);
                  setAuditPage(1);
                }}
              >
                <SelectTrigger className="h-9 w-64 text-xs">
                  <SelectValue placeholder="Filter by run" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All company activity</SelectItem>
                  {runs.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.legalEntityName} · {monthLabel(r.periodStart)} ({r.status})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="relative w-56">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
                <Input
                  className="h-9 pl-8 text-xs"
                  placeholder="Search audit events..."
                  value={auditSearch}
                  onChange={(e) => {
                    setAuditSearch(e.target.value);
                    setAuditPage(1);
                  }}
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void auditQuery.refetch()}
                disabled={auditQuery.isFetching}
              >
                <RefreshCw
                  className={cn('mr-1.5 size-3.5', auditQuery.isFetching && 'animate-spin')}
                />
                Refresh
              </Button>
            </div>
          </div>

          {auditQuery.isLoading ? (
            <LoadingState variant="rows" />
          ) : pagedAudit.length === 0 ? (
            <EmptyState
              title="No audit events found"
              description="Global payroll actions and approvals will appear here."
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border/70">
          <table className="w-full text-sm">
                <thead className="border-b border-border/70 bg-muted/30 text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2.5 font-medium">When</th>
                    <th className="px-3 py-2.5 font-medium">Source</th>
                    <th className="px-3 py-2.5 font-medium">Action</th>
                    <th className="px-3 py-2.5 font-medium">Summary</th>
              </tr>
            </thead>
                <tbody className="divide-y divide-border/50">
                  {pagedAudit.map((row) => (
                    <tr key={row.id} className="hover:bg-muted/20">
                      <td className="px-3 py-2.5 whitespace-nowrap font-mono text-xs text-muted-foreground">
                        {whenLabel(row.createdDate)}
                      </td>
                      <td className="px-3 py-2.5 text-xs">
                        <Badge variant="outline" className="text-[10px]">
                          {row.source}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5 text-xs font-medium text-foreground">
                        {row.action}
                  </td>
                      <td className="px-3 py-2.5 text-xs text-muted-foreground">{row.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

          {auditTotalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Page {auditCurrentPage} of {auditTotalPages} ({filteredAudit.length} events)
              </span>
              <div className="flex gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={auditCurrentPage <= 1}
                  onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={auditCurrentPage >= auditTotalPages}
                  onClick={() => setAuditPage((p) => Math.min(auditTotalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Right-Side Run Inspection Drawer */}
      <Sheet open={inspectRun !== null} onOpenChange={(o) => !o && setInspectRun(null)}>
        <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-[500px]">
          <SheetHeader className="border-b border-border/80 bg-card px-5 py-4 text-left">
            <SheetTitle className="text-base font-semibold">
              {inspectRun?.name || inspectRun?.legalEntityName || 'Payroll Run Details'}
            </SheetTitle>
            <SheetDescription className="text-xs">
              {inspectRun ? `${monthLabel(inspectRun.periodStart)} · ${inspectRun.status}` : ''}
            </SheetDescription>
          </SheetHeader>

          {inspectRun ? (
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              <dl className="divide-y divide-border/50 rounded-xl border border-border/70 bg-card/70 text-sm">
                {[
                  { label: 'Run ID', value: inspectRun.name || inspectRun.id.slice(0, 8).toUpperCase() },
                  { label: 'Legal Entity', value: inspectRun.legalEntityName || '—' },
                  { label: 'Country / Currency', value: `${inspectRun.countryCode || '—'} (${inspectRun.currencyCode || '—'})` },
                  { label: 'Period', value: `${formatShortDate(inspectRun.periodStart)} – ${formatShortDate(inspectRun.periodEnd)}` },
                  { label: 'Employees', value: String(inspectRun.employeeCount) },
                  { label: 'Total Gross', value: formatMoney(inspectRun.totalGross, inspectRun.currencyCode) },
                  { label: 'Total Net Payable', value: formatMoney(inspectRun.totalNet, inspectRun.currencyCode) },
                  { label: 'Total Employer Cost', value: formatMoney(inspectRun.totalEmployerCost, inspectRun.currencyCode) },
                  { label: 'Status', value: inspectRun.status },
                  { label: 'Current Stage', value: stageLabel(inspectRun) },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="grid grid-cols-[140px_1fr] items-center gap-3 px-3.5 py-2.5"
                  >
                    <dt className="text-xs text-muted-foreground">{item.label}</dt>
                    <dd className="text-xs font-medium text-foreground">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}

          {inspectRun ? (
            <div className="flex items-center justify-end gap-2 border-t border-border/80 bg-card px-5 py-3">
              <Button type="button" variant="outline" size="sm" asChild>
                <Link to={`/global-payroll/run-desk`}>Open in Run Desk</Link>
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setRunId(inspectRun.id);
                  setInspectRun(null);
                  setActiveTab('reports');
                }}
              >
                View Report
              </Button>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </GlobalPayrollShell>
  );
}
