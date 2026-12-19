import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Eye, RefreshCw, Search } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';

import { BarChart } from '@/components/charts/BarChart';
import { MetricCard } from '@/components/common/MetricCard';
import { PieBreakdown } from '@/components/charts/PieBreakdown';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DrawerEmpty,
  DrawerScroll,
  DrawerSearch,
} from '@/roles/super-admin/home/drawers/DrawerList';
import { DrawerShell } from '@/roles/super-admin/home/drawers/DrawerShell';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  payrollAdminApi,
  payrollAdminKeys,
  type PayrollAuditRow,
  type PayrollReportPack,
  type PayrollReportPerson,
  type PayrollRunDeskRow,
} from '@/services/hrms/payrollAdmin';
import { notify } from '@/services/notification/toast.service';
import { useAuthStore } from '@/stores/auth/auth.store';

import { PayrollOpsShell } from '../components/PayrollOpsShell';
import { SegmentedTabButton, SegmentedTabList } from '../components/SegmentedTabs';
import { usePayrollAccess, usePayrollLookups } from '../hooks/usePayrollOps';
import { money } from '../utils/format';

const PAGE_SIZE = 10;
/** Distinct fills for dark / black-gold themes (avoid light pastels). */
const COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--primary)',
  'var(--warning)',
  'var(--success)',
  'var(--info)',
  'var(--destructive)',
  'var(--violet)',
];

const ACTION_LABEL: Record<string, string> = {
  PAYROLL_RUN_CREATE: 'Created Payroll Run',
  PAYROLL_RUN_UPDATE: 'Updated Payroll Run',
  PAYROLL_RUN_PROCESS: 'Processed Payroll',
  PAYROLL_HR_VERIFY: 'Verified Payroll',
  PAYROLL_FINANCE_APPROVE: 'Approved Payroll',
  PAYROLL_RUN_LOCK: 'Locked Payroll',
  PAYROLL_RUN_RELEASE: 'Approved for release',
  PAYROLL_RUN_SEND_BACK: 'Sent Back',
  PAYROLL_RUN_CANCEL: 'Cancelled Payroll Run',
  PAYROLL_LINE_VERIFY: 'Verified Payroll Line',
  PAYROLL_DESK_EDIT: 'Edited Payroll',
  PAYROLL_LOCK: 'Locked Payroll',
};

type Bucket = 'all' | 'hr' | 'finance' | 'approved' | 'attention';

function monthKey(value?: string | null) {
  return (value ?? '').slice(0, 7);
}

function monthLabel(value?: string | null) {
  if (!value) return '—';
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value.slice(0, 7);
  return date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

function when(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function isoDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function bucketOf(row: PayrollRunDeskRow): Exclude<Bucket, 'all'> | 'other' {
  if (row.needsAttention) return 'attention';
  if (row.status === 'Processing') return 'hr';
  if (row.status === 'Processed') return 'finance';
  if (row.status === 'Approved' || row.status === 'Locked' || row.status === 'Released') return 'approved';
  return 'other';
}

function stageLabel(row: PayrollRunDeskRow) {
  const bucket = bucketOf(row);
  if (bucket === 'attention') return 'Needs Attention';
  if (bucket === 'hr') return 'HR Verification';
  if (bucket === 'finance') return 'Finance Approval';
  if (bucket === 'approved') return 'Completed';
  return row.status;
}

function statusLabel(row: PayrollRunDeskRow) {
  const bucket = bucketOf(row);
  if (bucket === 'attention') return 'Needs Attention';
  if (bucket === 'approved') return 'Approved';
  if (bucket === 'hr' || bucket === 'finance') return 'Pending';
  return row.status;
}

export default function PayrollReportDeskPage() {
  const access = usePayrollAccess();
  const lookups = usePayrollLookups();
  const isSystemAdmin = useAuthStore((state) => state.user?.isSystemAdmin === true);
  const queryClient = useQueryClient();
  const desk = useQuery({ queryKey: [...payrollAdminKeys.all, 'desk'], queryFn: payrollAdminApi.desk });
  const [tab, setTab] = useState<'approvals' | 'reports' | 'audit'>('approvals');
  const show = access.data?.canViewAmounts !== false;
  const canExport = Boolean(access.data?.canExport);
  const yearNow = new Date().getFullYear();
  const [year, setYear] = useState(String(yearNow));

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: payrollAdminKeys.all });
  };

  return (
    <PayrollOpsShell title="Reports" description="View payroll approvals, reports and audit trail.">
      <div className="flex flex-wrap gap-2">
        <SegmentedTabList>
          <SegmentedTabButton active={tab === 'approvals'} onClick={() => setTab('approvals')}>Approvals</SegmentedTabButton>
          <SegmentedTabButton active={tab === 'reports'} onClick={() => setTab('reports')}>Reports</SegmentedTabButton>
          {isSystemAdmin ? <SegmentedTabButton active={tab === 'audit'} onClick={() => setTab('audit')}>Audit</SegmentedTabButton> : null}
        </SegmentedTabList>
      </div>
      {desk.isLoading ? <LoadingState /> : desk.isError ? (
        <EmptyState title="Payroll runs could not be loaded" description={getErrorMessage(desk.error)} />
      ) : tab === 'approvals' ? (
        <ApprovalsTab
          runs={desk.data ?? []}
          departments={lookups.data?.departments ?? []}
          year={year}
          onYear={setYear}
          show={show}
          onRefresh={refresh}
        />
      ) : tab === 'reports' ? (
        <ReportsTab
          departments={lookups.data?.departments ?? []}
          runs={desk.data ?? []}
          year={year}
          onYear={setYear}
          show={show}
          canExport={canExport}
        />
      ) : (
        <AuditTab runs={desk.data ?? []} onRefresh={refresh} />
      )}
    </PayrollOpsShell>
  );
}

function ApprovalsTab({
  runs,
  departments,
  year,
  onYear,
  show,
  onRefresh,
}: {
  runs: PayrollRunDeskRow[];
  departments: { id: string; name: string }[];
  year: string;
  onYear: (year: string) => void;
  show: boolean;
  onRefresh: () => void;
}) {
  const [month, setMonth] = useState('all');
  const [department, setDepartment] = useState('all');
  const [group, setGroup] = useState('all');
  const [search, setSearch] = useState('');
  const [bucket, setBucket] = useState<Bucket>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<PayrollRunDeskRow | null>(null);
  const groups = Array.from(new Set(runs.map((row) => row.payGroup).filter(Boolean)));
  const months = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0'));
  const inYear = runs.filter((row) => monthKey(row.periodStart).startsWith(year));
  const filtered = inYear.filter((row) => {
    const key = monthKey(row.periodStart);
    const term = search.trim().toLowerCase();
    return (month === 'all' || key.endsWith(`-${month}`))
      && (department === 'all' || row.departmentName === department)
      && (group === 'all' || row.payGroup === group)
      && (!term || row.runCode.toLowerCase().includes(term) || monthLabel(row.periodStart).toLowerCase().includes(term));
  });
  const queued = filtered.filter((row) => bucketOf(row) !== 'other');
  const counts = {
    all: queued.length,
    hr: queued.filter((row) => bucketOf(row) === 'hr').length,
    finance: queued.filter((row) => bucketOf(row) === 'finance').length,
    approved: queued.filter((row) => bucketOf(row) === 'approved').length,
    attention: queued.filter((row) => bucketOf(row) === 'attention').length,
  };
  const visible = queued.filter((row) => bucket === 'all' || bucketOf(row) === bucket);
  const pages = Math.max(1, Math.ceil(visible.length / pageSize));
  const current = Math.min(page, pages);
  const rows = visible.slice((current - 1) * pageSize, current * pageSize);

  return (
    <section className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Pending HR Verification" value={String(counts.hr)} note="Payroll runs" tone="amber" />
        <Kpi label="Pending Finance Approval" value={String(counts.finance)} note="Payroll runs" tone="violet" />
        <Kpi label="Approved Runs" value={String(counts.approved)} note="This year" tone="green" />
        <Kpi label="Needs Attention" value={String(counts.attention)} note="Needs attention" tone="rose" />
      </div>
      <section className="rounded-2xl border bg-card">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
          <div>
            <h2 className="text-base font-semibold">Payroll Approvals</h2>
            <p className="text-sm text-muted-foreground">Review and approve payroll runs.</p>
          </div>
          <Button type="button" variant="outline" onClick={onRefresh}><RefreshCw className="size-4" /> Refresh</Button>
        </div>
        <div className="grid gap-3 px-5 py-4 md:grid-cols-5">
          <Filter label="Financial Year" value={year} onChange={(value) => { onYear(value); setPage(1); }}>
            {[0, 1, 2, 3].map((offset) => {
              const item = String(new Date().getFullYear() - offset);
              return <SelectItem key={item} value={item}>{item}</SelectItem>;
            })}
          </Filter>
          <Filter label="Month" value={month} onChange={(value) => { setMonth(value); setPage(1); }}>
            <SelectItem value="all">All Months</SelectItem>
            {months.map((item) => <SelectItem key={item} value={item}>{monthLabel(`${year}-${item}-01`)}</SelectItem>)}
          </Filter>
          <Filter label="Department" value={department} onChange={(value) => { setDepartment(value); setPage(1); }}>
            <SelectItem value="all">All Departments</SelectItem>
            {departments.map((item) => <SelectItem key={item.id} value={item.name}>{item.name}</SelectItem>)}
          </Filter>
          <Filter label="Pay Group" value={group} onChange={(value) => { setGroup(value); setPage(1); }}>
            <SelectItem value="all">All Pay Groups</SelectItem>
            {groups.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
          </Filter>
          <label className="grid gap-1.5 text-sm">
            <span className="text-muted-foreground">Search</span>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search by run ID or month..." value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
            </div>
          </label>
        </div>
        <div className="px-5 pb-3">
          <SegmentedTabList className="flex-wrap">
            {([
              ['all', `All (${counts.all})`],
              ['hr', `Pending HR (${counts.hr})`],
              ['finance', `Pending Finance (${counts.finance})`],
              ['approved', `Approved (${counts.approved})`],
              ['attention', `Needs Attention (${counts.attention})`],
            ] as const).map(([id, label]) => (
              <SegmentedTabButton key={id} active={bucket === id} onClick={() => { setBucket(id); setPage(1); }}>{label}</SegmentedTabButton>
            ))}
          </SegmentedTabList>
        </div>
        <DataTable
          headings={['#', 'Run ID', 'Month', 'Pay Group', 'Employees', 'Net Payable', 'Status', 'Current Stage', 'Actions']}
          rows={rows}
          page={current}
          pages={pages}
          total={visible.length}
          pageSize={pageSize}
          empty="No payroll runs match these filters."
          onPage={setPage}
          onSize={setPageSize}
          render={(row, index) => (
            <tr key={row.id} className="border-b last:border-0">
              <td className="px-3 py-3">{(current - 1) * pageSize + index + 1}</td>
              <td className="px-3 py-3 font-medium">{row.runCode}</td>
              <td className="px-3 py-3">{monthLabel(row.periodStart)}</td>
              <td className="px-3 py-3">{row.payGroup}</td>
              <td className="px-3 py-3">{row.employeeCount}</td>
              <td className="px-3 py-3">{money(row.totalNet, show)}</td>
              <td className="px-3 py-3"><Pill tone={statusLabel(row) === 'Approved' ? 'green' : statusLabel(row) === 'Needs Attention' ? 'rose' : 'amber'}>{statusLabel(row)}</Pill></td>
              <td className="px-3 py-3">{stageLabel(row)}</td>
              <td className="px-3 py-3">
                <Button type="button" size="sm" variant="ghost" onClick={() => setSelected(row)}><Eye className="size-4" /> View</Button>
              </td>
            </tr>
          )}
        />
      </section>
      <Sheet open={Boolean(selected)} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader><SheetTitle>{selected?.runCode}</SheetTitle></SheetHeader>
          {selected ? (
            <SheetBody>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <Item label="Month" value={monthLabel(selected.periodStart)} />
                <Item label="Pay Group" value={selected.payGroup} />
                <Item label="Scope" value={selected.departmentName || 'All Employees'} />
                <Item label="Employees" value={String(selected.employeeCount)} />
                <Item label="Net Payable" value={money(selected.totalNet, show)} />
                <Item label="Status" value={statusLabel(selected)} />
                <Item label="Current Stage" value={stageLabel(selected)} />
                <Item label="Gross" value={money(selected.totalGross, show)} />
              </dl>
            </SheetBody>
          ) : null}
        </SheetContent>
      </Sheet>
    </section>
  );
}

function ReportsTab({
  departments,
  runs,
  year,
  onYear,
  show,
  canExport,
}: {
  departments: { id: string; name: string }[];
  runs: PayrollRunDeskRow[];
  year: string;
  onYear: (year: string) => void;
  show: boolean;
  canExport: boolean;
}) {
  const [month, setMonth] = useState('all');
  const [department, setDepartment] = useState('all');
  const [group, setGroup] = useState('all');
  const [section, setSection] = useState('summary');
  const [page, setPage] = useState(1);
  const groups = Array.from(new Set(runs.map((row) => row.payGroup).filter(Boolean)));
  const departmentId = departments.find((item) => item.id === department)?.id;
  const pack = useQuery({
    queryKey: [...payrollAdminKeys.all, 'report-pack', year, month, department, group],
    queryFn: () => payrollAdminApi.reportPack({
      year: Number(year),
      month: month === 'all' ? undefined : Number(month),
      departmentId: department === 'all' ? undefined : departmentId,
      payGroup: group === 'all' ? undefined : group,
    }),
  });
  const data = pack.data;
  const titleMonth = month === 'all' ? year : monthLabel(`${year}-${month}-01`);

  const download = async () => {
    try {
      await payrollAdminApi.filteredDump({
        year: Number(year),
        month: month === 'all' ? undefined : Number(month),
      });
      notify.success('Report downloaded');
    } catch (error) {
      notify.error(error, 'Download failed');
    }
  };

  return (
    <section id="payroll-report-print" className="space-y-4 rounded-2xl border bg-card">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
        <div>
          <h2 className="text-base font-semibold">Payroll Reports</h2>
          <p className="text-sm text-muted-foreground">Generate and download payroll reports.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={!canExport} onClick={() => { void download(); }}>Export</Button>
          <Button type="button" variant="outline" onClick={() => window.print()}><Download className="size-4" /> Download PDF</Button>
          <Button type="button" disabled={!canExport} onClick={() => { void download(); }}><Download className="size-4" /> Download Excel</Button>
        </div>
      </div>
      <div className="grid gap-3 px-5 md:grid-cols-4">
        <Filter label="Financial Year" value={year} onChange={onYear}>
          {[0, 1, 2, 3].map((offset) => {
            const item = String(new Date().getFullYear() - offset);
            return <SelectItem key={item} value={item}>{item}</SelectItem>;
          })}
        </Filter>
        <Filter label="Month" value={month} onChange={(value) => { setMonth(value); setPage(1); }}>
          <SelectItem value="all">All Months</SelectItem>
          {Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0')).map((item) => (
            <SelectItem key={item} value={item}>{monthLabel(`${year}-${item}-01`)}</SelectItem>
          ))}
        </Filter>
        <Filter label="Department" value={department} onChange={(value) => { setDepartment(value); setPage(1); }}>
          <SelectItem value="all">All Departments</SelectItem>
          {departments.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
        </Filter>
        <Filter label="Pay Group" value={group} onChange={(value) => { setGroup(value); setPage(1); }}>
          <SelectItem value="all">All Pay Groups</SelectItem>
          {groups.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
        </Filter>
      </div>
      <div className="px-5">
        <SegmentedTabList className="flex-wrap">
          {[
            ['summary', 'Payroll Summary'],
            ['employees', 'Employee Wise'],
            ['departments', 'Department Wise'],
            ['statutory', 'Statutory Report'],
            ['bank', 'Bank Transfer'],
            ['custom', 'Custom Report'],
          ].map(([id, label]) => (
            <SegmentedTabButton key={id} active={section === id} onClick={() => { if (!id) return; setSection(id); setPage(1); }}>{label}</SegmentedTabButton>
          ))}
        </SegmentedTabList>
      </div>
      <div className="px-5 pb-5">
        {pack.isLoading ? <LoadingState /> : pack.isError ? (
          <EmptyState title="Report could not be loaded" description={getErrorMessage(pack.error)} />
        ) : !data ? null : section === 'summary' ? (
          <Summary data={data} title={titleMonth} show={show} />
        ) : section === 'employees' || section === 'custom' ? (
          <PersonTable rows={data.employees} page={page} onPage={setPage} show={show} bank={false} />
        ) : section === 'bank' ? (
          <PersonTable rows={data.employees} page={page} onPage={setPage} show={show} bank />
        ) : section === 'departments' ? (
          <DepartmentTable rows={data.departments} show={show} />
        ) : (
          <StatutoryTable rows={data.statutory} show={show} />
        )}
      </div>
    </section>
  );
}

type ReportDrilldown =
  | { kind: 'component'; name: string; amount: number }
  | { kind: 'trend'; month: string; series: 'gross' | 'deductions' | 'net'; value: number; gross: number; deductions: number; net: number };

function Summary({ data, title, show }: { data: PayrollReportPack; title: string; show: boolean }) {
  const [drilldown, setDrilldown] = useState<ReportDrilldown | null>(null);
  const [search, setSearch] = useState('');
  const total = data.components.reduce((sum, row) => sum + row.amount, 0);
  const trend = data.trend.map((row) => ({
    month: row.periodLabel,
    gross: row.totalGross,
    deductions: row.totalDeductions,
    net: row.totalNet,
  }));
  const pieSlices = data.components.map((row, index) => ({
    // CSS-safe key — component names often contain spaces and break --color-* fills.
    key: `component-${index}`,
    label: row.name,
    value: row.amount,
    color: COLORS[index % COLORS.length],
  }));
  const people = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const sorted = [...data.employees].sort((a, b) => {
      if (drilldown?.kind === 'component') {
        const deductionLike = /pf|provident|esi|tax|pt|deduct|lwf|tds/i.test(drilldown.name);
        return deductionLike ? b.deductions - a.deductions : b.gross - a.gross;
      }
      if (drilldown?.kind === 'trend') {
        if (drilldown.series === 'deductions') return b.deductions - a.deductions;
        if (drilldown.series === 'net') return b.net - a.net;
        return b.gross - a.gross;
      }
      return b.net - a.net;
    });
    if (!needle) return sorted;
    return sorted.filter((row) =>
      `${row.employeeCode} ${row.employeeName} ${row.departmentName ?? ''}`.toLowerCase().includes(needle),
    );
  }, [data.employees, drilldown, search]);

  const drawerTitle =
    drilldown?.kind === 'component'
      ? drilldown.name
      : drilldown?.kind === 'trend'
        ? `${drilldown.month} · ${drilldown.series === 'gross' ? 'Gross Salary' : drilldown.series === 'deductions' ? 'Deductions' : 'Net Payable'}`
        : 'Payroll detail';
  const drawerDescription =
    drilldown?.kind === 'component'
      ? `Salary distribution · ${title}`
      : drilldown?.kind === 'trend'
        ? `Monthly trend · ${title}`
        : undefined;
  const drawerAmount =
    drilldown?.kind === 'component'
      ? drilldown.amount
      : drilldown?.kind === 'trend'
        ? drilldown.value
        : 0;

  return (
    <div className="space-y-4">
      <h3 className="font-medium">Payroll Summary · {title}</h3>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Total Employees" value={String(data.employeeCount)} note="In selected runs" tone="blue" />
        <Kpi label="Total Gross Salary" value={money(data.totalGross, show)} note="Earnings" tone="violet" />
        <Kpi label="Total Deductions" value={money(data.totalDeductions, show)} note="Deductions" tone="amber" />
        <Kpi label="Net Payable" value={money(data.totalNet, show)} note="After deductions" tone="green" />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-xl border p-4">
          <h3 className="mb-3 font-medium">Salary Distribution</h3>
          <PieBreakdown
            data={pieSlices}
            centerLabel={{ value: money(total, show), caption: 'Components' }}
            emptyTitle="No component totals for this period."
            onSliceClick={(slice) => {
              setSearch('');
              setDrilldown({ kind: 'component', name: slice.label, amount: slice.value });
            }}
          />
        </section>
        <section className="rounded-xl border p-4">
          <h3 className="mb-3 font-medium">Monthly Trend</h3>
          {trend.length === 0 ? <p className="text-sm text-muted-foreground">No processed runs in this year.</p> : (
            <BarChart
              data={trend}
              xKey="month"
              series={[
                { key: 'gross', label: 'Gross Salary' },
                { key: 'deductions', label: 'Deductions' },
                { key: 'net', label: 'Net Payable' },
              ]}
              height={240}
              onBarClick={(row, seriesKey) => {
                const series = seriesKey as 'gross' | 'deductions' | 'net';
                setSearch('');
                setDrilldown({
                  kind: 'trend',
                  month: String(row.month),
                  series,
                  value: Number(row[series] ?? 0),
                  gross: Number(row.gross ?? 0),
                  deductions: Number(row.deductions ?? 0),
                  net: Number(row.net ?? 0),
                });
              }}
            />
          )}
        </section>
      </div>

      <DrawerShell
        open={Boolean(drilldown)}
        onOpenChange={(open) => {
          if (!open) {
            setDrilldown(null);
            setSearch('');
          }
        }}
        title={drawerTitle}
        description={drawerDescription}
        count={people.length}
        footerHref="/ops/payroll/run-desk"
        footerLabel="Open Run Payroll"
      >
        <div className="grid gap-3 border-b px-5 py-4 sm:grid-cols-2 sm:px-6 xl:grid-cols-4">
          <Kpi
            label={drilldown?.kind === 'trend' ? 'Selected amount' : 'Component total'}
            value={money(drawerAmount, show)}
            note={
              drilldown?.kind === 'component' && total > 0
                ? `${((drilldown.amount / total) * 100).toFixed(1)}% of distribution`
                : title
            }
            tone="violet"
          />
          {drilldown?.kind === 'trend' ? (
            <>
              <Kpi label="Gross Salary" value={money(drilldown.gross, show)} note={drilldown.month} tone="amber" />
              <Kpi label="Deductions" value={money(drilldown.deductions, show)} note={drilldown.month} tone="rose" />
              <Kpi label="Net Payable" value={money(drilldown.net, show)} note={drilldown.month} tone="green" />
            </>
          ) : (
            <>
              <Kpi label="Employees" value={String(data.employeeCount)} note="In selected runs" tone="blue" />
              <Kpi label="Period gross" value={money(data.totalGross, show)} note={title} tone="amber" />
              <Kpi label="Period net" value={money(data.totalNet, show)} note={title} tone="green" />
            </>
          )}
        </div>
        <DrawerSearch onSearch={setSearch} placeholder="Search employee by name or ID…" />
        <DrawerScroll>
          <ReportPeopleGrid rows={people} show={show} emptyHint="No employees match this selection." />
        </DrawerScroll>
      </DrawerShell>
    </div>
  );
}

function ReportPeopleGrid({
  rows,
  show,
  emptyHint,
}: {
  rows: PayrollReportPerson[];
  show: boolean;
  emptyHint: string;
}) {
  if (rows.length === 0) return <DrawerEmpty title="No people found" hint={emptyHint} />;

  return (
    <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {rows.map((row) => (
        <li
          key={row.employeeCode}
          className="rounded-xl border border-border/70 bg-card px-3 py-3 hover:border-primary/30 hover:bg-muted/40"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium leading-tight">{row.employeeName}</p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {[row.employeeCode, row.departmentName].filter(Boolean).join(' · ')}
              </p>
            </div>
            <span className="shrink-0 text-sm font-semibold tabular-nums">{money(row.net, show)}</span>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
            <span>Gross {money(row.gross, show)}</span>
            <span className="text-right">Ded. {money(row.deductions, show)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

function PersonTable({
  rows,
  page,
  onPage,
  show,
  bank,
}: {
  rows: PayrollReportPack['employees'];
  page: number;
  onPage: (page: number) => void;
  show: boolean;
  bank: boolean;
}) {
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-sm">
        <thead className="border-y bg-muted/40 text-left text-muted-foreground">
          <tr>
            {(bank
              ? ['Employee ID', 'Employee Name', 'Department', 'Net Payable', 'Bank', 'Account', 'IFSC']
              : ['Employee ID', 'Employee Name', 'Department', 'Gross Salary', 'Deductions', 'Net Payable']
            ).map((heading) => <th key={heading} className="px-3 py-2 font-medium">{heading}</th>)}
          </tr>
        </thead>
        <tbody>
          {visible.length === 0 ? (
            <tr><td className="px-3 py-8 text-center text-muted-foreground" colSpan={bank ? 7 : 6}>No payroll lines match these filters.</td></tr>
          ) : visible.map((row) => (
            <tr key={row.employeeCode} className="border-b last:border-0">
              <td className="px-3 py-3 font-medium">{row.employeeCode}</td>
              <td className="px-3 py-3">{row.employeeName}</td>
              <td className="px-3 py-3">{row.departmentName || '—'}</td>
              {bank ? (
                <>
                  <td className="px-3 py-3">{money(row.net, show)}</td>
                  <td className="px-3 py-3">{row.bankName || 'Not on file'}</td>
                  <td className="px-3 py-3">{row.accountLast4 ? `••••${row.accountLast4}` : '—'}</td>
                  <td className="px-3 py-3">{row.ifscCode || '—'}</td>
                </>
              ) : (
                <>
                  <td className="px-3 py-3">{money(row.gross, show)}</td>
                  <td className="px-3 py-3">{money(row.deductions, show)}</td>
                  <td className="px-3 py-3">{money(row.net, show)}</td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <Pager page={current} pages={pages} total={rows.length} pageSize={PAGE_SIZE} onPage={onPage} />
    </div>
  );
}

function DepartmentTable({ rows, show }: { rows: PayrollReportPack['departments']; show: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="border-y bg-muted/40 text-left text-muted-foreground">
          <tr>{['Department', 'Employees', 'Gross Salary', 'Deductions', 'Net Payable'].map((heading) => <th key={heading} className="px-3 py-2 font-medium">{heading}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length === 0 ? <tr><td className="px-3 py-8 text-center text-muted-foreground" colSpan={5}>No department totals for this period.</td></tr> : rows.map((row) => (
            <tr key={row.departmentName} className="border-b last:border-0">
              <td className="px-3 py-3 font-medium">{row.departmentName}</td>
              <td className="px-3 py-3">{row.employees}</td>
              <td className="px-3 py-3">{money(row.gross, show)}</td>
              <td className="px-3 py-3">{money(row.deductions, show)}</td>
              <td className="px-3 py-3">{money(row.net, show)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StatutoryTable({ rows, show }: { rows: PayrollReportPack['statutory']; show: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] text-sm">
        <thead className="border-y bg-muted/40 text-left text-muted-foreground">
          <tr>{['Statutory Item', 'Amount'].map((heading) => <th key={heading} className="px-3 py-2 font-medium">{heading}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length === 0 ? <tr><td className="px-3 py-8 text-center text-muted-foreground" colSpan={2}>No PF, ESI, PT or TDS amounts in this period.</td></tr> : rows.map((row) => (
            <tr key={row.name} className="border-b last:border-0">
              <td className="px-3 py-3 font-medium">{row.name}</td>
              <td className="px-3 py-3">{money(row.amount, show)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AuditTab({ runs, onRefresh }: { runs: PayrollRunDeskRow[]; onRefresh: () => void }) {
  const today = useMemo(() => new Date(), []);
  const [from, setFrom] = useState(isoDate(new Date(today.getFullYear(), today.getMonth(), 1)));
  const [to, setTo] = useState(isoDate(today));
  const [user, setUser] = useState('all');
  const [action, setAction] = useState('all');
  const [runCode, setRunCode] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const audit = useQuery({
    queryKey: [...payrollAdminKeys.all, 'audit', from, to, action, runCode],
    queryFn: () => payrollAdminApi.audit({
      fromDate: from,
      toDate: to,
      runCode: runCode === 'all' ? undefined : runCode,
    }),
  });
  const loaded = audit.data?.items ?? [];
  const users = Array.from(new Set(loaded.map((row) => row.userName).filter((name): name is string => Boolean(name))));
  const actions = Array.from(new Set(loaded.map((row) => row.actionType)));
  const term = search.trim().toLowerCase();
  const visible = loaded.filter((row) => (user === 'all' || row.userName === user) && (action === 'all' || row.actionType === action) && (!term || `${row.userName ?? ''} ${row.reason ?? ''} ${row.actionType}`.toLowerCase().includes(term)));
  const pages = Math.max(1, Math.ceil(visible.length / pageSize));
  const current = Math.min(page, pages);
  const rows = visible.slice((current - 1) * pageSize, current * pageSize);

  return (
    <section className="rounded-2xl border bg-card">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
        <div>
          <h2 className="text-base font-semibold">Payroll Audit Trail</h2>
          <p className="text-sm text-muted-foreground">Track payroll actions and changes.</p>
        </div>
        <Button type="button" variant="outline" onClick={onRefresh}><RefreshCw className="size-4" /> Refresh</Button>
      </div>
      <div className="grid gap-3 px-5 py-4 md:grid-cols-5">
        <label className="grid gap-1.5 text-sm">
          <span className="text-muted-foreground">From</span>
          <Input type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1); }} />
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="text-muted-foreground">To</span>
          <Input type="date" value={to} onChange={(event) => { setTo(event.target.value); setPage(1); }} />
        </label>
        <Filter label="User" value={user} onChange={(value) => { setUser(value); setPage(1); }}>
          <SelectItem value="all">All Users</SelectItem>
          {users.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
        </Filter>
        <Filter label="Action Type" value={action} onChange={(value) => { setAction(value); setPage(1); }}>
          <SelectItem value="all">All Actions</SelectItem>
          {actions.map((item) => <SelectItem key={item} value={item}>{ACTION_LABEL[item] ?? item}</SelectItem>)}
        </Filter>
        <Filter label="Run ID" value={runCode} onChange={(value) => { setRunCode(value); setPage(1); }}>
          <SelectItem value="all">All Runs</SelectItem>
          {runs.map((item) => <SelectItem key={item.id} value={item.runCode}>{item.runCode}</SelectItem>)}
        </Filter>
      </div>
      <div className="px-5 pb-3">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search by user, run ID or remarks..." value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        </div>
      </div>
      {audit.isLoading ? <LoadingState /> : audit.isError ? (
        <EmptyState title="Audit trail could not be loaded" description={getErrorMessage(audit.error)} />
      ) : (
        <DataTable
          headings={['#', 'Date & Time', 'User', 'Role', 'Action', 'Run ID', 'Details', 'Status', 'IP Address']}
          rows={rows}
          page={current}
          pages={pages}
          total={visible.length}
          pageSize={pageSize}
          empty="No audit records match these filters."
          onPage={setPage}
          onSize={setPageSize}
          render={(row, index) => {
            const run = auditRun(row, runs);
            return (
              <tr key={row.id} className="border-b last:border-0">
                <td className="px-3 py-3">{(current - 1) * pageSize + index + 1}</td>
                <td className="px-3 py-3">{when(row.createdAt)}</td>
                <td className="px-3 py-3">{row.userName || 'System'}</td>
                <td className="px-3 py-3">{row.roleName || '—'}</td>
                <td className="px-3 py-3">{ACTION_LABEL[row.actionType] ?? row.actionType}</td>
                <td className="px-3 py-3">{run.code}</td>
                <td className="px-3 py-3">{run.details}</td>
                <td className="px-3 py-3"><Pill tone={row.actionStatus.toLowerCase().includes('fail') ? 'rose' : 'green'}>{row.actionStatus}</Pill></td>
                <td className="px-3 py-3">{row.ipAddress || '—'}</td>
              </tr>
            );
          }}
        />
      )}
    </section>
  );
}

function auditRun(row: PayrollAuditRow, runs: PayrollRunDeskRow[]) {
  const reason = row.reason ?? '';
  const match = runs.find((item) => reason === item.runCode || reason.startsWith(`${item.runCode} `));
  if (!match) return { code: '—', details: reason || '—' };
  const rest = reason.slice(match.runCode.length).trim();
  return { code: match.runCode, details: rest || (ACTION_LABEL[row.actionType] ?? row.actionType) };
}

function DataTable<T>({
  headings,
  rows,
  page,
  pages,
  total,
  pageSize,
  empty,
  onPage,
  onSize,
  render,
}: {
  headings: string[];
  rows: T[];
  page: number;
  pages: number;
  total: number;
  pageSize: number;
  empty: string;
  onPage: (page: number) => void;
  onSize: (size: number) => void;
  render: (row: T, index: number) => ReactNode;
}) {
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] text-sm">
          <thead className="border-y bg-muted/40 text-left text-muted-foreground">
            <tr>{headings.map((heading) => <th key={heading} className="px-3 py-2 font-medium">{heading}</th>)}</tr>
          </thead>
          <tbody>
            {rows.length === 0 ? <tr><td className="px-3 py-8 text-center text-muted-foreground" colSpan={headings.length}>{empty}</td></tr> : rows.map(render)}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm text-muted-foreground">
        <span>Showing {total === 0 ? 0 : (page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of {total}</span>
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
    </>
  );
}

function Pager({ page, pages, total, pageSize, onPage }: { page: number; pages: number; total: number; pageSize: number; onPage: (page: number) => void }) {
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-1 py-3 text-sm text-muted-foreground">
      <span>Showing {start} to {Math.min(page * pageSize, total)} of {total}</span>
      <div className="flex items-center gap-2">
        <Button type="button" size="sm" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
        <span>{page} / {pages}</span>
        <Button type="button" size="sm" variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</Button>
      </div>
    </div>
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
  tone: 'amber' | 'violet' | 'green' | 'rose' | 'blue';
}) {
  return <MetricCard label={label} value={value} note={note} tone={tone} />;
}

function Pill({ tone, children }: { tone: 'amber' | 'green' | 'rose'; children: string }) {
  const toneClass =
    tone === 'green'
      ? 'border-success/30 bg-success/10 text-success'
      : tone === 'rose'
        ? 'border-destructive/30 bg-destructive/10 text-destructive'
        : 'border-warning/30 bg-warning/10 text-warning';
  return (
    <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${toneClass}`}>
      {children}
    </span>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
