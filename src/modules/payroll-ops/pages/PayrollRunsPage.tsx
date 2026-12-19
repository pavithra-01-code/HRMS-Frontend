import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Download, Eye, Lock, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { MetricCard } from '@/components/common/MetricCard';
import { SideSheet } from '@/components/common/SideSheet';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { SortableTh, useClientSort } from '@/components/tables/useClientSort';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  payrollAdminApi,
  payrollAdminKeys,
  type PayrollRunBoard,
  type PayrollRunBoardLine,
  type PayrollRunDeskRow,
  type SavePayrollDeskDetail,
} from '@/services/hrms/payrollAdmin';
import { notify } from '@/services/notification/toast.service';

import { PayrollOpsShell } from '../components/PayrollOpsShell';
import { SegmentedTabButton, SegmentedTabList } from '../components/SegmentedTabs';
import { usePayrollAccess, usePayrollLookups } from '../hooks/usePayrollOps';
import { dayLabel, money, monthEndIso, monthStartIso } from '../utils/format';

const PAGE_SIZE = 10;

const STEPS = [
  { id: 1, title: 'Run', body: 'Create payroll run' },
  { id: 2, title: 'Process', body: 'Calculate earnings & deductions' },
  { id: 3, title: 'HR Verify', body: 'Review and verify' },
  { id: 4, title: 'Finance Approve', body: 'Final approval' },
] as const;

type MonthChoice = { key: string; label: string; start: string; end: string };

function monthChoices(anchor = new Date()): MonthChoice[] {
  const choices: MonthChoice[] = [];
  for (let offset = -11; offset <= 1; offset += 1) {
    const date = new Date(anchor.getFullYear(), anchor.getMonth() + offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    choices.push({
      key,
      label: date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
      start: monthStartIso(date),
      end: monthEndIso(date),
    });
  }
  return choices;
}

function monthKey(value: string) {
  return value.slice(0, 7);
}

function monthLabel(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value.slice(0, 7);
  return date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

function statusRank(status?: string | null) {
  switch ((status ?? '').toLowerCase()) {
    case 'draft': return 1;
    case 'processing': return 2;
    case 'processed': return 3;
    case 'approved':
    case 'locked':
    case 'released': return 4;
    default: return 0;
  }
}

function runLabel(status?: string | null) {
  switch ((status ?? '').toLowerCase()) {
    case 'draft': return 'Draft';
    case 'processing': return 'Processed';
    case 'processed': return 'HR Verified';
    case 'approved': return 'Approved';
    case 'locked': return 'Locked';
    case 'released': return 'Released';
    case 'cancelled': return 'Cancelled';
    default: return status || '—';
  }
}

function stepFor(status?: string | null) {
  const rank = statusRank(status);
  if (rank <= 1) return rank === 1 ? 2 : 1;
  if (rank === 2) return 3;
  return 4;
}

export default function PayrollRunsPage() {
  const access = usePayrollAccess();
  const lookups = usePayrollLookups();
  const queryClient = useQueryClient();
  const desk = useQuery({ queryKey: [...payrollAdminKeys.all, 'desk'], queryFn: payrollAdminApi.desk });
  const months = useMemo(() => monthChoices(), []);
  const [step, setStep] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [month, setMonth] = useState(months[months.length - 2]?.key ?? months[0]?.key ?? '');
  const [scope, setScope] = useState('all');
  const [categoryScope, setCategoryScope] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<PayrollRunDeskRow | null>(null);
  const [runMode, setRunMode] = useState<'view' | 'edit'>('view');
  const [editMonth, setEditMonth] = useState(months[months.length - 2]?.key ?? months[0]?.key ?? '');
  const [editScope, setEditScope] = useState('all');
  const [editCategoryScope, setEditCategoryScope] = useState('all');
  const [editCode, setEditCode] = useState('');
  const canCreate = Boolean(access.data?.canCreate);
  const canProcess = Boolean(access.data?.canProcess);
  const canApprove = Boolean(access.data?.canApprove);
  const canExport = Boolean(access.data?.canExport);
  const showAmounts = access.data?.canViewAmounts !== false;
  const selected = desk.data?.find((row) => row.id === selectedId) ?? null;
  const departments = lookups.data?.departments ?? [];
  const employeeCategories = lookups.data?.employeeCategories ?? [];

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: payrollAdminKeys.all });
  };

  const save = useMutation({
    mutationFn: (body: {
      id?: string;
      monthKey: string;
      departmentId: string | null;
      categoryCode?: string | null;
      runCode?: string;
    }) => {
      const known = months.find((item) => item.key === body.monthKey);
      const parsed = new Date(`${body.monthKey}-01T00:00:00`);
      const choice = known ?? {
        key: body.monthKey,
        label: monthLabel(`${body.monthKey}-01`),
        start: monthStartIso(parsed),
        end: monthEndIso(parsed),
      };
      const deptName = body.departmentId
        ? departments.find((item) => item.id === body.departmentId)?.name
        : undefined;
      const categoryCode = body.categoryCode?.trim() || null;
      const scopeSlug = payrollRunScopeSlug(categoryCode ? categoryCode : deptName);
      const payload = {
        // Month-only codes collide when Sales and IT both run the same month; include scope slug.
        runCode: body.runCode?.trim()
          || (body.id ? undefined : scopeSlug ? `PR-${choice.key}-${scopeSlug}` : `PR-${choice.key}`),
        periodStart: choice.start,
        periodEnd: choice.end,
        payDate: choice.end,
        currencyCode: lookups.data?.companyCurrency || '',
        payGroup: 'Monthly',
        employeeScope: categoryCode ? 'Category' : body.departmentId ? 'Department' : 'All',
        departmentId: body.departmentId,
        categoryCodes: categoryCode ? [categoryCode] : [],
      };
      return body.id ? payrollAdminApi.update(body.id, payload) : payrollAdminApi.create(payload);
    },
    onSuccess: async (_row, body) => {
      notify.success(body.id ? 'Payroll run updated' : 'Payroll run created');
      setEditing(null);
      setRunMode('view');
      if (!body.id) setCreateOpen(false);
      await refresh();
    },
    onError: (error) => notify.error(getErrorMessage(error)),
  });

  const openRun = (row: PayrollRunDeskRow) => {
    setSelectedId(row.id);
    setStep(stepFor(row.status));
  };

  const showRun = (row: PayrollRunDeskRow, mode: 'view' | 'edit') => {
    setEditMonth(monthKey(row.periodStart));
    setEditCode(row.runCode);
    const department = departments.find((item) => item.name === row.departmentName);
    setEditScope(department?.id ?? 'all');
    const category = (row.categoryCodes ?? '').split(',').map((part) => part.trim()).filter(Boolean)[0];
    setEditCategoryScope(category || 'all');
    setRunMode(mode);
    setEditing(row);
  };

  return (
    <PayrollOpsShell title="Run Payroll" description="Create and manage payroll runs for your organization.">
      <Stepper
        current={step}
        rank={statusRank(selected?.status)}
        onChange={(next) => {
          if (next === 1 || selected) setStep(next);
        }}
      />
      {step === 1 ? (
        <section className="space-y-4">
          <section className="rounded-2xl border bg-card">
            <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold">Create Payroll Run</h2>
                <p className="text-sm text-muted-foreground">Select the month, pay group and employees to create a new payroll run.</p>
              </div>
              <Button type="button" disabled={!canCreate} onClick={() => setCreateOpen(true)}>
            <Plus />
                Create Run
          </Button>
      </div>
          </section>
          {desk.isLoading ? <LoadingState /> : desk.isError ? <EmptyState title="Payroll runs could not be loaded" description={getErrorMessage(desk.error)} /> : (
            <RunTable
              rows={desk.data ?? []}
              canCreate={canCreate}
              onView={(row) => showRun(row, 'view')}
              onEdit={(row) => showRun(row, 'edit')}
              onOpen={(row) => openRun(row)}
              onDeleted={refresh}
            />
          )}
        </section>
      ) : selected ? (
        <RunWorkspace
          key={`${selected.id}-${step}`}
          runId={selected.id}
          step={step}
          canProcess={canProcess}
          canApprove={canApprove}
          canExport={canExport}
          showAmounts={showAmounts}
          canEdit={canProcess || canApprove}
          departments={departments}
          onChanged={refresh}
          onStep={setStep}
        />
      ) : (
        <EmptyState title="Select a payroll run" description="Open a run from the Run step to process, verify, or approve it." />
      )}

      <CompactFormSheet
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create Payroll Run"
        width="xl"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button
              type="button"
              disabled={!canCreate || save.isPending}
              onClick={() => {
                if (!canCreate || save.isPending) return;
                save.mutate({
                  monthKey: month,
                  departmentId: scope === 'all' ? null : scope,
                  categoryCode: categoryScope === 'all' ? null : categoryScope,
                });
              }}
            >
              {save.isPending ? 'Creating…' : 'Create Run'}
            </Button>
          </>
        }
      >
        <div className="grid gap-4">
          <Field label="Month">
            <Select value={month} onValueChange={setMonth}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {months.map((item) => <SelectItem key={item.key} value={item.key}>{item.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Pay Group">
            <Select value="Monthly">
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Monthly">Monthly</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Department">
            <Select value={scope} onValueChange={setScope}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Employee Category">
            <Select value={categoryScope} onValueChange={setCategoryScope}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {employeeCategories.map((item) => (
                  <SelectItem key={item.extra ?? item.name} value={item.extra ?? item.name}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
      </CompactFormSheet>
      <SideSheet
        open={Boolean(editing)}
        onOpenChange={(open) => { if (!open) { setEditing(null); setRunMode('view'); } }}
        title={editing?.runCode ?? 'Payroll run'}
        width="lg"
        footer={
          runMode === 'edit' ? (
            <>
              <Button type="button" variant="outline" onClick={() => setRunMode('view')}>Cancel</Button>
              <Button
                type="button"
                disabled={!canCreate || save.isPending || !editing}
                onClick={() => {
                  if (!editing || runMode !== 'edit') return;
                  save.mutate({
                    id: editing.id,
                    monthKey: editMonth,
                    departmentId: editScope === 'all' ? null : editScope,
                    categoryCode: editCategoryScope === 'all' ? null : editCategoryScope,
                    runCode: editCode,
                  });
                }}
              >
                {save.isPending ? 'Saving…' : 'Save'}
              </Button>
            </>
          ) : editing && canCreate ? (
            <Button type="button" variant="outline" onClick={() => setRunMode('edit')}>
              <Pencil className="size-4" />
              Edit
            </Button>
          ) : undefined
        }
      >
        {editing ? (
          <DetailList
            rows={runMode === 'view'
              ? [
                  { label: 'Run ID', value: editing.runCode },
                  { label: 'Month', value: monthLabel(editing.periodStart) },
                  { label: 'Pay group', value: editing.payGroup },
                  { label: 'Employees', value: String(editing.employeeCount) },
                  { label: 'Scope', value: editing.departmentName || 'All Employees' },
                  { label: 'Created by', value: editing.createdByName || '—' },
                  { label: 'Created on', value: dayLabel(editing.createdDate) },
                  { label: 'Status', value: <StatusText status={editing.status} /> },
                ]
              : [
                  { label: 'Run ID', value: <Input value={editCode} onChange={(event) => setEditCode(event.target.value)} /> },
                  { label: 'Month', value: (
                    <Select value={editMonth} onValueChange={setEditMonth}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{months.map((item) => <SelectItem key={item.key} value={item.key}>{item.label}</SelectItem>)}</SelectContent>
                    </Select>
                  ) },
                  { label: 'Pay group', value: (
                    <Select value="Monthly">
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="Monthly">Monthly</SelectItem></SelectContent>
                    </Select>
                  ) },
                  { label: 'Employees', value: String(editing.employeeCount) },
                  { label: 'Department', value: (
                    <Select value={editScope} onValueChange={setEditScope}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Departments</SelectItem>
                        {departments.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  ) },
                  { label: 'Category', value: (
                    <Select value={editCategoryScope} onValueChange={setEditCategoryScope}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        {employeeCategories.map((item) => (
                          <SelectItem key={item.extra ?? item.name} value={item.extra ?? item.name}>
                            {item.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) },
                  { label: 'Created by', value: editing.createdByName || '—' },
                  { label: 'Created on', value: dayLabel(editing.createdDate) },
                  { label: 'Status', value: <StatusText status={editing.status} /> },
                ]}
          />
        ) : null}
      </SideSheet>
    </PayrollOpsShell>
  );
}

function RunWorkspace({
  runId,
  step,
  canProcess,
  canApprove,
  canExport,
  showAmounts,
  canEdit,
  departments,
  onChanged,
  onStep,
}: {
  runId: string;
  step: number;
  canProcess: boolean;
  canApprove: boolean;
  canExport: boolean;
  showAmounts: boolean;
  canEdit: boolean;
  departments: { id: string; name: string }[];
  onChanged: () => Promise<void>;
  onStep: (step: number) => void;
}) {
  const board = useQuery({
    queryKey: [...payrollAdminKeys.all, 'board', runId],
    queryFn: () => payrollAdminApi.board(runId),
  });
  const action = useMutation({
    mutationFn: (kind: 'process' | 'send-back' | 'verify' | 'finance' | 'lock') => {
      if (kind === 'process') return payrollAdminApi.process(runId);
      if (kind === 'send-back') return payrollAdminApi.sendBack(runId);
      if (kind === 'verify') return payrollAdminApi.verifyHr(runId);
      if (kind === 'lock') return payrollAdminApi.lockRun(runId);
      return payrollAdminApi.approveFinance(runId);
    },
    onSuccess: async (_row, kind) => {
      notify.success(
        kind === 'process'
          ? 'Payroll processed'
          : kind === 'send-back'
            ? 'Payroll run sent back'
            : kind === 'verify'
              ? 'Sent to finance'
              : kind === 'lock'
                ? 'Period locked'
                : 'Payroll approved',
      );
      await onChanged();
      await board.refetch();
      if (kind === 'process') onStep(2);
      if (kind === 'verify') onStep(4);
      if (kind === 'send-back') onStep(2);
    },
    onError: (error) => notify.error(error),
  });
  const fetchAttendance = useMutation({
    mutationFn: () => payrollAdminApi.fetchAttendance(runId),
    onSuccess: async () => {
      notify.success('Attendance fetched from Time & Attendance');
      await onChanged();
      await board.refetch();
    },
    onError: (error) => notify.error(error),
  });
  const saveDetail = useMutation({
    mutationFn: (body: SavePayrollDeskDetail) => payrollAdminApi.saveDetail(runId, body),
    onSuccess: async () => {
      notify.success('Payroll details updated');
      await onChanged();
    },
    onError: (error) => notify.error(error),
  });
  const autoFetchKey = useRef<string | null>(null);
  useEffect(() => {
    if (!board.data || !canProcess || fetchAttendance.isPending) return;
    const run = board.data.run;
    if ((run.status || '').toLowerCase() !== 'draft' || run.attendanceFetchedAt) return;
    if (autoFetchKey.current === runId) return;
    autoFetchKey.current = runId;
    fetchAttendance.mutate(undefined, {
      onError: () => {
        if (autoFetchKey.current === runId) autoFetchKey.current = null;
      },
    });
  }, [board.data, canProcess, fetchAttendance.isPending, fetchAttendance.mutate, runId]);

  if (board.isLoading || (fetchAttendance.isPending && !board.data?.run.attendanceFetchedAt)) {
    return <LoadingState label="Fetching attendance…" variant="spinner" />;
  }
  if (board.isError || !board.data) return <EmptyState title="Payroll run could not be loaded" description={getErrorMessage(board.error)} />;
  const data = board.data;
  const status = data.run.status;
  const draft = status.toLowerCase() === 'draft';
  const processing = status.toLowerCase() === 'processing';
  const hrVerified = status.toLowerCase() === 'processed';
  const financeApproved = status.toLowerCase() === 'approved';
  const locked = status.toLowerCase() === 'locked';
  const attendanceFetched = Boolean(data.run.attendanceFetchedAt);
  const attendanceApproved = Boolean(data.run.attendanceApprovedAt)
    || ((data.attendancePendingCount ?? 0) === 0
      && (data.attendanceExceptionCount ?? 0) === 0
      && (data.attendanceApprovedCount ?? 0) > 0);
  const canCalculateSalary = draft && attendanceFetched && attendanceApproved;

  return (
    <section className="space-y-4">
      <section className="rounded-2xl border bg-card">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
              <div>
            <h2 className="text-base font-semibold">
              {step === 2 ? 'Process Payroll' : step === 3 ? 'HR Verification' : 'Finance Approval'}
            </h2>
                <p className="text-sm text-muted-foreground">
              {step === 2
                ? 'Fetch attendance, review & approve LOP, then calculate earnings and deductions.'
                : step === 3
                  ? 'Verify employee salary, deductions and exceptions. Approve or send back for reprocess.'
                  : 'Review the verified payroll details, approve, then lock the period before payslip release.'}
                </p>
              </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            {step === 2 && draft ? (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!canProcess || fetchAttendance.isPending}
                  onClick={() => fetchAttendance.mutate()}
                >
                  {fetchAttendance.isPending ? 'Fetching…' : attendanceFetched ? 'Re-fetch Attendance' : 'Fetch Attendance'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={!canProcess || !canCalculateSalary || action.isPending}
                  title={canCalculateSalary ? undefined : 'Approve all attendance (and resolve exceptions) before calculating salary'}
                  onClick={() => action.mutate('process')}
                >
                  {action.isPending ? 'Calculating…' : 'Calculate Salary'}
                </Button>
              </>
            ) : null}
            {step === 3 && processing ? (
              <>
                <Button type="button" size="sm" variant="outline" disabled={!canApprove || action.isPending} onClick={() => action.mutate('send-back')}>Send Back</Button>
                <Button type="button" size="sm" disabled={!canApprove || action.isPending} onClick={() => action.mutate('verify')}>Approve to Finance</Button>
              </>
            ) : null}
            {step === 4 ? (
              <>
                <Button type="button" size="sm" variant="outline" className="gap-1.5" disabled={!canExport} onClick={() => { void payrollAdminApi.dump(runId); }}>
                  <Download className="size-3.5" />
                  Summary
                </Button>
                {hrVerified ? (
                  <Button type="button" size="sm" className="gap-1.5" disabled={!canApprove || action.isPending} onClick={() => action.mutate('finance')}>
                    <Check className="size-3.5" />
                    {action.isPending ? 'Approving…' : 'Approve Payroll'}
                  </Button>
                ) : null}
                {financeApproved ? (
                  <Button type="button" size="sm" className="gap-1.5" disabled={!canApprove || action.isPending} onClick={() => action.mutate('lock')}>
                    <Lock className="size-3.5" />
                    {action.isPending ? 'Locking…' : 'Lock Period'}
                  </Button>
                ) : null}
                {locked ? (
                  <span className="inline-flex h-8 items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <Lock className="size-3.5" />
                    Period locked
                  </span>
                ) : null}
              </>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 px-5 py-4">
          <div>
            <p className="text-xs text-muted-foreground">Payroll Run</p>
            <p className="font-medium">{data.run.runCode}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Month</p>
            <p className="font-medium">{monthLabel(data.run.periodStart)}</p>
          </div>
          <StatusText status={status} />
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        <Kpi label="Total Employees" value={String(data.lines.length)} />
        {step === 2 ? (
          <>
            <Kpi label="Processed" value={String(data.processedCount)} tone="green" />
            <Kpi label="Failed" value={String(data.failedCount)} tone="red" />
            <Kpi label="Not Processed" value={String(data.notProcessedCount)} tone="amber" />
          </>
        ) : null}
        {step === 3 ? (
          <>
            <Kpi label="Verified" value={String(data.verifiedCount)} tone="green" />
            <Kpi label="Query Raised" value={String(data.queryCount)} tone="amber" />
            <Kpi label="Pending Verification" value={String(data.pendingVerificationCount)} tone="blue" />
          </>
        ) : null}
        {step === 4 ? (
          <>
            <Kpi label="Total Gross" value={money(data.run.totalGross, showAmounts)} />
            <Kpi label="Total Deductions" value={money(data.run.totalDeductions, showAmounts)} tone="red" />
            <Kpi label="Total Net Payable" value={money(data.run.totalNet, showAmounts)} tone="green" />
            <Kpi
              label="Payment Status"
              value={locked ? 'Locked' : statusRank(status) >= 4 ? 'Approved' : 'Pending'}
              tone={locked || statusRank(status) >= 4 ? 'green' : 'amber'}
            />
          </>
        ) : null}
        {step !== 4 ? <Kpi label="Total Net Payable" value={money(data.run.totalNet, showAmounts)} tone="blue" /> : null}
        {step === 2 ? <Kpi label="Total Gross" value={money(data.run.totalGross, showAmounts)} /> : null}
              </div>

      <LineTable
        runId={runId}
        data={data}
        step={step}
        showAmounts={showAmounts}
        canEdit={canEdit}
        canApprove={canApprove}
        attendanceReviewOpen={isAttendanceReviewOpen(status, data.run.attendanceFetchedAt)}
        attendanceFetched={attendanceFetched}
        attendanceApproved={attendanceApproved}
        saving={saveDetail.isPending}
        departments={departments}
        onSave={(body) => saveDetail.mutateAsync(body)}
        onBoardChanged={async () => { await onChanged(); await board.refetch(); }}
      />
    </section>
  );
}

function isAttendanceReviewOpen(status?: string | null, attendanceFetchedAt?: string | null) {
  const key = (status ?? '').toLowerCase();
  if (key === 'draft' && attendanceFetchedAt) return true;
  return key === 'processing' || key === 'processed' || key === 'approved';
}

function hasAttendanceSnapshot(row: PayrollRunBoardLine) {
  return row.processStatus === 'AttendanceReady' || row.processStatus === 'Processed' || row.processStatus === 'Failed';
}

function isAttendanceCalendarFallback(row: PayrollRunBoardLine) {
  if ((row.attendanceReviewRemarks ?? '').toLowerCase().includes('calendar fallback')) return true;
  const working = row.workingDays ?? 0;
  const present = row.daysWorked ?? 0;
  const unpaid = row.unpaidDays ?? 0;
  const lop = row.lopDays ?? 0;
  return working > 0 && present === 0 && unpaid >= working && lop >= working;
}

function LineTable({
  runId,
  data,
  step,
  showAmounts,
  canEdit,
  canApprove,
  attendanceReviewOpen,
  attendanceFetched,
  attendanceApproved,
  saving,
  departments,
  onSave,
  onBoardChanged,
}: {
  runId: string;
  data: PayrollRunBoard;
  step: number;
  showAmounts: boolean;
  canEdit: boolean;
  canApprove: boolean;
  attendanceReviewOpen: boolean;
  attendanceFetched: boolean;
  attendanceApproved: boolean;
  saving: boolean;
  departments: { id: string; name: string }[];
  onSave: (body: SavePayrollDeskDetail) => Promise<unknown>;
  onBoardChanged: () => Promise<unknown>;
}) {
  const [tab, setTab] = useState(
    step === 3
      ? 'employees'
      : step === 2 && data.processedCount === 0
        ? 'attendance'
        : 'details',
  );
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [line, setLine] = useState<PayrollRunBoardLine | null>(null);
  const [lineMode, setLineMode] = useState<'view' | 'edit'>('view');
  const [draft, setDraft] = useState<LineDraft | null>(null);
  const [drilldown, setDrilldown] = useState<Awaited<ReturnType<typeof payrollAdminApi.attendanceDrilldown>> | null>(null);
  const attendanceReview = useMutation({
    mutationFn: (input: { lineId: string; status: string; remarks?: string }) =>
      payrollAdminApi.attendanceReview(runId, input.lineId, { status: input.status, remarks: input.remarks }),
    onSuccess: async () => {
      notify.success('Attendance review saved');
      await onBoardChanged();
    },
    onError: (error) => notify.error(error),
  });
  const approveAllAttendance = useMutation({
    mutationFn: () => payrollAdminApi.approveAllAttendance(runId),
    onSuccess: async () => {
      notify.success('Attendance & LOP approved for eligible lines');
      await onBoardChanged();
    },
    onError: (error) => notify.error(error),
  });
  const departmentOptions = useMemo(
    () => Array.from(new Set(data.lines.map((row) => row.departmentName).filter((name): name is string => Boolean(name)))),
    [data.lines],
  );
  const attendancePending = data.attendancePendingCount
    ?? data.lines.filter((row) => hasAttendanceSnapshot(row) && (row.attendanceReviewStatus ?? 'Pending') === 'Pending').length;
  const attendanceApprovedCount = data.attendanceApprovedCount
    ?? data.lines.filter((row) => row.attendanceReviewStatus === 'Approved').length;
  const attendanceReadyCount = data.lines.filter((row) => hasAttendanceSnapshot(row)).length;
  const attendanceFallbackCount = data.lines.filter((row) => isAttendanceCalendarFallback(row)).length;
  const tabs = step === 3
    ? [
        { id: 'employees', label: `Employee List (${data.lines.filter((row) => row.processStatus === 'Processed').length})` },
        { id: 'attendance', label: `Attendance & LOP (${attendancePending} pending)` },
        { id: 'queries', label: `Queries (${data.queryCount})` },
      ]
    : step === 2
      ? [
          { id: 'attendance', label: `Attendance & LOP (${attendanceApprovedCount}/${Math.max(attendanceReadyCount, data.processedCount)})` },
          { id: 'details', label: `Employee Details (${data.processedCount})` },
          { id: 'exceptions', label: `Exceptions (${data.failedCount + data.queryCount})` },
          { id: 'missing', label: `Not Processed (${data.notProcessedCount})` },
        ]
      : [
          { id: 'details', label: `Employee List (${data.processedCount})` },
          { id: 'attendance', label: `Attendance & LOP (${attendanceApprovedCount}/${Math.max(attendanceReadyCount, data.processedCount)})` },
        ];

  const filtered = useMemo(() => data.lines.filter((row) => {
    const term = search.trim().toLowerCase();
    const matchesTerm = !term || row.employeeCode.toLowerCase().includes(term) || row.employeeName.toLowerCase().includes(term);
    const matchesDepartment = department === 'all' || row.departmentName === department;
    const matchesTab = tab === 'details' || tab === 'employees'
      ? row.processStatus === 'Processed'
      : tab === 'attendance'
        ? hasAttendanceSnapshot(row)
        : tab === 'exceptions'
          ? row.processStatus === 'Failed' || row.verificationStatus === 'Query' || row.attendanceReviewStatus === 'Exception'
          : tab === 'missing'
            ? row.processStatus === 'NotProcessed'
            : row.verificationStatus === 'Query';
    const rowStatus = tab === 'attendance'
      ? (row.attendanceReviewStatus ?? 'Pending')
      : step === 3
        ? row.verificationStatus
        : step === 4
          ? approvalLabel(row.verificationStatus)
          : row.processStatus;
    const matchesStatus = status === 'all' || rowStatus === status;
    return matchesTerm && matchesDepartment && matchesTab && matchesStatus;
  }), [data.lines, search, department, tab, status, step]);
  const lineSortValue = useCallback(
    (row: PayrollRunBoardLine, id: string) => {
      switch (id) {
        case 'employeeCode':
          return row.employeeCode;
        case 'employeeName':
          return row.employeeName;
        case 'department':
          return row.departmentName ?? '';
        case 'gross':
          return row.grossAmount;
        case 'deductions':
          return row.totalDeductions;
        case 'net':
          return row.netAmount;
        case 'status':
          return step === 3
            ? row.verificationStatus
            : step === 4
              ? approvalLabel(row.verificationStatus)
              : row.processStatus;
        case 'remarks':
          return row.remarks ?? '';
        default:
          return '';
      }
    },
    [step],
  );
  const { sortedRows: sortedLines, toggle: toggleLineSort, sortedDir: lineSortedDir } = useClientSort(
    filtered,
    lineSortValue,
  );
  const pages = Math.max(1, Math.ceil(sortedLines.length / pageSize));
  const current = Math.min(page, pages);
  const visible = sortedLines.slice((current - 1) * pageSize, current * pageSize);
  const attendanceTab = tab === 'attendance';
  const statusOptions = attendanceTab
    ? ['Pending', 'Approved', 'Exception']
    : step === 3
      ? ['Pending', 'Verified', 'Query']
      : step === 4
        ? ['Approved', 'Query Raised', 'Pending']
        : ['Processed', 'Failed', 'NotProcessed'];
  const statusHeading = attendanceTab
    ? 'Attendance Review'
    : step === 2
      ? 'Status'
      : step === 3
        ? 'Verification Status'
        : 'Approval Status';

  return (
    <section className="rounded-2xl border bg-card">
      <div className="border-b px-4 py-3">
        <SegmentedTabList className="flex-wrap">
          {tabs.map((item) => (
            <SegmentedTabButton key={item.id} active={tab === item.id} onClick={() => { setTab(item.id); setPage(1); }}>
              {item.label}
            </SegmentedTabButton>
          ))}
        </SegmentedTabList>
              </div>
      {step === 2 && attendanceTab ? (
        <div className="mx-4 mt-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-sm">
            <p className="text-muted-foreground">
              {attendanceFetched
                ? 'Attendance has been fetched from Time & Attendance. Review and approve before calculating salary.'
                : 'Fetch attendance for this payroll month first. Salary calculation stays locked until attendance is approved.'}
            </p>
            <StatusText status={attendanceApproved ? 'Approved' : attendanceFetched ? 'Pending' : 'Draft'} compact />
          </div>
          {attendanceFetched && attendanceFallbackCount > 0 ? (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-200">
              {attendanceFallbackCount} employee line(s) have no Time &amp; Attendance punches for this period, so payroll used calendar fallback
              (Present = 0, weekdays = LOP). Enter punches in Time &amp; Attendance, then use <span className="font-medium">Re-fetch Attendance</span> on a Draft run.
            </div>
          ) : null}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2 px-4 py-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search employee by name or ID..." value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
                </div>
        <Select value={department} onValueChange={(value) => { setDepartment(value); setPage(1); }}>
          <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            {departmentOptions.map((name) => <SelectItem key={name} value={name}>{name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={(value) => { setStatus(value); setPage(1); }}>
          <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {statusOptions.map((item) => <SelectItem key={item} value={item}>{item === 'NotProcessed' ? 'Not Processed' : item}</SelectItem>)}
          </SelectContent>
        </Select>
        {attendanceTab && canApprove ? (
          <Button
            type="button"
            size="sm"
            disabled={!attendanceReviewOpen || approveAllAttendance.isPending}
            title={attendanceReviewOpen ? undefined : 'Attendance review is closed after the period is locked or released. Open a Processing / HR Verified run.'}
            onClick={() => {
              if (!attendanceReviewOpen) {
                notify.error('Attendance review is closed for this run. Fetch attendance on a Draft run, or open a Processing / HR Verified run.');
                return;
              }
              approveAllAttendance.mutate();
            }}
          >
            {approveAllAttendance.isPending ? 'Approving…' : 'Approve all attendance'}
          </Button>
        ) : null}
                </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] text-sm">
          <thead className="border-y bg-muted/40 text-left text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">#</th>
              <SortableTh label="Employee ID" sorted={lineSortedDir('employeeCode')} onSort={() => toggleLineSort('employeeCode')} />
              <SortableTh label="Employee Name" sorted={lineSortedDir('employeeName')} onSort={() => toggleLineSort('employeeName')} />
              <SortableTh label="Department" sorted={lineSortedDir('department')} onSort={() => toggleLineSort('department')} />
              {attendanceTab ? (
                <>
                  <th className="px-3 py-2 font-medium">Working</th>
                  <th className="px-3 py-2 font-medium">Present</th>
                  <th className="px-3 py-2 font-medium">Paid leave</th>
                  <th className="px-3 py-2 font-medium">Unpaid</th>
                  <th className="px-3 py-2 font-medium">WO</th>
                  <th className="px-3 py-2 font-medium">Holiday</th>
                  <th className="px-3 py-2 font-medium">Payable</th>
                  <th className="px-3 py-2 font-medium">LOP days</th>
                  <th className="px-3 py-2 font-medium">LOP amount</th>
                </>
              ) : (
                <>
                  <th className="px-3 py-2 font-medium">Working</th>
                  <th className="px-3 py-2 font-medium">Present</th>
                  <th className="px-3 py-2 font-medium">Paid days</th>
                  <th className="px-3 py-2 font-medium">LOP</th>
                  <SortableTh label="Gross Salary" sorted={lineSortedDir('gross')} onSort={() => toggleLineSort('gross')} />
                  <SortableTh label="Deductions" sorted={lineSortedDir('deductions')} onSort={() => toggleLineSort('deductions')} />
                  <SortableTh label="Net Payable" sorted={lineSortedDir('net')} onSort={() => toggleLineSort('net')} />
                </>
              )}
              <SortableTh label={statusHeading} sorted={lineSortedDir('status')} onSort={() => toggleLineSort('status')} />
              {step === 3 && !attendanceTab ? (
                <SortableTh label="Remarks" sorted={lineSortedDir('remarks')} onSort={() => toggleLineSort('remarks')} />
              ) : null}
              <th className="px-3 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <td className="px-3 py-8 text-center text-muted-foreground" colSpan={attendanceTab ? 14 : step === 3 ? 13 : 12}>
                  {attendanceTab && !attendanceFetched
                    ? 'Attendance has not been fetched yet. Click Fetch Attendance to load Working / Present / LOP days for this month.'
                    : tab === 'details' && data.processedCount === 0
                      ? attendanceApproved
                        ? 'Attendance is approved. Click Calculate Salary to generate Employee Details (Gross / Deductions / Net).'
                        : 'Approve attendance first, then click Calculate Salary to populate Employee Details.'
                      : 'No employees match these filters.'}
                </td>
              </tr>
            ) : visible.map((row, index) => (
              <tr key={`${row.employeeId}-${row.lineId ?? 'none'}`} className="border-b last:border-0">
                <td className="px-3 py-3">{(current - 1) * pageSize + index + 1}</td>
                <td className="px-3 py-3 font-medium">{row.employeeCode}</td>
                <td className="px-3 py-3">{row.employeeName}</td>
                <td className="px-3 py-3">{row.departmentName || '—'}</td>
                {attendanceTab ? (
                  <>
                    <td className="px-3 py-3">{row.workingDays ?? '—'}</td>
                    <td className="px-3 py-3">{row.daysWorked ?? '—'}</td>
                    <td className="px-3 py-3">{row.paidLeaveDays ?? '—'}</td>
                    <td className="px-3 py-3">{row.unpaidDays ?? '—'}</td>
                    <td className="px-3 py-3">{row.weeklyOffDays ?? '—'}</td>
                    <td className="px-3 py-3">{row.holidayDays ?? '—'}</td>
                    <td className="px-3 py-3">{row.payableDays ?? '—'}</td>
                    <td className="px-3 py-3">{row.lopDays ?? '—'}</td>
                    <td className="px-3 py-3">{money(row.lopDeductionAmount, showAmounts)}</td>
                  </>
                ) : (
                  <>
                    <td className="px-3 py-3">{row.workingDays ?? '—'}</td>
                    <td className="px-3 py-3">{row.daysWorked ?? '—'}</td>
                    <td className="px-3 py-3">
                      {row.payableDays
                        ?? (row.daysWorked != null || row.paidLeaveDays != null
                          ? (row.daysWorked ?? 0) + (row.paidLeaveDays ?? 0)
                          : '—')}
                    </td>
                    <td className="px-3 py-3">{row.lopDays ?? '—'}</td>
                    <td className="px-3 py-3">{money(row.grossAmount, showAmounts)}</td>
                    <td className="px-3 py-3">{money(row.totalDeductions, showAmounts)}</td>
                    <td className="px-3 py-3">{money(row.netAmount, showAmounts)}</td>
                  </>
                )}
                <td className="px-3 py-3">
                  <StatusText
                    status={
                      attendanceTab
                        ? (row.attendanceReviewStatus ?? 'Pending')
                        : step === 2
                          ? row.processStatus === 'AttendanceReady'
                            ? 'Pending'
                            : row.processStatus
                          : step === 3
                            ? row.verificationStatus
                            : approvalLabel(row.verificationStatus)
                    }
                    compact
                  />
                </td>
                {step === 3 && !attendanceTab ? <td className="px-3 py-3">{row.remarks || '—'}</td> : null}
                <td className="px-3 py-3">
                  <div className="flex gap-1">
                    <Button type="button" size="icon" variant="ghost" aria-label={`View ${row.employeeCode}`} onClick={() => { setLineMode('view'); setDraft(lineDraft(row, step, departments)); setLine(row); }}><Eye className="size-4" /></Button>
                    {attendanceTab && row.lineId && canApprove ? (
                      <>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Approve attendance ${row.employeeCode}`}
                          disabled={!attendanceReviewOpen || attendanceReview.isPending}
                          title={attendanceReviewOpen ? undefined : 'Attendance review is closed for locked/released runs'}
                          onClick={() => {
                            if (!attendanceReviewOpen) {
                              notify.error('Attendance review is closed for this run. Fetch attendance on a Draft run first.');
                              return;
                            }
                            attendanceReview.mutate({ lineId: row.lineId!, status: 'Approved' });
                          }}
                        >
                          <Check className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={!attendanceReviewOpen || attendanceReview.isPending}
                          onClick={() => {
                            if (!attendanceReviewOpen) {
                              notify.error('Attendance review is closed for this run.');
                              return;
                            }
                            const remarks = window.prompt('Exception remark (required)', row.attendanceReviewRemarks ?? '')?.trim();
                            if (!remarks) {
                              notify.error('A remark is required when marking an attendance exception.');
                              return;
                            }
                            attendanceReview.mutate({ lineId: row.lineId!, status: 'Exception', remarks });
                          }}
                        >
                          Exception
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={attendanceReview.isPending}
                          onClick={() => {
                            void payrollAdminApi.attendanceDrilldown(runId, row.lineId!).then(setDrilldown).catch((error) => notify.error(error));
                          }}
                        >
                          Days
                        </Button>
                      </>
                    ) : (
                      <Button type="button" size="icon" variant="ghost" aria-label={`Edit ${row.employeeCode}`} disabled={!canEdit} onClick={() => { setLineMode('edit'); setDraft(lineDraft(row, step, departments)); setLine(row); }}><Pencil className="size-4" /></Button>
                    )}
              </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
                </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm text-muted-foreground">
        <span>Showing {sortedLines.length === 0 ? 0 : (current - 1) * pageSize + 1} to {Math.min(current * pageSize, sortedLines.length)} of {sortedLines.length}</span>
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="outline" disabled={current <= 1} onClick={() => setPage(current - 1)}>Previous</Button>
          <span>{current} / {pages}</span>
          <Button type="button" size="sm" variant="outline" disabled={current >= pages} onClick={() => setPage(current + 1)}>Next</Button>
          <Select value={String(pageSize)} onValueChange={(value) => { setPageSize(Number(value)); setPage(1); }}>
            <SelectTrigger className="w-[110px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
              {[10, 25, 50].map((size) => <SelectItem key={size} value={String(size)}>{size} / page</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

      <Sheet open={Boolean(line)} onOpenChange={(open) => { if (!open) { setLine(null); setLineMode('view'); } }}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
          {line && lineMode === 'view' && canEdit && !attendanceTab ? (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="absolute top-3.5 right-12 z-10"
              aria-label={`Edit ${line.employeeCode}`}
              onClick={() => { setDraft(lineDraft(line, step, departments)); setLineMode('edit'); }}
            >
              <Pencil className="size-4" />
            </Button>
          ) : null}
          <SheetHeader className={lineMode === 'view' && canEdit ? 'pr-24' : undefined}>
            <SheetTitle>{line?.employeeName}</SheetTitle>
          </SheetHeader>
          {line && draft ? (
            <form
              className="flex min-h-0 flex-1 flex-col"
              onSubmit={(event) => {
                event.preventDefault();
                if (lineMode !== 'edit' || saving) return;
                const amounts = readAmounts(draft, line, showAmounts);
                if (amounts.error) { notify.error(amounts.error); return; }
                if ((draft.status === 'Query Raised' || draft.status === 'Query') && !draft.remarks.trim()) {
                  notify.error('A remark is required when a query is raised.');
                  return;
                }
                void onSave({
                  lineId: line.lineId,
                  employeeId: line.employeeId,
                  employeeCode: draft.employeeCode.trim(),
                  employeeName: draft.employeeName.trim(),
                  departmentId: draft.departmentId || null,
                  grossAmount: amounts.gross,
                  totalDeductions: amounts.deductions,
                  netAmount: amounts.net,
                  status: draft.status,
                  remarks: draft.remarks.trim() || null,
                }).then(() => { setLine(null); setLineMode('view'); }).catch(() => undefined);
              }}
            >
              <SheetBody className="grid gap-4">
                <DetailList rows={lineMode === 'view' ? lineViewRows(line, step, showAmounts) : lineEditRows(draft, line, step, showAmounts, departments, setDraft)} />
              </SheetBody>
              {lineMode === 'edit' ? (
                <SheetFooter className="flex-row justify-end">
                  <Button type="button" variant="outline" onClick={() => setLineMode('view')}>Cancel</Button>
                  <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
                </SheetFooter>
              ) : null}
            </form>
          ) : null}
        </SheetContent>
      </Sheet>

      <Sheet open={Boolean(drilldown)} onOpenChange={(open) => { if (!open) setDrilldown(null); }}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>{drilldown ? `${drilldown.employeeName} — day ledger` : 'Day ledger'}</SheetTitle>
          </SheetHeader>
          {drilldown ? (
            <SheetBody className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Payable {drilldown.payableDays ?? '—'} · LOP {drilldown.lopDays ?? '—'} · LOP amount {money(drilldown.lopDeductionAmount, showAmounts)}
              </p>
              <div className="overflow-x-auto rounded-md border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-left text-muted-foreground">
                    <tr>
                      <th className="px-2 py-1.5">Date</th>
                      <th className="px-2 py-1.5">Kind</th>
                      <th className="px-2 py-1.5">Unit</th>
                      <th className="px-2 py-1.5">Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {drilldown.days.map((day) => (
                      <tr key={`${day.date}-${day.kind}`} className="border-t">
                        <td className="px-2 py-1.5">{day.date}</td>
                        <td className="px-2 py-1.5">{day.kind}</td>
                        <td className="px-2 py-1.5">{day.unit}</td>
                        <td className="px-2 py-1.5">{day.source}{day.note ? ` · ${day.note}` : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SheetBody>
          ) : null}
        </SheetContent>
      </Sheet>
    </section>
  );
}

function canDeletePayrollRun(status: string) {
  const key = status.toLowerCase();
  return key !== 'locked' && key !== 'released' && key !== 'completed';
}

function RunTable({
  rows,
  canCreate,
  onView,
  onEdit,
  onOpen,
  onDeleted,
}: {
  rows: PayrollRunDeskRow[];
  canCreate: boolean;
  onView: (row: PayrollRunDeskRow) => void;
  onEdit: (row: PayrollRunDeskRow) => void;
  onOpen: (row: PayrollRunDeskRow) => void;
  onDeleted: () => void | Promise<unknown>;
}) {
  const [search, setSearch] = useState('');
  const [month, setMonth] = useState('all');
  const [group, setGroup] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const months = useMemo(() => Array.from(new Set(rows.map((row) => monthKey(row.periodStart)))), [rows]);
  const groups = useMemo(() => Array.from(new Set(rows.map((row) => row.payGroup))), [rows]);
  const remove = useMutation({
    mutationFn: (id: string) => payrollAdminApi.delete(id),
    onSuccess: async () => {
      notify.success('Payroll run deleted');
      await onDeleted();
    },
    onError: (error) => notify.error(getErrorMessage(error)),
  });
  const filtered = rows.filter((row) => {
    const term = search.trim().toLowerCase();
    const matchesTerm = !term || row.runCode.toLowerCase().includes(term) || monthLabel(row.periodStart).toLowerCase().includes(term);
    return matchesTerm
      && (month === 'all' || monthKey(row.periodStart) === month)
      && (group === 'all' || row.payGroup === group)
      && (status === 'all' || runLabel(row.status) === status);
  });
  const runSortValue = useCallback((row: PayrollRunDeskRow, id: string) => {
    switch (id) {
      case 'runCode':
        return row.runCode;
      case 'month':
        return row.periodStart;
      case 'payGroup':
        return row.payGroup;
      case 'employees':
        return row.employeeCount;
      case 'scope':
        return row.departmentName || 'All Employees';
      case 'createdBy':
        return row.createdByName ?? '';
      case 'createdOn':
        return row.createdDate;
      case 'status':
        return runLabel(row.status);
      default:
        return '';
    }
  }, []);
  const { sortedRows: sortedRuns, toggle: toggleRunSort, sortedDir: runSortedDir } = useClientSort(
    filtered,
    runSortValue,
  );
  const pages = Math.max(1, Math.ceil(sortedRuns.length / pageSize));
  const current = Math.min(page, pages);
  const visible = sortedRuns.slice((current - 1) * pageSize, current * pageSize);

  return (
    <section className="rounded-2xl border bg-card">
      <div className="flex flex-wrap items-center gap-2 px-4 py-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search name, code or email" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        </div>
        <Filter value={month} onChange={(value) => { setMonth(value); setPage(1); }} allLabel="All Months" options={months.map((item) => ({ id: item, name: monthLabel(`${item}-01`) }))} />
        <Filter value={group} onChange={(value) => { setGroup(value); setPage(1); }} allLabel="All Pay Groups" options={groups.map((item) => ({ id: item, name: item }))} />
        <Filter value={status} onChange={(value) => { setStatus(value); setPage(1); }} allLabel="All Status" options={['Draft', 'Processed', 'HR Verified', 'Approved', 'Locked', 'Released', 'Cancelled'].map((item) => ({ id: item, name: item }))} />
              </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] text-sm">
          <thead className="border-y bg-muted/40 text-left text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">#</th>
              <SortableTh label="Run ID" sorted={runSortedDir('runCode')} onSort={() => toggleRunSort('runCode')} />
              <SortableTh label="Month" sorted={runSortedDir('month')} onSort={() => toggleRunSort('month')} />
              <SortableTh label="Pay Group" sorted={runSortedDir('payGroup')} onSort={() => toggleRunSort('payGroup')} />
              <SortableTh label="Employees" sorted={runSortedDir('employees')} onSort={() => toggleRunSort('employees')} />
              <SortableTh label="Scope" sorted={runSortedDir('scope')} onSort={() => toggleRunSort('scope')} />
              <SortableTh label="Created By" sorted={runSortedDir('createdBy')} onSort={() => toggleRunSort('createdBy')} />
              <SortableTh label="Created On" sorted={runSortedDir('createdOn')} onSort={() => toggleRunSort('createdOn')} />
              <SortableTh label="Status" sorted={runSortedDir('status')} onSort={() => toggleRunSort('status')} />
              <th className="px-3 py-2 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
            {visible.length === 0 ? (
              <tr><td className="px-3 py-8 text-center text-muted-foreground" colSpan={10}>No payroll runs yet. Create one for a month to begin.</td></tr>
            ) : visible.map((row, index) => (
              <tr key={row.id} className="border-b last:border-0">
                <td className="px-3 py-3">{(current - 1) * pageSize + index + 1}</td>
                <td className="px-3 py-3 font-medium">{row.runCode}</td>
                <td className="px-3 py-3">{monthLabel(row.periodStart)}</td>
                <td className="px-3 py-3">{row.payGroup}</td>
                <td className="px-3 py-3">{row.employeeCount}</td>
                <td className="px-3 py-3">{row.departmentName || 'All Employees'}</td>
                <td className="px-3 py-3">{row.createdByName || '—'}</td>
                <td className="px-3 py-3">{dayLabel(row.createdDate)}</td>
                <td className="px-3 py-3"><StatusText status={row.status} /></td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-1">
                    <Button type="button" size="sm" variant="ghost" className="h-8 px-2.5" aria-label={`Open run ${row.runCode}`} onClick={() => onOpen(row)}>
                      Run
                    </Button>
                    <Button type="button" size="icon" variant="ghost" aria-label={`View ${row.runCode}`} title="View" onClick={() => onView(row)}>
                      <Eye className="size-4" />
                    </Button>
                    <Button type="button" size="icon" variant="ghost" aria-label={`Edit ${row.runCode}`} title="Edit" disabled={!canCreate} onClick={() => onEdit(row)}>
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Delete ${row.runCode}`}
                      title={canDeletePayrollRun(row.status) ? 'Delete' : 'Locked or released runs cannot be deleted'}
                      disabled={!canCreate || !canDeletePayrollRun(row.status) || remove.isPending}
                      onClick={() => {
                        if (!canDeletePayrollRun(row.status)) return;
                        const confirmed = window.confirm(
                          `Are you sure you want to delete payroll run ${row.runCode}? It will be removed from the run list.`,
                        );
                        if (!confirmed) return;
                        remove.mutate(row.id);
                      }}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm text-muted-foreground">
        <span>Showing {sortedRuns.length === 0 ? 0 : (current - 1) * pageSize + 1} to {Math.min(current * pageSize, sortedRuns.length)} of {sortedRuns.length} runs</span>
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="outline" disabled={current <= 1} onClick={() => setPage(current - 1)}>Previous</Button>
          <span>{current} / {pages}</span>
          <Button type="button" size="sm" variant="outline" disabled={current >= pages} onClick={() => setPage(current + 1)}>Next</Button>
          <Select value={String(pageSize)} onValueChange={(value) => { setPageSize(Number(value)); setPage(1); }}>
            <SelectTrigger className="w-[110px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[10, 25, 50].map((size) => <SelectItem key={size} value={String(size)}>{size} / page</SelectItem>)}
            </SelectContent>
          </Select>
              </div>
            </div>
    </section>
  );
}

function Stepper({ current, rank, onChange }: { current: number; rank: number; onChange: (step: number) => void }) {
  return (
    <div className="grid gap-3 rounded-2xl border bg-card p-4 md:grid-cols-4">
      {STEPS.map((item) => {
        const done = item.id < current && (item.id === 1 || rank >= item.id - 1);
        const active = item.id === current;
        const enabled = item.id === 1 || rank >= item.id - 1;
        return (
          <button
            key={item.id}
            type="button"
            disabled={!enabled}
            className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-left ${active ? 'border-primary bg-primary/5' : 'border-transparent'} disabled:opacity-50`}
            onClick={() => onChange(item.id)}
          >
            <span className={`grid size-8 place-items-center rounded-full text-sm font-semibold ${done ? 'bg-emerald-500 text-white' : active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
              {done ? <Check className="size-4" /> : item.id}
            </span>
            <span>
              <span className="block text-sm font-medium">{item.title}</span>
              <span className="block text-xs text-muted-foreground">{item.body}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Kpi({ label, value, tone = 'slate' }: { label: string; value: string; tone?: 'slate' | 'green' | 'red' | 'amber' | 'blue' }) {
  return <MetricCard label={label} value={value} tone={tone} />;
}

function StatusText({ status, compact = false }: { status: string; compact?: boolean }) {
  const label = compact ? (status === 'NotProcessed' ? 'Not Processed' : status === 'Query' ? 'Query Raised' : status) : runLabel(status);
  const key = label.toLowerCase();
  const tone = key.includes('fail') || key.includes('cancel')
    ? 'border-destructive/30 bg-destructive/10 text-destructive'
    : key.includes('query') || key.includes('pending') || key.includes('not processed')
      ? 'border-warning/30 bg-warning/10 text-warning'
      : key.includes('draft')
        ? 'border-border/70 bg-muted/40 text-muted-foreground'
        : 'border-success/30 bg-success/10 text-success';
  return <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${tone}`}>{label}</span>;
}

function approvalLabel(status: string) {
  if (status === 'Verified') return 'Approved';
  if (status === 'Query') return 'Query Raised';
  return 'Pending';
}

/** Short stable token for department-scoped run IDs (e.g. Information Technology → IT). */
function payrollRunScopeSlug(departmentName: string | undefined): string | null {
  const name = (departmentName ?? '').trim();
  if (!name) return null;
  const words = name.split(/[^A-Za-z0-9]+/).filter(Boolean);
  if (words.length >= 2) {
    return words.map((word) => word[0]!).join('').toUpperCase().slice(0, 8);
  }
  return words[0]!.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 12) || null;
}

function Filter({ value, onChange, allLabel, options }: { value: string; onChange: (value: string) => void; allLabel: string; options: { id: string; name: string }[] }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-[170px]"><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{allLabel}</SelectItem>
        {options.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

type LineDraft = {
  employeeCode: string;
  employeeName: string;
  departmentId: string;
  gross: string;
  deductions: string;
  net: string;
  status: string;
  remarks: string;
};

function lineStatus(line: PayrollRunBoardLine, step: number) {
  if (step === 4) return approvalLabel(line.verificationStatus);
  if (step === 3) return line.verificationStatus === 'Query' ? 'Query Raised' : line.verificationStatus;
  return line.processStatus === 'NotProcessed' ? 'Not Processed' : line.processStatus;
}

function lineDraft(line: PayrollRunBoardLine, step: number, departments: { id: string; name: string }[]): LineDraft {
  return {
    employeeCode: line.employeeCode,
    employeeName: line.employeeName,
    departmentId: departments.find((item) => item.name === line.departmentName)?.id ?? '',
    gross: line.grossAmount == null ? '' : String(line.grossAmount),
    deductions: line.totalDeductions == null ? '' : String(line.totalDeductions),
    net: line.netAmount == null ? '' : String(line.netAmount),
    status: lineStatus(line, step),
    remarks: line.remarks ?? '',
  };
}

function parseTraceSection(trace: string | null | undefined, prefix: string): Record<string, string> {
  if (!trace) return {};
  const part = trace.split(';').map((item) => item.trim()).find((item) => item.startsWith(`${prefix}=`));
  if (!part) return {};
  const map: Record<string, string> = {};
  for (const token of part.split(/\s+/)) {
    const idx = token.indexOf('=');
    if (idx <= 0) continue;
    map[token.slice(0, idx)] = token.slice(idx + 1);
  }
  return map;
}

function parseTdsTrace(trace?: string | null): Record<string, string> {
  return parseTraceSection(trace, 'TDS');
}

function parsePtTrace(trace?: string | null): Record<string, string> {
  return parseTraceSection(trace, 'PT');
}

function lineViewRows(line: PayrollRunBoardLine, step: number, showAmounts: boolean) {
  const tds = parseTdsTrace(line.calculationTrace);
  const pt = parsePtTrace(line.calculationTrace);
  const rows = [
    { label: 'Employee ID', value: line.employeeCode },
    { label: 'Employee name', value: line.employeeName },
    { label: 'Department', value: line.departmentName || '—' },
    { label: 'Gross salary', value: money(line.grossAmount, showAmounts) },
    { label: 'Deductions', value: money(line.totalDeductions, showAmounts) },
    { label: 'Net payable', value: money(line.netAmount, showAmounts) },
    { label: step === 4 ? 'Approval status' : step === 3 ? 'Verification status' : 'Status', value: <StatusText status={lineStatus(line, step)} compact /> },
    { label: 'Remarks', value: line.remarks || '—' },
  ];
  if (tds.TDS != null || line.tdsAmount != null) {
    rows.push(
      { label: 'TDS calculation mode', value: tds.mode || '—' },
      { label: 'Applicable TDS rule', value: tds.rule || '—' },
      { label: 'Tax regime', value: tds.regime || '—' },
      { label: 'Annual taxable income', value: money(tds.annualTaxable ? Number(tds.annualTaxable) : null, showAmounts) },
      { label: 'Annual tax liability', value: money(tds.annualTax ? Number(tds.annualTax) : null, showAmounts) },
      { label: 'YTD taxable income', value: money(tds.ytdPrior ? Number(tds.ytdPrior) : null, showAmounts) },
      { label: 'TDS already deducted', value: money(tds.ytdTds ? Number(tds.ytdTds) : null, showAmounts) },
      { label: 'Current month TDS', value: money(line.tdsAmount ?? (tds.TDS ? Number(tds.TDS) : null), showAmounts) },
      { label: 'Remaining TDS', value: money(tds.remaining ? Number(tds.remaining) : null, showAmounts) },
      { label: 'TDS status', value: tds.unsupported ? `Active (partial: ${tds.unsupported})` : tds.mode ? 'Calculated' : '—' },
    );
  }
  if (pt.PT != null || pt.method || pt.period) {
    rows.push(
      { label: 'PT calculation method', value: pt.method || '—' },
      { label: 'PT assessment period', value: pt.period || '—' },
      { label: 'PT month action', value: pt.action || '—' },
      { label: 'Months considered', value: pt.months || '—' },
      { label: 'Current earned gross', value: money(pt.currentGross ? Number(pt.currentGross) : null, showAmounts) },
      { label: 'Cumulative earned gross', value: money(pt.cumulativeGross ? Number(pt.cumulativeGross) : null, showAmounts) },
      { label: 'Selected PT slab / liability', value: money(pt.liability ? Number(pt.liability) : (pt.slab ? Number(pt.slab) : null), showAmounts) },
      { label: 'Monthly advance', value: money(pt.advance ? Number(pt.advance) : null, showAmounts) },
      { label: 'Previous PT deductions', value: money(pt.previous ? Number(pt.previous) : null, showAmounts) },
      { label: 'Final adjustment', value: money(pt.adjustment ? Number(pt.adjustment) : null, showAmounts) },
      { label: 'Current month PT', value: money(pt.PT ? Number(pt.PT) : null, showAmounts) },
      { label: 'PT credit / refund', value: money(pt.credit ? Number(pt.credit) : null, showAmounts) },
      { label: 'PT rule', value: pt.rule || '—' },
    );
  }
  return rows;
}

function lineEditRows(
  draft: LineDraft,
  line: PayrollRunBoardLine,
  step: number,
  showAmounts: boolean,
  departments: { id: string; name: string }[],
  onChange: (next: LineDraft) => void,
) {
  const set = (patch: Partial<LineDraft>) => onChange({ ...draft, ...patch });
  const choices = step === 3
    ? ['Pending', 'Verified', 'Query Raised']
    : step === 4
      ? ['Pending', 'Approved', 'Query Raised']
      : line.lineId ? ['Processed', 'Failed'] : ['Not Processed'];
  const amount = (label: string, key: 'gross' | 'deductions' | 'net', current?: number | null) => ({
    label,
    value: line.lineId && showAmounts
      ? <Input className="w-full" inputMode="decimal" value={draft[key]} onChange={(event) => set({ [key]: event.target.value })} />
      : money(current, showAmounts),
  });
  return [
    { label: 'Employee ID', value: <Input className="w-full" value={draft.employeeCode} onChange={(event) => set({ employeeCode: event.target.value })} /> },
    { label: 'Employee name', value: <Input className="w-full" value={draft.employeeName} onChange={(event) => set({ employeeName: event.target.value })} /> },
    { label: 'Department', value: (
      <Select value={draft.departmentId || 'none'} onValueChange={(value) => set({ departmentId: value === 'none' ? '' : value })}>
        <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="none">No department</SelectItem>
          {departments.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
        </SelectContent>
      </Select>
    ) },
    amount('Gross salary', 'gross', line.grossAmount),
    amount('Deductions', 'deductions', line.totalDeductions),
    amount('Net payable', 'net', line.netAmount),
    { label: step === 4 ? 'Approval status' : step === 3 ? 'Verification status' : 'Status', value: (
      <Select value={draft.status} onValueChange={(value) => set({ status: value })} disabled={!line.lineId && step === 2}>
        <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
        <SelectContent>{choices.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
      </Select>
    ) },
    { label: 'Remarks', value: <Textarea value={draft.remarks} onChange={(event) => set({ remarks: event.target.value })} placeholder="Required when raising a query" /> },
  ];
}

function readAmounts(draft: LineDraft, line: PayrollRunBoardLine, showAmounts: boolean) {
  if (!line.lineId) return { gross: null, deductions: null, net: null };
  if (!showAmounts) return { gross: line.grossAmount ?? 0, deductions: line.totalDeductions ?? 0, net: line.netAmount ?? 0 };
  const gross = Number(draft.gross);
  const deductions = Number(draft.deductions);
  const net = Number(draft.net);
  if (![gross, deductions, net].every((value) => Number.isFinite(value) && value >= 0)) {
    return { error: 'Enter zero or a positive amount for gross salary, deductions and net payable.', gross: null, deductions: null, net: null };
  }
  return { gross, deductions, net };
}

function DetailList({ rows }: { rows: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="divide-y rounded-xl border">
      {rows.map((row) => (
        <div key={row.label} className="grid grid-cols-[10rem_1fr] items-center gap-3 px-3 py-2.5">
          <dt className="text-sm text-muted-foreground">{row.label}</dt>
          <dd className="text-sm font-medium">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm">
      <Label>{label}</Label>
      {children}
    </label>
  );
}
