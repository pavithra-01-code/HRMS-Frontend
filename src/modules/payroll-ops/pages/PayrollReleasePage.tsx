import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Eye, Search } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';

import { MetricCard } from '@/components/common/MetricCard';
import { SideSheet } from '@/components/common/SideSheet';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { useAuthStore } from '@/stores/auth/auth.store';
import {
  payrollAdminApi,
  payrollAdminKeys,
  type PayrollRunBoardLine,
  type PayrollRunDeskRow,
  type PayslipAdminRow,
} from '@/services/hrms/payrollAdmin';
import type { PayslipView } from '@/services/hrms/payslips';
import { notify } from '@/services/notification/toast.service';

import { PayrollOpsShell } from '../components/PayrollOpsShell';
import { SegmentedTabButton, SegmentedTabList } from '../components/SegmentedTabs';
import { PayslipPreview } from '../components/PayslipPreview';
import { usePayrollAccess, usePayrollLookups, usePayrollRunAction } from '../hooks/usePayrollOps';
import { dayLabel, money } from '../utils/format';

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

export default function PayrollReleasePage() {
  const access = usePayrollAccess();
  const lookups = usePayrollLookups();
  const isSystemAdmin = useAuthStore((state) => state.user?.isSystemAdmin === true);
  const desk = useQuery({ queryKey: [...payrollAdminKeys.all, 'desk'], queryFn: payrollAdminApi.desk });
  const payslips = useQuery({
    queryKey: [...payrollAdminKeys.all, 'payslips', 'release'],
    queryFn: () => payrollAdminApi.payslips({}),
  });
  const [tab, setTab] = useState<'release' | 'admin'>('release');
  const showAmounts = access.data?.canViewAmounts !== false;
  const canRelease = Boolean(access.data?.canApprove);
  const canExport = Boolean(access.data?.canExport);
  const runs = desk.data ?? [];
  const slips = payslips.data?.items ?? [];

  return (
    <PayrollOpsShell
      title="Release Payslip"
      description="Release locked payroll to employees and manage payslip distribution."
    >
      <div className="flex gap-2 border-b">
        <SegmentedTabList>
          <SegmentedTabButton active={tab === 'release'} onClick={() => setTab('release')}>Release</SegmentedTabButton>
          <SegmentedTabButton active={tab === 'admin'} onClick={() => setTab('admin')}>Payslip Admin</SegmentedTabButton>
        </SegmentedTabList>
      </div>
      {desk.isLoading || payslips.isLoading ? <LoadingState /> : desk.isError ? (
        <EmptyState title="Payroll runs could not be loaded" description={getErrorMessage(desk.error)} />
      ) : tab === 'release' ? (
        <ReleaseTab
          runs={runs}
          slips={slips}
          showAmounts={showAmounts}
          canRelease={canRelease}
          canExport={canExport}
        />
      ) : (
        <AdminTab
          slips={slips}
          runs={runs}
          error={payslips.isError ? getErrorMessage(payslips.error) : ''}
          showAmounts={showAmounts}
          canExport={canExport}
          myDepartment={isSystemAdmin ? null : lookups.data?.myDepartmentName}
        />
      )}
    </PayrollOpsShell>
  );
}

function ReleaseTab({
  runs,
  slips,
  showAmounts,
  canRelease,
  canExport,
}: {
  runs: PayrollRunDeskRow[];
  slips: PayslipAdminRow[];
  showAmounts: boolean;
  canRelease: boolean;
  canExport: boolean;
}) {
  const months = useMemo(() => monthChoices(), []);
  const releasable = useMemo(
    () => runs.filter((row) => row.status === 'Locked' || row.status === 'Released'),
    [runs],
  );
  const [month, setMonth] = useState(releasable[0] ? monthKey(releasable[0].periodStart) : months[months.length - 2]?.key ?? months[0]?.key ?? '');
  const [group, setGroup] = useState('all');
  const [runId, setRunId] = useState(releasable[0]?.id ?? '');
  const [department, setDepartment] = useState('all');
  const [employeeId, setEmployeeId] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [preview, setPreview] = useState<PayslipView | null>(null);
  const [readyLine, setReadyLine] = useState<PayrollRunBoardLine | null>(null);
  const release = usePayrollRunAction();
  const board = useQuery({
    queryKey: [...payrollAdminKeys.all, 'board', runId],
    queryFn: () => payrollAdminApi.board(runId),
    enabled: Boolean(runId),
  });
  const runChoices = useMemo(
    () => releasable.filter((row) => monthKey(row.periodStart) === month && (group === 'all' || row.payGroup === group)),
    [releasable, month, group],
  );
  // Desk loads async — auto-pick month/run when a Locked/Released period becomes available.
  useEffect(() => {
    if (releasable.length === 0) return;
    const monthHasRun = releasable.some((row) => monthKey(row.periodStart) === month);
    if (!monthHasRun) {
      const next = releasable[0];
      if (next) {
        setMonth(monthKey(next.periodStart));
        setRunId(next.id);
      }
      return;
    }
    if (!runId || !runChoices.some((row) => row.id === runId)) {
      const preferred = runChoices[0] ?? releasable.find((row) => monthKey(row.periodStart) === month);
      if (preferred) setRunId(preferred.id);
    }
  }, [releasable, runChoices, month, runId]);
  const selected = runChoices.find((row) => row.id === runId) ?? null;
  // Release board should only show processed payslip-ready lines (exclude salary-gated orphans).
  const lines = (board.data?.lines ?? []).filter((row) => row.processStatus === 'Processed' || row.processStatus === 'Released');
  const visibleLines = lines.filter((row) => (department === 'all' || row.departmentName === department) && (employeeId === 'all' || row.employeeId === employeeId));
  const pages = Math.max(1, Math.ceil(visibleLines.length / pageSize));
  const current = Math.min(page, pages);
  const rows = visibleLines.slice((current - 1) * pageSize, current * pageSize);
  const released = selected?.status === 'Released';
  const locked = selected?.status === 'Locked';
  const canReleaseSelected = locked && !released;
  const pendingRuns = runs.filter((row) => row.status === 'Locked').length;
  const releasedRuns = runs.filter((row) => row.status === 'Released' && monthKey(row.periodStart) === month).length;
  const groups = Array.from(new Set(releasable.map((row) => row.payGroup).filter((item) => item)));
  const departmentNames = Array.from(new Set(lines.map((row) => row.departmentName).filter((name): name is string => Boolean(name))));

  const openPreview = async (line: PayrollRunBoardLine) => {
    const slip = slips.find((item) => item.employeeId === line.employeeId && item.payrollRunCode === selected?.runCode);
    if (!slip) {
      setReadyLine(line);
      return;
    }
    try {
      setPreview(await payrollAdminApi.payslipDetail(slip.id));
    } catch (error) {
      notify.error(error);
    }
  };

  return (
    <section className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Pending Release" value={String(pendingRuns)} note="Payroll runs" tone="violet" />
        <Kpi label="Released Runs" value={String(releasedRuns)} note="This month" tone="green" />
        <Kpi label="Employees" value={String(lines.length)} note="In selected run" tone="blue" />
        <Kpi label="Payslips" value={String(locked || released ? lines.length : 0)} note="To be released" tone="rose" />
      </div>
      <section className="rounded-2xl border bg-card">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
          <div>
            <h2 className="text-base font-semibold">Release Payslips</h2>
            <p className="text-sm text-muted-foreground">Select a locked payroll run and release payslips to employees. Lock the period in Run Payroll first.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" disabled={!selected || !canExport} onClick={() => { if (selected) void payrollAdminApi.dump(selected.id); }}>
              View Run Summary
            </Button>
            <Button
              type="button"
              disabled={!selected || !canReleaseSelected || !canRelease || release.isPending}
              onClick={() => { if (selected) release.mutate({ id: selected.id, mode: 'release' }); }}
            >
              {release.isPending ? 'Releasing…' : 'Release Payslips'}
            </Button>
          </div>
        </div>
        <div className="grid gap-3 px-5 py-4 md:grid-cols-5">
          <Filter label="Month" value={month} onChange={(value) => { setMonth(value); setRunId(''); setPage(1); }}>
            {months.map((item) => <SelectItem key={item.key} value={item.key}>{item.label}</SelectItem>)}
          </Filter>
          <Filter label="Pay Group" value={group} onChange={(value) => { setGroup(value); setRunId(''); setPage(1); }}>
            <SelectItem value="all">All Pay Groups</SelectItem>
            {groups.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
          </Filter>
          <Filter label="Payroll Run" value={runId || 'none'} onChange={(value) => { setRunId(value === 'none' ? '' : value); setPage(1); }}>
            <SelectItem value="none">Select a run</SelectItem>
            {runChoices.map((item) => <SelectItem key={item.id} value={item.id}>{item.runCode} ({item.status})</SelectItem>)}
          </Filter>
          <Filter label="Department" value={department} onChange={(value) => { setDepartment(value); setPage(1); }}>
            <SelectItem value="all">All Departments</SelectItem>
            {departmentNames.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
          </Filter>
          <Filter label="Employee" value={employeeId} onChange={(value) => { setEmployeeId(value); setPage(1); }}>
            <SelectItem value="all">All Employees</SelectItem>
            {lines.map((item) => <SelectItem key={item.employeeId} value={item.employeeId}>{item.employeeName}</SelectItem>)}
          </Filter>
        </div>
        {board.isLoading ? <LoadingState /> : runChoices.length === 0 ? (
          <EmptyState title="No locked payroll run" description="Lock the period in Run Payroll after finance approve, then select it here." />
        ) : !selected ? (
          <EmptyState title="Select a payroll run" description="Choose a locked or released run to see its employees." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-sm">
                <thead className="border-y bg-muted/40 text-left text-muted-foreground">
                  <tr>
                    {['#', 'Employee ID', 'Employee Name', 'Department', 'Gross Salary', 'Total Deductions', 'Net Payable', 'Payslip Status', 'Released On', 'Actions'].map((heading) => (
                      <th key={heading} className="px-3 py-2 font-medium">{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr><td className="px-3 py-8 text-center text-muted-foreground" colSpan={10}>No employees match these filters.</td></tr>
                  ) : rows.map((row, index) => {
                    const slip = slips.find((item) => item.employeeId === row.employeeId && item.payrollRunCode === selected.runCode);
                    return (
                      <tr key={row.employeeId} className="border-b last:border-0">
                        <td className="px-3 py-3">{(current - 1) * pageSize + index + 1}</td>
                        <td className="px-3 py-3 font-medium">{row.employeeCode}</td>
                        <td className="px-3 py-3">{row.employeeName}</td>
                        <td className="px-3 py-3">{row.departmentName || '—'}</td>
                        <td className="px-3 py-3">{money(row.grossAmount, showAmounts)}</td>
                        <td className="px-3 py-3">{money(row.totalDeductions, showAmounts)}</td>
                        <td className="px-3 py-3">{money(row.netAmount, showAmounts)}</td>
                        <td className="px-3 py-3"><Pill tone={released ? 'green' : 'blue'}>{released ? 'Released' : 'Ready'}</Pill></td>
                        <td className="px-3 py-3">{slip?.publishedDate ? dayLabel(slip.publishedDate) : '—'}</td>
                        <td className="px-3 py-3">
                          <Button type="button" size="sm" variant="ghost" onClick={() => { void openPreview(row); }}>Preview</Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pager page={current} pages={pages} total={visibleLines.length} pageSize={pageSize} onPage={setPage} onSize={setPageSize} />
          </>
        )}
      </section>
      <Sheet open={Boolean(preview)} onOpenChange={(open) => { if (!open) setPreview(null); }}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-3xl">
          <SheetHeader><SheetTitle>Payslip preview</SheetTitle></SheetHeader>
          {preview ? <SheetBody><PayslipPreview slip={preview} /></SheetBody> : null}
        </SheetContent>
      </Sheet>
      <SideSheet
        open={Boolean(readyLine)}
        onOpenChange={(open) => { if (!open) setReadyLine(null); }}
        title={readyLine?.employeeName ?? 'Employee'}
        description={
          readyLine
            ? `${readyLine.employeeCode} · ${readyLine.departmentName || 'No department'}`
            : undefined
        }
        width="lg"
      >
        {readyLine ? (
          <div className="grid gap-3 text-sm">
            <p>Gross {money(readyLine.grossAmount, showAmounts)}</p>
            <p>Deductions {money(readyLine.totalDeductions, showAmounts)}</p>
            <p>Net {money(readyLine.netAmount, showAmounts)}</p>
            <p className="text-muted-foreground">
              The payslip file is created when this run is released.
            </p>
          </div>
        ) : null}
      </SideSheet>
    </section>
  );
}

function AdminTab({
  slips,
  runs,
  error,
  showAmounts,
  canExport,
  myDepartment,
}: {
  slips: PayslipAdminRow[];
  runs: PayrollRunDeskRow[];
  error: string;
  showAmounts: boolean;
  canExport: boolean;
  myDepartment?: string | null;
}) {
  const queryClient = useQueryClient();
  const months = useMemo(() => monthChoices(), []);
  const [month, setMonth] = useState('all');
  const [group, setGroup] = useState('all');
  const [department, setDepartment] = useState('all');
  useEffect(() => {
    if (myDepartment) setDepartment(myDepartment);
  }, [myDepartment]);
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [picked, setPicked] = useState<string[]>([]);
  const [preview, setPreview] = useState<PayslipView | null>(null);
  const groups = Array.from(new Set(runs.map((row) => row.payGroup).filter((item) => item)));
  const departments = Array.from(new Set(slips.map((row) => row.departmentName).filter((name): name is string => Boolean(name))));
  const filtered = slips.filter((row) => {
    const key = `${row.year}-${String(row.month).padStart(2, '0')}`;
    const run = runs.find((item) => item.runCode === row.payrollRunCode);
    const term = search.trim().toLowerCase();
    const downloaded = Boolean(row.downloadedDate);
    return (month === 'all' || key === month)
      && (group === 'all' || run?.payGroup === group)
      && (department === 'all' || row.departmentName === department || row.departmentName?.endsWith(` - ${department}`))
      && (status === 'all' || (status === 'downloaded' ? downloaded : !downloaded))
      && (!term || row.employeeName.toLowerCase().includes(term) || row.employeeCode.toLowerCase().includes(term));
  });
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * pageSize, current * pageSize);
  const downloaded = filtered.filter((row) => row.downloadedDate).length;
  const bulk = useMutation({
    mutationFn: async (ids: string[]) => {
      for (const id of ids) await payrollAdminApi.downloadPayslip(id);
    },
    onSuccess: async () => {
      notify.success('Selected payslips downloaded');
      setPicked([]);
      await queryClient.invalidateQueries({ queryKey: payrollAdminKeys.all });
    },
    onError: (error) => notify.error(error),
  });

  return (
    <section className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Kpi label="Employees" value={String(filtered.length)} note={month === 'all' ? 'All months' : monthLabel(`${month}-01`)} tone="blue" />
        <Kpi label="Downloaded" value={String(downloaded)} note={filtered.length ? `${Math.round((downloaded / filtered.length) * 100)}%` : '0%'} tone="green" />
        <Kpi label="Not Downloaded" value={String(filtered.length - downloaded)} note={filtered.length ? `${Math.round(((filtered.length - downloaded) / filtered.length) * 100)}%` : '0%'} tone="rose" />
      </div>
      <section className="rounded-2xl border bg-card">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
          <div>
            <h2 className="text-base font-semibold">Payslip Admin</h2>
            <p className="text-sm text-muted-foreground">View and download payslips for employees.</p>
          </div>
          <Button type="button" disabled={!canExport || picked.length === 0 || bulk.isPending} onClick={() => bulk.mutate(picked)}>
            <Download /> {bulk.isPending ? 'Downloading…' : 'Bulk Actions'}
          </Button>
        </div>
        <div className="grid gap-3 px-5 py-4 md:grid-cols-4">
          <Filter label="Month" value={month} onChange={(value) => { setMonth(value); setPage(1); }}>
            <SelectItem value="all">All Months</SelectItem>
            {months.map((item) => <SelectItem key={item.key} value={item.key}>{item.label}</SelectItem>)}
          </Filter>
          <Filter label="Pay Group" value={group} onChange={(value) => { setGroup(value); setPage(1); }}>
            <SelectItem value="all">All Pay Groups</SelectItem>
            {groups.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
          </Filter>
          <Filter label="Department" value={department} onChange={(value) => { setDepartment(value); setPage(1); }}>
            <SelectItem value="all">All Departments</SelectItem>
            {myDepartment ? <SelectItem value={myDepartment}>My Department ({myDepartment})</SelectItem> : null}
            {departments.filter((item) => item !== myDepartment).map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
          </Filter>
          <Filter label="Status" value={status} onChange={(value) => { setStatus(value); setPage(1); }}>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="downloaded">Downloaded</SelectItem>
            <SelectItem value="pending">Not Downloaded</SelectItem>
          </Filter>
        </div>
        <div className="px-5 pb-3">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search by employee name or ID..." value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
          </div>
        </div>
        {error ? <EmptyState title="Payslips could not be loaded" description={error} /> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <thead className="border-y bg-muted/40 text-left text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">
                      <Checkbox
                        checked={rows.length > 0 && rows.every((row) => picked.includes(row.id))}
                        onCheckedChange={(checked) => {
                          const ids = rows.map((row) => row.id);
                          setPicked((currentIds) => checked ? Array.from(new Set([...currentIds, ...ids])) : currentIds.filter((id) => !ids.includes(id)));
                        }}
                        aria-label="Select page"
                      />
                    </th>
                    {['Employee ID', 'Employee Name', 'Department', 'Gross Salary', 'Net Payable', 'Download Status', 'Actions'].map((heading) => (
                      <th key={heading} className="px-3 py-2 font-medium">{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr><td className="px-3 py-8 text-center text-muted-foreground" colSpan={7}>No released payslips match these filters.</td></tr>
                  ) : rows.map((row) => (
                    <tr key={row.id} className="border-b last:border-0">
                      <td className="px-3 py-3">
                        <Checkbox
                          checked={picked.includes(row.id)}
                          onCheckedChange={(checked) => setPicked((currentIds) => checked ? [...currentIds, row.id] : currentIds.filter((id) => id !== row.id))}
                          aria-label={`Select ${row.employeeCode}`}
                        />
                      </td>
                      <td className="px-3 py-3 font-medium">{row.employeeCode}</td>
                      <td className="px-3 py-3">{row.employeeName}</td>
                      <td className="px-3 py-3">{row.departmentName || '—'}</td>
                      <td className="px-3 py-3">{money(row.grossEarnings, showAmounts)}</td>
                      <td className="px-3 py-3">{money(row.netPay, showAmounts)}</td>
                      <td className="px-3 py-3"><Pill tone={row.downloadedDate ? 'green' : 'rose'}>{row.downloadedDate ? 'Downloaded' : 'Not Downloaded'}</Pill></td>
                      <td className="px-3 py-3">
                        <div className="flex gap-1">
                          <Button type="button" size="sm" variant="ghost" onClick={() => { void payrollAdminApi.payslipDetail(row.id).then(setPreview).catch((error) => notify.error(error)); }}>
                            <Eye className="size-4" /> View
                          </Button>
                          <Button type="button" size="icon" variant="ghost" aria-label={`Download ${row.employeeCode}`} disabled={!canExport} onClick={() => { void payrollAdminApi.downloadPayslip(row.id).then(() => queryClient.invalidateQueries({ queryKey: payrollAdminKeys.all })); }}>
                            <Download className="size-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={current} pages={pages} total={filtered.length} pageSize={pageSize} onPage={setPage} onSize={setPageSize} />
          </>
        )}
      </section>
      <Sheet open={Boolean(preview)} onOpenChange={(open) => { if (!open) setPreview(null); }}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-3xl">
          <SheetHeader><SheetTitle>Payslip</SheetTitle></SheetHeader>
          {preview ? <SheetBody><PayslipPreview slip={preview} /></SheetBody> : null}
        </SheetContent>
      </Sheet>
    </section>
  );
}

function Filter({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
        <SelectContent>{children}</SelectContent>
      </Select>
    </label>
  );
}

function Kpi({
  label,
  value,
  note,
  tone,
}: {
  label: string;
  value: string;
  note: string;
  tone: 'violet' | 'green' | 'blue' | 'rose';
}) {
  return <MetricCard label={label} value={value} note={note} tone={tone} />;
}

function Pill({ tone, children }: { tone: 'blue' | 'green' | 'rose'; children: string }) {
  const toneClass =
    tone === 'blue'
      ? 'border-info/30 bg-info/10 text-info'
      : tone === 'green'
        ? 'border-success/30 bg-success/10 text-success'
        : 'border-destructive/30 bg-destructive/10 text-destructive';
  return (
    <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${toneClass}`}>
      {children}
    </span>
  );
}

function Pager({ page, pages, total, pageSize, onPage, onSize }: { page: number; pages: number; total: number; pageSize: number; onPage: (page: number) => void; onSize: (size: number) => void }) {
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm text-muted-foreground">
      <span>Showing {start} to {Math.min(page * pageSize, total)} of {total}</span>
      <div className="flex items-center gap-2">
        <Button type="button" size="sm" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
        <span>{page} / {pages}</span>
        <Button type="button" size="sm" variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</Button>
        <Select value={String(pageSize)} onValueChange={(value) => { onSize(Number(value)); onPage(1); }}>
          <SelectTrigger className="w-[110px]"><SelectValue /></SelectTrigger>
          <SelectContent>{[10, 25, 50].map((size) => <SelectItem key={size} value={String(size)}>{size} / page</SelectItem>)}</SelectContent>
        </Select>
      </div>
    </div>
  );
}
