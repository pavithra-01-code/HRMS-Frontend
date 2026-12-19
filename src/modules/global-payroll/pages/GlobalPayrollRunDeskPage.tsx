import { Check, Download, Eye, Lock, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { MetricCard } from '@/components/common/MetricCard';
import { SideSheet } from '@/components/common/SideSheet';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { SortableTh, useClientSort } from '@/components/tables/useClientSort';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { usePermission } from '@/hooks/auth/usePermission';
import { PERMISSIONS } from '@/permissions/permissions';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  globalPayrollApi,
  type GlobalPayrollRunAttendanceSnapshot,
  type GlobalPayrollRunDetail,
  type GlobalPayrollRunLine,
  type GlobalPayrollRunListItem,
} from '@/services/hrms/globalPayroll';

import { GlobalPayrollShell } from '../components/GlobalPayrollShell';
import { WorkspaceContextBar } from '../components/workspace/WorkspaceContextBar';
import {
  useCreatePayrollRun,
  useDeletePayrollRun,
  useGeneratePayslips,
  useGlobalPayrollConfigurationProfile,
  useGlobalPayrollCountryPacks,
  useGlobalPayrollLegalEntities,
  useGlobalPayrollOrganizations,
  useGlobalPayrollRun,
  useGlobalPayrollRuns,
  usePayrollRunLifecycle,
  useResolveConfigurationProfile,
  useUpdatePayrollRun,
  useUpdatePayrollRunLine,
} from '../hooks/useGlobalPayroll';
import { countryFlagEmoji, formatShortDate, templateStatusTone } from '../utils/status';

const PAGE_SIZE = 10;

const STEPS = [
  { id: 1, title: 'Run', body: 'Create payroll run' },
  { id: 2, title: 'Process', body: 'Calculate earnings & deductions' },
  { id: 3, title: 'HR Verify', body: 'Review and verify' },
  { id: 4, title: 'Finance Approve', body: 'Final approval' },
] as const;

type MonthChoice = { key: string; label: string; start: string; end: string };

function monthStartIso(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-01`;
}

function monthEndIso(date: Date) {
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  return `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`;
}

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
    case 'draft':
    case 'attendancefetched':
    case 'attendanceapproved':
      return 1;
    case 'processing':
      return 2;
    case 'hrverified':
      return 3;
    case 'financeapproved':
    case 'locked':
    case 'released':
      return 4;
    default:
      return 0;
  }
}

function runLabel(status?: string | null) {
  switch ((status ?? '').toLowerCase()) {
    case 'draft':
      return 'Draft';
    case 'attendancefetched':
      return 'Attendance Fetched';
    case 'attendanceapproved':
      return 'Attendance Approved';
    case 'processing':
      return 'Processed';
    case 'hrverified':
      return 'HR Verified';
    case 'financeapproved':
      return 'Approved';
    case 'locked':
      return 'Locked';
    case 'released':
      return 'Released';
    default:
      return status || '—';
  }
}

function stepFor(status?: string | null) {
  const rank = statusRank(status);
  if (rank <= 1) return rank === 1 ? 2 : 1;
  if (rank === 2) return 3;
  return 4;
}

function money(value?: number | null, currency?: string | null) {
  if (value == null || !Number.isFinite(value)) return '—';
  const formatted = value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (currency && currency !== 'INR') return `${currency} ${formatted}`;
  return `₹${formatted}`;
}

function parseAttendance(json?: string | null): GlobalPayrollRunAttendanceSnapshot | null {
  if (!json) return null;
  try {
    return JSON.parse(json) as GlobalPayrollRunAttendanceSnapshot;
  } catch {
    return null;
  }
}

function parseRemarks(errorsJson?: string | null): string {
  if (!errorsJson) return '';
  try {
    const parsed = JSON.parse(errorsJson);
    if (Array.isArray(parsed)) return parsed.filter(Boolean).join('; ');
    return String(parsed);
  } catch {
    return errorsJson;
  }
}

function canDeletePayrollRun(status: string) {
  const key = status.toLowerCase();
  return key !== 'locked' && key !== 'released';
}

export default function GlobalPayrollRunDeskPage() {
  const organizations = useGlobalPayrollOrganizations();
  const legalEntities = useGlobalPayrollLegalEntities();
  const countryPacks = useGlobalPayrollCountryPacks();
  const runs = useGlobalPayrollRuns();
  const createRun = useCreatePayrollRun();
  const updateRun = useUpdatePayrollRun();
  const deleteRun = useDeletePayrollRun();
  const resolveProfile = useResolveConfigurationProfile();

  // Workspace context bar state
  const [ctxOrgId, setCtxOrgId] = useState('');
  const [ctxLegalEntityId, setCtxLegalEntityId] = useState('');
  const [ctxCountryPackId, setCtxCountryPackId] = useState('');
  const [ctxProfileId, setCtxProfileId] = useState<string | null>(null);
  const profileQuery = useGlobalPayrollConfigurationProfile(ctxProfileId);

  const filteredLegalEntities = useMemo(() => {
    const rows = legalEntities.data ?? [];
    if (!ctxOrgId) return rows;
    return rows.filter((e) => e.organizationId === ctxOrgId);
  }, [legalEntities.data, ctxOrgId]);

  const selectedPack = useMemo(
    () => (countryPacks.data ?? []).find((p) => p.id === ctxCountryPackId) ?? null,
    [countryPacks.data, ctxCountryPackId],
  );

  useEffect(() => {
    if (!ctxOrgId || !ctxLegalEntityId || !ctxCountryPackId) {
      setCtxProfileId(null);
      return;
    }
    let cancelled = false;
    resolveProfile
      .mutateAsync({
        organizationId: ctxOrgId,
        legalEntityId: ctxLegalEntityId,
        countryPackId: ctxCountryPackId,
      })
      .then((res) => {
        if (!cancelled && res?.id) setCtxProfileId(res.id);
      })
      .catch(() => {
        if (!cancelled) setCtxProfileId(null);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctxOrgId, ctxLegalEntityId, ctxCountryPackId]);

  const contextStatus = profileQuery.data?.status ?? 'Draft';
  const contextReadiness = profileQuery.data?.readinessPercentage ?? 0;

  const months = useMemo(() => monthChoices(), []);
  const [step, setStep] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [autoRunId, setAutoRunId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // Create form
  const [legalEntityId, setLegalEntityId] = useState('');
  const [month, setMonth] = useState(months[months.length - 2]?.key ?? months[0]?.key ?? '');
  const [frequency, setFrequency] = useState('Monthly');
  const [payrollGroup, setPayrollGroup] = useState('');
  const [runName, setRunName] = useState('');

  // View / Edit SideSheet
  const [editing, setEditing] = useState<GlobalPayrollRunListItem | null>(null);
  const [runMode, setRunMode] = useState<'view' | 'edit'>('view');
  const [editCode, setEditCode] = useState('');
  const [editMonth, setEditMonth] = useState(months[months.length - 2]?.key ?? months[0]?.key ?? '');
  const [editFrequency, setEditFrequency] = useState('Monthly');
  const [editGroup, setEditGroup] = useState('');

  const effectiveLegalEntityId =
    legalEntityId || ctxLegalEntityId || filteredLegalEntities[0]?.id || legalEntities.data?.[0]?.id || '';

  const filteredRuns = useMemo(() => {
    const all = runs.data ?? [];
    if (!ctxOrgId && !ctxLegalEntityId && !selectedPack) return all;
    const orgEntityIds = new Set(filteredLegalEntities.map((e) => e.id));
    return all.filter((run) => {
      if (ctxLegalEntityId && run.legalEntityId !== ctxLegalEntityId) return false;
      if (ctxOrgId && !ctxLegalEntityId && !orgEntityIds.has(run.legalEntityId)) return false;
      if (
        selectedPack &&
        run.countryCode &&
        run.countryCode.toUpperCase() !== selectedPack.countryCode.toUpperCase()
      ) {
        return false;
      }
      return true;
    });
  }, [runs.data, ctxOrgId, ctxLegalEntityId, selectedPack, filteredLegalEntities]);

  const selected = useMemo(
    () => (runs.data ?? []).find((r) => r.id === selectedId) ?? null,
    [runs.data, selectedId],
  );

  const openRun = (row: GlobalPayrollRunListItem) => {
    setSelectedId(row.id);
    const nextStep = stepFor(row.status);
    setStep(nextStep);
    const st = row.status.toLowerCase();
    if (
      nextStep === 2 &&
      (st === 'draft' || st === 'attendancefetched' || st === 'attendanceapproved')
    ) {
      setAutoRunId(row.id);
    } else {
      setAutoRunId(null);
    }
  };

  const showRun = (row: GlobalPayrollRunListItem, mode: 'view' | 'edit') => {
    setEditCode(row.name || `GPR-${monthKey(row.periodStart)}`);
    setEditMonth(monthKey(row.periodStart));
    setEditFrequency(row.frequency || 'Monthly');
    setEditGroup(row.payrollGroup || '');
    setRunMode(mode);
    setEditing(row);
  };

  async function handleCreate() {
    if (!effectiveLegalEntityId) {
      toast.error('Select a legal entity first.');
          return;
        }
    const known = months.find((m) => m.key === month);
    const parsed = new Date(`${month}-01T00:00:00`);
    const choice = known ?? {
      key: month,
      label: monthLabel(`${month}-01`),
      start: monthStartIso(parsed),
      end: monthEndIso(parsed),
    };
    const le = (legalEntities.data ?? []).find((e) => e.id === effectiveLegalEntityId);
    const generatedName =
      runName.trim() ||
      `GPR-${choice.key}${le?.countryCode ? `-${le.countryCode}` : ''}`;
    try {
      await createRun.mutateAsync({
        legalEntityId: effectiveLegalEntityId,
        name: generatedName,
        periodStart: choice.start,
        periodEnd: choice.end,
        payDate: choice.end,
        frequency,
        payrollGroup: payrollGroup.trim() || undefined,
      });
      toast.success('Payroll run created');
      setCreateOpen(false);
      setRunName('');
      setPayrollGroup('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleUpdate() {
    if (!editing) return;
    const known = months.find((m) => m.key === editMonth);
    const parsed = new Date(`${editMonth}-01T00:00:00`);
    const choice = known ?? {
      key: editMonth,
      label: monthLabel(`${editMonth}-01`),
      start: monthStartIso(parsed),
      end: monthEndIso(parsed),
    };
    try {
      await updateRun.mutateAsync({
        id: editing.id,
        payload: {
          name: editCode.trim() || undefined,
          periodStart: choice.start,
          periodEnd: choice.end,
          payDate: choice.end,
          frequency: editFrequency,
          payrollGroup: editGroup.trim(),
        },
      });
      toast.success('Payroll run updated');
      setEditing(null);
      setRunMode('view');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

    return (
      <GlobalPayrollShell
      title="Run Payroll"
      description="Create and manage payroll runs for your organization."
    >
      <WorkspaceContextBar
        fields={[
          {
            key: 'organization',
            label: 'Organization',
            value: ctxOrgId,
            placeholder: 'Select organization',
            options: (organizations.data ?? []).map((o) => ({
              value: o.id,
              label: `${o.code} · ${o.name}`,
            })),
            onChange: (value) => {
              setCtxOrgId(value);
              setCtxLegalEntityId('');
              setLegalEntityId('');
            },
          },
          {
            key: 'legal-entity',
            label: 'Legal Entity',
            value: ctxLegalEntityId,
            placeholder: 'Select legal entity',
            options: filteredLegalEntities.map((le) => ({
              value: le.id,
              label: `${countryFlagEmoji(le.countryCode)} ${le.name}`,
            })),
            onChange: (value) => {
              setCtxLegalEntityId(value);
              setLegalEntityId(value);
              const le = filteredLegalEntities.find((e) => e.id === value);
              if (le) {
                const pack = (countryPacks.data ?? []).find(
                  (p) => p.countryCode.toUpperCase() === le.countryCode.toUpperCase(),
                );
                if (pack) setCtxCountryPackId(pack.id);
              }
            },
          },
          {
            key: 'country-pack',
            label: 'Country Pack',
            value: ctxCountryPackId,
            placeholder: 'Select pack',
            options: (countryPacks.data ?? []).map((p) => ({
              value: p.id,
              label: `${countryFlagEmoji(p.countryCode)} ${p.name}`,
            })),
            onChange: (value) => {
              setCtxCountryPackId(value);
              const pack = (countryPacks.data ?? []).find((p) => p.id === value);
              if (pack && ctxLegalEntityId) {
                const le = filteredLegalEntities.find((e) => e.id === ctxLegalEntityId);
                if (le && le.countryCode.toUpperCase() !== pack.countryCode.toUpperCase()) {
                  setCtxLegalEntityId('');
                }
              }
            },
          },
        ]}
        statusLabel={contextStatus}
        statusTone={templateStatusTone(contextStatus)}
        readinessPercent={contextReadiness}
        readinessHint={
          ctxProfileId
            ? undefined
            : 'Select context to measure readiness'
        }
      />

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
                <p className="text-sm text-muted-foreground">
                  Select the legal entity, month, and pay group to create a new payroll run.
                </p>
              </div>
              <Button type="button" onClick={() => setCreateOpen(true)}>
                <Plus className="mr-1.5 size-4" />
                Create Run
              </Button>
            </div>
          </section>

          {runs.isLoading ? (
            <LoadingState />
          ) : runs.isError ? (
            <EmptyState
              title="Payroll runs could not be loaded"
              description={getErrorMessage(runs.error)}
            />
          ) : (
            <RunTable
              rows={filteredRuns}
              onView={(row) => showRun(row, 'view')}
              onEdit={(row) => showRun(row, 'edit')}
              onOpen={(row) => openRun(row)}
              onDelete={async (row) => {
                try {
                  await deleteRun.mutateAsync(row.id);
                  toast.success('Payroll run deleted');
                  if (selectedId === row.id) setSelectedId(null);
            } catch (err) {
              toast.error(getErrorMessage(err));
            }
          }}
              deleting={deleteRun.isPending}
            />
          )}
        </section>
      ) : selected ? (
        <RunWorkspace
          key={`${selected.id}-${step}`}
          runId={selected.id}
          step={step}
          onStep={setStep}
          autoProcess={autoRunId === selected.id}
          onAutoProcessHandled={() => setAutoRunId(null)}
        />
      ) : (
        <EmptyState
          title="Select a payroll run"
          description="Open a run from the Run step to process, verify, or approve it."
        />
      )}

      <CompactFormSheet
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create Payroll Run"
        width="xl"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
        </Button>
            <Button
              type="button"
              disabled={createRun.isPending || !effectiveLegalEntityId}
              onClick={() => void handleCreate()}
            >
              {createRun.isPending ? 'Creating…' : 'Create Run'}
            </Button>
          </>
        }
      >
        <div className="grid gap-4">
          <Field label="Legal Entity">
            <Select value={effectiveLegalEntityId} onValueChange={setLegalEntityId}>
              <SelectTrigger>
                <SelectValue placeholder="Select legal entity" />
              </SelectTrigger>
              <SelectContent>
                {filteredLegalEntities.map((le) => (
                  <SelectItem key={le.id} value={le.id}>
                    {countryFlagEmoji(le.countryCode)} {le.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Month">
            <Select value={month} onValueChange={setMonth}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {months.map((item) => (
                  <SelectItem key={item.key} value={item.key}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Pay Group">
            <Select value={frequency} onValueChange={setFrequency}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['Monthly', 'Biweekly', 'Semimonthly', 'Weekly'].map((f) => (
                  <SelectItem key={f} value={f}>
                    {f}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Run ID / Name (optional)">
            <Input
              value={runName}
              onChange={(e) => setRunName(e.target.value)}
              placeholder={`GPR-${month}`}
            />
          </Field>
          <Field label="Scope / Payroll Group (optional)">
            <Input
              value={payrollGroup}
              onChange={(e) => setPayrollGroup(e.target.value)}
              placeholder="All Employees"
            />
          </Field>
          </div>
      </CompactFormSheet>

      <SideSheet
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) {
            setEditing(null);
            setRunMode('view');
          }
        }}
        title={editing?.name || editing?.id.slice(0, 8) || 'Payroll run'}
        width="lg"
        footer={
          runMode === 'edit' ? (
            <>
              <Button type="button" variant="outline" onClick={() => setRunMode('view')}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={updateRun.isPending || !editing}
                onClick={() => void handleUpdate()}
              >
                {updateRun.isPending ? 'Saving…' : 'Save'}
              </Button>
            </>
          ) : editing && canDeletePayrollRun(editing.status) ? (
            <Button type="button" variant="outline" onClick={() => setRunMode('edit')}>
              <Pencil className="mr-1.5 size-4" />
              Edit
            </Button>
          ) : undefined
        }
      >
        {editing ? (
          <DetailList
            rows={
              runMode === 'view'
                ? [
                    { label: 'Run ID', value: editing.name || editing.id.slice(0, 8) },
                    { label: 'Legal Entity', value: editing.legalEntityName },
                    { label: 'Month', value: monthLabel(editing.periodStart) },
                    { label: 'Pay group', value: editing.frequency },
                    { label: 'Employees', value: String(editing.employeeCount) },
                    { label: 'Scope', value: editing.payrollGroup || 'All Employees' },
                    { label: 'Created on', value: formatShortDate(editing.createdDate) },
                    { label: 'Status', value: <StatusText status={editing.status} /> },
                  ]
                : [
                    {
                      label: 'Run ID',
                      value: (
                        <Input value={editCode} onChange={(e) => setEditCode(e.target.value)} />
                      ),
                    },
                    { label: 'Legal Entity', value: editing.legalEntityName },
                    {
                      label: 'Month',
                      value: (
                        <Select value={editMonth} onValueChange={setEditMonth}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {months.map((item) => (
                              <SelectItem key={item.key} value={item.key}>
                                {item.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ),
                    },
                    {
                      label: 'Pay group',
                      value: (
                        <Select value={editFrequency} onValueChange={setEditFrequency}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {['Monthly', 'Biweekly', 'Semimonthly', 'Weekly'].map((f) => (
                              <SelectItem key={f} value={f}>
                                {f}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ),
                    },
                    {
                      label: 'Scope',
                      value: (
                        <Input
                          value={editGroup}
                          onChange={(e) => setEditGroup(e.target.value)}
                          placeholder="All Employees"
                        />
                      ),
                    },
                    { label: 'Employees', value: String(editing.employeeCount) },
                    { label: 'Created on', value: formatShortDate(editing.createdDate) },
                    { label: 'Status', value: <StatusText status={editing.status} /> },
                  ]
            }
          />
        ) : null}
      </SideSheet>
    </GlobalPayrollShell>
  );
}

function RunWorkspace({
  runId,
  step,
  onStep,
  autoProcess = false,
  onAutoProcessHandled,
}: {
    runId: string;
  step: number;
  onStep: (step: number) => void;
  autoProcess?: boolean;
  onAutoProcessHandled?: () => void;
}) {
  const detail = useGlobalPayrollRun(runId);
  const lifecycle = usePayrollRunLifecycle();
  const updateLine = useUpdatePayrollRunLine();
  const generatePayslips = useGeneratePayslips();
  const { can } = usePermission();
  const canHrApprove = can(PERMISSIONS.GLOBAL_PAYROLL.HR_APPROVE);
  const canFinanceApprove = can(PERMISSIONS.GLOBAL_PAYROLL.FINANCE_APPROVE);
  const autoStartedRef = useRef(false);
  const [autoStage, setAutoStage] = useState<'idle' | 'fetching' | 'approving' | 'calculating'>(
    'idle',
  );
  const [revisionOpen, setRevisionOpen] = useState(false);
  const [revisionReason, setRevisionReason] = useState('');
  const [revisionSubmitting, setRevisionSubmitting] = useState(false);

  useEffect(() => {
    if (!autoProcess || step !== 2 || !detail.data || autoStartedRef.current) return;
    autoStartedRef.current = true;
    onAutoProcessHandled?.();

    let cancelled = false;
    void (async () => {
      try {
        let current = detail.data;
        if (!current) return;

        if (current.status.toLowerCase() === 'draft') {
          if (!cancelled) setAutoStage('fetching');
          current = await lifecycle.mutateAsync({ id: runId, action: 'fetch-attendance' });
        }

        const snap = parseAttendance(current.attendanceSnapshotJson);
        const missingCount = snap?.exceptions?.length ?? 0;

        if (current.status.toLowerCase() === 'attendancefetched') {
          if (missingCount > 0) {
            toast.warning(
              `Attendance fetched for ${snap?.employees?.length ?? 0} employee(s), but ${missingCount} missing approved Time Masters attendance. Resolve attendance before processing payroll.`,
            );
            await detail.refetch();
            return;
          }
          if (!cancelled) setAutoStage('approving');
          current = await lifecycle.mutateAsync({ id: runId, action: 'approve-attendance' });
        }

        if (current.status.toLowerCase() === 'attendanceapproved') {
          if (!cancelled) setAutoStage('calculating');
          await lifecycle.mutateAsync({ id: runId, action: 'calculate' });
          toast.success('Attendance fetched, approved, and payroll processed');
        }

        await detail.refetch();
      } catch (err) {
        toast.error(getErrorMessage(err));
        await detail.refetch();
      } finally {
        if (!cancelled) setAutoStage('idle');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [autoProcess, step, detail.data, runId]);

  if (detail.isLoading) {
    return <LoadingState label="Loading payroll run…" variant="spinner" />;
  }
  if (detail.isError || !detail.data) {
  return (
      <EmptyState
        title="Payroll run could not be loaded"
        description={getErrorMessage(detail.error)}
      />
    );
  }

  const run = detail.data;
  const statusKey = run.status.toLowerCase();
  const draft = statusKey === 'draft';
  const attendanceFetched =
    statusKey === 'attendancefetched' ||
    statusKey === 'attendanceapproved' ||
    Boolean(run.attendanceSnapshotJson);
  const attendanceApproved =
    statusKey === 'attendanceapproved' ||
    statusKey === 'processing' ||
    statusKey === 'hrverified' ||
    statusKey === 'financeapproved' ||
    statusKey === 'locked' ||
    statusKey === 'released';
  const canCalculate = statusKey === 'attendanceapproved' || statusKey === 'processing';
  const processing = statusKey === 'processing';
  const hrVerified = statusKey === 'hrverified';
  const financeApproved = statusKey === 'financeapproved';
  const locked = statusKey === 'locked';
  const released = statusKey === 'released';

  const processedCount = run.lines.filter(
    (l) => l.status !== 'Error' && l.status !== 'NotProcessed',
  ).length;
  const failedCount = run.lines.filter((l) => l.status === 'Error').length;
  const notProcessedCount = run.lines.filter((l) => l.status === 'NotProcessed').length;
  const verifiedCount = run.lines.filter((l) => l.status === 'Verified').length;
  const queryCount = run.lines.filter((l) => l.status === 'Query').length;
  const pendingVerificationCount = Math.max(0, run.lines.length - verifiedCount - queryCount);
  const totalDeductions = run.lines.reduce((acc, l) => acc + (l.deductions || 0), 0);

  async function runAction(
    action:
      | 'fetch-attendance'
      | 'refresh-attendance'
      | 'approve-attendance'
      | 'calculate'
      | 'verify-hr'
      | 'approve-finance'
      | 'lock'
      | 'release'
      | 'send-back',
  ) {
    if (action === 'refresh-attendance') {
      setRevisionReason('');
      setRevisionOpen(true);
      return;
    }

    try {
      await lifecycle.mutateAsync({ id: runId, action });
      toast.success(
        action === 'fetch-attendance'
          ? 'Attendance fetched from Time & Attendance'
          : action === 'approve-attendance'
            ? 'Attendance approved'
            : action === 'calculate'
              ? 'Payroll processed'
              : action === 'send-back'
                ? 'Payroll run sent back'
                : action === 'verify-hr'
                  ? 'Sent to finance'
                  : action === 'approve-finance'
                    ? 'Payroll approved'
                    : action === 'lock'
                      ? 'Period locked'
                      : 'Payroll released',
      );
      await detail.refetch();
      if (action === 'calculate') onStep(2);
      if (action === 'verify-hr') onStep(4);
      if (action === 'send-back') onStep(2);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function confirmRefreshAttendance() {
    const reason = revisionReason.trim();
    if (!reason) {
      toast.error('Revision reason is required.');
      return;
    }
    setRevisionSubmitting(true);
    try {
      await lifecycle.mutateAsync({
        id: runId,
        action: 'refresh-attendance',
        revisionReason: reason,
      });
      setRevisionOpen(false);
      setRevisionReason('');
      toast.success('Attendance fetched from Time & Attendance');
      await detail.refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setRevisionSubmitting(false);
    }
  }

  return (
    <section className="space-y-4">
      <section className="rounded-2xl border bg-card">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
        <div>
            <h2 className="text-base font-semibold">
              {step === 2
                ? 'Process Payroll'
                : step === 3
                  ? 'HR Verification'
                  : 'Finance Approval'}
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
            {step === 2 && (draft || statusKey === 'attendancefetched' || statusKey === 'attendanceapproved') ? (
              <>
              <Button
                type="button"
                size="sm"
                variant="outline"
                  disabled={lifecycle.isPending || autoStage !== 'idle'}
                  onClick={() =>
                    void runAction(attendanceFetched ? 'refresh-attendance' : 'fetch-attendance')
                  }
                >
                  {autoStage === 'fetching'
                    ? 'Fetching Attendance…'
                    : autoStage === 'approving'
                      ? 'Approving Attendance…'
                      : lifecycle.isPending
                        ? 'Fetching…'
                        : attendanceFetched
                          ? 'Re-fetch Attendance'
                          : 'Fetch Attendance'}
              </Button>
            <Button
              type="button"
              size="sm"
                  disabled={!canCalculate || lifecycle.isPending || autoStage !== 'idle'}
                  title={
                    canCalculate
                      ? undefined
                      : 'Approve attendance before calculating salary'
                  }
                  onClick={() => void runAction('calculate')}
                >
                  {autoStage === 'calculating'
                    ? 'Processing Payroll…'
                    : lifecycle.isPending
                      ? 'Calculating…'
                      : 'Calculate Salary'}
            </Button>
              </>
            ) : null}

            {step === 3 && processing ? (
              <>
                {canHrApprove ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={lifecycle.isPending}
                      onClick={() => void runAction('send-back')}
                    >
                      Send Back
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={lifecycle.isPending}
                      onClick={() => void runAction('verify-hr')}
                    >
                      HR Approve
                    </Button>
                  </>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    Waiting for UAE HR approval ({'me.uaeonly@aetram.test'})
                  </span>
                )}
              </>
            ) : null}

            {step === 4 ? (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="gap-1.5"
                  onClick={() => {
                    void globalPayrollApi
                      .exportPayrollRunSummary(runId)
                      .catch((err) => toast.error(getErrorMessage(err)));
                  }}
                >
                  <Download className="size-3.5" />
                  Summary
                </Button>
                {hrVerified && canFinanceApprove ? (
                  <Button
                    type="button"
                    size="sm"
                    className="gap-1.5"
                    disabled={lifecycle.isPending}
                    onClick={() => void runAction('approve-finance')}
                  >
                    <Check className="size-3.5" />
                    {lifecycle.isPending ? 'Approving…' : 'Finance Approve'}
                  </Button>
                ) : null}
                {hrVerified && !canFinanceApprove ? (
                  <span className="text-xs text-muted-foreground">
                    Waiting for UAE Finance approval ({'me.uaefinance@aetram.test'})
                  </span>
                ) : null}
                {financeApproved && canFinanceApprove ? (
                  <Button
                    type="button"
                    size="sm"
                    className="gap-1.5"
                    disabled={lifecycle.isPending}
                    onClick={() => void runAction('lock')}
                  >
                    <Lock className="size-3.5" />
                    {lifecycle.isPending ? 'Locking…' : 'Lock Period'}
                  </Button>
                ) : null}
                {locked && canFinanceApprove ? (
                  <>
                    <span className="inline-flex h-8 items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      <Lock className="size-3.5" />
                      Period locked
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={generatePayslips.isPending}
                      onClick={async () => {
                        try {
                          await generatePayslips.mutateAsync({ runId });
                          toast.success('Payslips generated');
                        } catch (err) {
                          toast.error(getErrorMessage(err));
                        }
                      }}
                    >
                      Generate Payslips
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={lifecycle.isPending}
                      onClick={() => void runAction('release')}
                    >
                      Release Payslip
                    </Button>
                  </>
                ) : null}
                {locked && !canFinanceApprove ? (
                  <span className="inline-flex h-8 items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <Lock className="size-3.5" />
                    Period locked
                  </span>
                ) : null}
                {released ? (
                  <span className="inline-flex h-8 items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <Check className="size-3.5" />
                    Released
                  </span>
                ) : null}
              </>
            ) : null}
        </div>
      </div>
        <div className="flex flex-wrap items-center gap-6 px-5 py-4">
          <div>
            <p className="text-xs text-muted-foreground">Payroll Run</p>
            <p className="font-medium">{run.name || run.id.slice(0, 8)}</p>
      </div>
          <div>
            <p className="text-xs text-muted-foreground">Legal Entity</p>
            <p className="font-medium">{run.legalEntityName}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Month</p>
            <p className="font-medium">{monthLabel(run.periodStart)}</p>
          </div>
          <StatusText status={run.status} />
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        <MetricCard label="Total Employees" value={String(run.employeeCount || run.lines.length)} />
        {step === 2 ? (
          <>
            <MetricCard label="Processed" value={String(processedCount)} tone="green" />
            <MetricCard label="Failed" value={String(failedCount)} tone="red" />
            <MetricCard label="Not Processed" value={String(notProcessedCount)} tone="amber" />
          </>
                ) : null}
        {step === 3 ? (
          <>
            <MetricCard label="Verified" value={String(verifiedCount)} tone="green" />
            <MetricCard label="Query Raised" value={String(queryCount)} tone="amber" />
            <MetricCard
              label="Pending Verification"
              value={String(pendingVerificationCount)}
              tone="blue"
            />
          </>
        ) : null}
        {step === 4 ? (
          <>
            <MetricCard label="Total Gross" value={money(run.totalGross, run.currencyCode)} />
            <MetricCard
              label="Total Deductions"
              value={money(totalDeductions, run.currencyCode)}
              tone="red"
            />
            <MetricCard
              label="Total Net Payable"
              value={money(run.totalNet, run.currencyCode)}
              tone="green"
            />
            <MetricCard
              label="Payment Status"
              value={
                released
                  ? 'Released'
                  : locked
                    ? 'Locked'
                    : financeApproved
                      ? 'Approved'
                      : 'Pending'
              }
              tone={locked || released || financeApproved ? 'green' : 'amber'}
            />
          </>
                    ) : null}
        {step !== 4 ? (
          <MetricCard
            label="Total Net Payable"
            value={money(run.totalNet, run.currencyCode)}
            tone="blue"
          />
                    ) : null}
        {step === 2 ? (
          <MetricCard label="Total Gross" value={money(run.totalGross, run.currencyCode)} />
          ) : null}
      </div>

      <LineTable
        run={run}
        step={step}
        attendanceFetched={attendanceFetched}
        attendanceApproved={attendanceApproved}
        canApproveAttendance={statusKey === 'attendancefetched'}
        approvingAttendance={lifecycle.isPending}
        onApproveAllAttendance={() => void runAction('approve-attendance')}
        savingLine={updateLine.isPending}
        onSaveLine={async (lineId, payload) => {
          try {
            await updateLine.mutateAsync({ runId, lineId, payload });
            toast.success('Payroll details updated');
            await detail.refetch();
          } catch (err) {
            toast.error(getErrorMessage(err));
            throw err;
          }
        }}
      />

      <Dialog
        open={revisionOpen}
        onOpenChange={(open) => {
          if (revisionSubmitting) return;
          setRevisionOpen(open);
          if (!open) setRevisionReason('');
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Re-fetch attendance</DialogTitle>
            <DialogDescription>
              Provide a revision reason before re-fetching attendance from Time &amp; Attendance.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5 py-1">
            <Label htmlFor="attendance-revision-reason">Revision reason</Label>
            <Textarea
              id="attendance-revision-reason"
              value={revisionReason}
              onChange={(e) => setRevisionReason(e.target.value)}
              placeholder="e.g. Missing attendance data"
              rows={3}
              disabled={revisionSubmitting}
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              disabled={revisionSubmitting}
              onClick={() => {
                setRevisionOpen(false);
                setRevisionReason('');
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={revisionSubmitting || !revisionReason.trim()}
              onClick={() => void confirmRefreshAttendance()}
            >
              {revisionSubmitting ? 'Re-fetching…' : 'Confirm re-fetch'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function LineTable({
  run,
  step,
  attendanceFetched,
  attendanceApproved,
  canApproveAttendance,
  approvingAttendance,
  onApproveAllAttendance,
  savingLine,
  onSaveLine,
}: {
  run: GlobalPayrollRunDetail;
  step: number;
  attendanceFetched: boolean;
  attendanceApproved: boolean;
  canApproveAttendance: boolean;
  approvingAttendance: boolean;
  onApproveAllAttendance: () => void;
  savingLine: boolean;
  onSaveLine: (
    lineId: string,
    payload: {
      gross?: number;
      deductions?: number;
      net?: number;
      status?: string;
      remarks?: string | null;
    },
  ) => Promise<void>;
}) {
  const attendance = useMemo(
    () => parseAttendance(run.attendanceSnapshotJson),
    [run.attendanceSnapshotJson],
  );
  const attendanceRows = attendance?.employees ?? [];

  const processedCount = run.lines.filter(
    (l) => l.status !== 'Error' && l.status !== 'NotProcessed',
  ).length;
  const failedCount = run.lines.filter((l) => l.status === 'Error').length;
  const queryCount = run.lines.filter((l) => l.status === 'Query').length;
  const notProcessedCount = run.lines.filter((l) => l.status === 'NotProcessed').length;

  const [tab, setTab] = useState(
    step === 3 ? 'employees' : step === 2 && processedCount === 0 ? 'attendance' : 'details',
  );
  const prevProcessedRef = useRef(processedCount);
  useEffect(() => {
    if (step === 2 && prevProcessedRef.current === 0 && processedCount > 0 && tab === 'attendance') {
      setTab('details');
    }
    prevProcessedRef.current = processedCount;
  }, [step, processedCount, tab]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [activeLine, setActiveLine] = useState<GlobalPayrollRunLine | null>(null);
  const [lineMode, setLineMode] = useState<'view' | 'edit'>('view');
  const [draftGross, setDraftGross] = useState('');
  const [draftDeductions, setDraftDeductions] = useState('');
  const [draftNet, setDraftNet] = useState('');
  const [draftStatus, setDraftStatus] = useState('');
  const [draftRemarks, setDraftRemarks] = useState('');

  const tabs =
    step === 3
      ? [
          { id: 'employees', label: `Employee List (${processedCount})` },
          { id: 'attendance', label: `Attendance & LOP (${attendanceRows.length})` },
          { id: 'queries', label: `Queries (${queryCount})` },
        ]
      : step === 2
        ? [
            { id: 'attendance', label: `Attendance & LOP (${attendanceRows.length})` },
            { id: 'details', label: `Employee Details (${processedCount})` },
            { id: 'exceptions', label: `Exceptions (${failedCount + queryCount})` },
            { id: 'missing', label: `Not Processed (${notProcessedCount})` },
          ]
        : [
            { id: 'details', label: `Employee List (${processedCount})` },
            { id: 'attendance', label: `Attendance & LOP (${attendanceRows.length})` },
          ];

  const attendanceTab = tab === 'attendance';

  const filteredLines = useMemo(() => {
    const q = search.trim().toLowerCase();
    return run.lines.filter((row) => {
      const matchesTerm =
        !q ||
        (row.employeeCode ?? '').toLowerCase().includes(q) ||
        (row.employeeName ?? '').toLowerCase().includes(q);
      const matchesTab =
        tab === 'details' || tab === 'employees'
          ? row.status !== 'NotProcessed'
          : tab === 'exceptions'
            ? row.status === 'Error' || row.status === 'Query'
            : tab === 'missing'
              ? row.status === 'NotProcessed'
              : row.status === 'Query';
      const matchesStatus = statusFilter === 'all' || row.status === statusFilter;
      return matchesTerm && matchesTab && matchesStatus;
    });
  }, [run.lines, search, tab, statusFilter]);

  const filteredAttendance = useMemo(() => {
    const q = search.trim().toLowerCase();
    return attendanceRows.filter((row) => {
      const matchesTerm =
        !q ||
        (row.employeeCode ?? '').toLowerCase().includes(q) ||
        row.employeePublicId.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || row.status === statusFilter;
      return matchesTerm && matchesStatus;
    });
  }, [attendanceRows, search, statusFilter]);

  const lineSortValue = useCallback((row: GlobalPayrollRunLine, id: string) => {
    switch (id) {
      case 'employeeCode':
        return row.employeeCode ?? '';
      case 'employeeName':
        return row.employeeName ?? '';
      case 'gross':
        return row.gross;
      case 'deductions':
        return row.deductions;
      case 'net':
        return row.net;
      case 'status':
        return row.status;
      default:
        return '';
    }
  }, []);

  const { sortedRows: sortedLines, toggle: toggleLineSort, sortedDir: lineSortedDir } =
    useClientSort(filteredLines, lineSortValue);

  const totalCount = attendanceTab ? filteredAttendance.length : sortedLines.length;
  const pages = Math.max(1, Math.ceil(totalCount / pageSize));
  const current = Math.min(page, pages);
  const visibleLines = sortedLines.slice((current - 1) * pageSize, current * pageSize);
  const visibleAttendance = filteredAttendance.slice((current - 1) * pageSize, current * pageSize);

  const canEdit =
    run.status.toLowerCase() !== 'locked' && run.status.toLowerCase() !== 'released';
  const isUaeRun = ['AE', 'UAE'].includes((run.countryCode ?? '').trim().toUpperCase());

  function openLineSheet(row: GlobalPayrollRunLine, mode: 'view' | 'edit') {
    setDraftGross(String(row.gross ?? 0));
    setDraftDeductions(String(row.deductions ?? 0));
    setDraftNet(String(row.net ?? 0));
    setDraftStatus(row.status);
    setDraftRemarks(parseRemarks(row.errorsJson));
    setLineMode(mode);
    setActiveLine(row);
  }

  return (
    <section className="rounded-2xl border bg-card">
      <div className="border-b px-4 py-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border bg-muted/40 p-1">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setStatusFilter('all');
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                tab === item.id
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {item.label}
            </button>
          ))}
            </div>
            </div>

      {step === 2 && attendanceTab ? (
        <div className="mx-4 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-sm">
          <p className="text-muted-foreground">
            {attendanceApproved
              ? 'Attendance is approved. Click Calculate Salary to compute earnings, statutory deductions, and net payable.'
              : attendanceFetched
                ? 'Attendance has been fetched from Time & Attendance. Review and approve before calculating salary.'
                : 'Fetch attendance for this payroll month first. Salary calculation stays locked until attendance is approved.'}
          </p>
          <StatusText
            status={attendanceApproved ? 'Approved' : attendanceFetched ? 'Pending' : 'Draft'}
            compact
          />
          </div>
                ) : null}

      <div className="flex flex-wrap items-center gap-2 px-4 py-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search employee by name or ID..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
              </div>
        <Select
          value={statusFilter}
          onValueChange={(value) => {
            setStatusFilter(value);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue />
                </SelectTrigger>
                <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {(attendanceTab
              ? ['Ok', 'Missing', 'Exception']
              : ['Calculated', 'Verified', 'Query', 'Error', 'NotProcessed']
            ).map((s) => (
              <SelectItem key={s} value={s}>
                {s === 'NotProcessed' ? 'Not Processed' : s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
        {attendanceTab && canApproveAttendance ? (
              <Button
                type="button"
                size="sm"
            disabled={approvingAttendance}
            onClick={onApproveAllAttendance}
          >
            {approvingAttendance ? 'Approving…' : 'Approve all attendance'}
              </Button>
        ) : null}
            </div>

      <div className="overflow-x-auto">
        {attendanceTab ? (
          <table className="w-full min-w-[820px] text-sm">
            <thead className="border-y bg-muted/40 text-left text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">#</th>
                <th className="px-3 py-2 font-medium">Employee ID</th>
                <th className="px-3 py-2 font-medium">Working</th>
                <th className="px-3 py-2 font-medium">Present</th>
                <th className="px-3 py-2 font-medium">Payable</th>
                <th className="px-3 py-2 font-medium">LOP days</th>
                {isUaeRun ? <th className="px-3 py-2 font-medium">OT hrs</th> : null}
                <th className="px-3 py-2 font-medium">Attendance Review</th>
                <th className="px-3 py-2 font-medium">Exception</th>
                    </tr>
                  </thead>
                  <tbody>
              {visibleAttendance.length === 0 ? (
                <tr>
                  <td colSpan={isUaeRun ? 9 : 8} className="px-3 py-8 text-center text-muted-foreground">
                    {!attendanceFetched
                      ? 'Attendance has not been fetched yet. Click Fetch Attendance to load Working / Present / LOP days.'
                      : 'No attendance records match these filters.'}
                  </td>
                </tr>
              ) : (
                visibleAttendance.map((row, idx) => {
                  const snap = (row.snapshot ?? {}) as Record<string, unknown>;
                      return (
                    <tr key={row.employeePublicId} className="border-b last:border-0">
                      <td className="px-3 py-3">{(current - 1) * pageSize + idx + 1}</td>
                      <td className="px-3 py-3 font-medium">
                        {row.employeeCode ?? row.employeePublicId.slice(0, 8)}
                      </td>
                      <td className="px-3 py-3">{fmtSnap(snap, 'workingDays')}</td>
                      <td className="px-3 py-3">{fmtSnap(snap, 'presentDays')}</td>
                      <td className="px-3 py-3">{fmtSnap(snap, 'payableDays')}</td>
                      <td className="px-3 py-3">{fmtSnap(snap, 'lopDays')}</td>
                      {isUaeRun ? <td className="px-3 py-3">{fmtSnap(snap, 'overtimeHours')}</td> : null}
                      <td className="px-3 py-3">
                        <StatusText status={row.status === 'Ok' ? 'Approved' : row.status} compact />
                      </td>
                      <td className="px-3 py-3 text-xs text-destructive">
                        {row.exception || '—'}
                          </td>
                        </tr>
                      );
                })
              )}
                  </tbody>
                </table>
        ) : (
          <table className="w-full min-w-[880px] text-sm">
            <thead className="border-y bg-muted/40 text-left text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">#</th>
                <SortableTh
                  label="Employee ID"
                  sorted={lineSortedDir('employeeCode')}
                  onSort={() => toggleLineSort('employeeCode')}
                />
                <SortableTh
                  label="Employee Name"
                  sorted={lineSortedDir('employeeName')}
                  onSort={() => toggleLineSort('employeeName')}
                />
                <SortableTh
                  label="Gross Salary"
                  sorted={lineSortedDir('gross')}
                  onSort={() => toggleLineSort('gross')}
                />
                <SortableTh
                  label="Deductions"
                  sorted={lineSortedDir('deductions')}
                  onSort={() => toggleLineSort('deductions')}
                />
                <SortableTh
                  label="Net Payable"
                  sorted={lineSortedDir('net')}
                  onSort={() => toggleLineSort('net')}
                />
                <th className="px-3 py-2 font-medium">Employer Cost</th>
                <SortableTh
                  label={step === 3 ? 'Verification Status' : step === 4 ? 'Approval Status' : 'Status'}
                  sorted={lineSortedDir('status')}
                  onSort={() => toggleLineSort('status')}
                />
                <th className="px-3 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleLines.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-3 py-8 text-center text-muted-foreground"
                  >
                    {tab === 'details' && processedCount === 0
                      ? attendanceApproved
                        ? 'Attendance is approved. Click Calculate Salary to generate Employee Details (Gross / Deductions / Net).'
                        : 'Approve attendance first, then click Calculate Salary to populate Employee Details.'
                      : 'No employees match these filters.'}
                        </td>
                </tr>
              ) : (
                visibleLines.map((row, idx) => (
                  <tr key={row.id} className="border-b last:border-0">
                    <td className="px-3 py-3">{(current - 1) * pageSize + idx + 1}</td>
                    <td className="px-3 py-3 font-medium">
                      {row.employeeCode ?? row.employeePublicId.slice(0, 8)}
                    </td>
                    <td className="px-3 py-3">{row.employeeName || '—'}</td>
                    <td className="px-3 py-3 tabular-nums">
                      {money(row.gross, run.currencyCode)}
                    </td>
                    <td className="px-3 py-3 tabular-nums">
                      {money(row.deductions, run.currencyCode)}
                    </td>
                    <td className="px-3 py-3 tabular-nums">
                      {money(row.net, run.currencyCode)}
                    </td>
                    <td className="px-3 py-3 tabular-nums">
                      {money(row.employerCost, run.currencyCode)}
                    </td>
                    <td className="px-3 py-3">
                      <StatusText status={row.status} compact />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex gap-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`View ${row.employeeCode}`}
                          onClick={() => openLineSheet(row, 'view')}
                        >
                          <Eye className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Edit ${row.employeeCode}`}
                          disabled={!canEdit}
                          onClick={() => openLineSheet(row, 'edit')}
                        >
                          <Pencil className="size-4" />
                        </Button>
              </div>
                        </td>
                      </tr>
                ))
              )}
                  </tbody>
                </table>
            )}
          </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm text-muted-foreground">
        <span>
          Showing {totalCount === 0 ? 0 : (current - 1) * pageSize + 1} to{' '}
          {Math.min(current * pageSize, totalCount)} of {totalCount}
        </span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={current <= 1}
            onClick={() => setPage(current - 1)}
          >
            Previous
                </Button>
          <span>
            {current} / {pages}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={current >= pages}
            onClick={() => setPage(current + 1)}
          >
            Next
          </Button>
          <Select
            value={String(pageSize)}
            onValueChange={(value) => {
              setPageSize(Number(value));
              setPage(1);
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

      <Sheet
        open={Boolean(activeLine)}
        onOpenChange={(open) => {
          if (!open) {
            setActiveLine(null);
            setLineMode('view');
          }
        }}
      >
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
          {activeLine && lineMode === 'view' && canEdit ? (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="absolute top-3.5 right-12 z-10"
              aria-label={`Edit ${activeLine.employeeCode}`}
              onClick={() => setLineMode('edit')}
            >
              <Pencil className="size-4" />
            </Button>
                    ) : null}
          <SheetHeader className={lineMode === 'view' && canEdit ? 'pr-24' : undefined}>
            <SheetTitle>
              {activeLine?.employeeName || activeLine?.employeeCode || 'Employee line'}
            </SheetTitle>
          </SheetHeader>
          {activeLine ? (
            <form
              className="flex min-h-0 flex-1 flex-col"
              onSubmit={(e) => {
                e.preventDefault();
                if (lineMode !== 'edit' || savingLine) return;
                const gross = Number(draftGross);
                const deductions = Number(draftDeductions);
                const net = Number(draftNet);
                if (![gross, deductions, net].every((v) => Number.isFinite(v) && v >= 0)) {
                  toast.error('Enter valid non-negative amounts for Gross, Deductions, and Net.');
                  return;
                }
                if (draftStatus === 'Query' && !draftRemarks.trim()) {
                  toast.error('A remark is required when raising a query.');
                  return;
                }
                void onSaveLine(activeLine.id, {
                  gross,
                  deductions,
                  net,
                  status: draftStatus,
                  remarks: draftRemarks.trim() || null,
                })
                  .then(() => {
                    setActiveLine(null);
                    setLineMode('view');
                  })
                  .catch(() => undefined);
              }}
            >
              <SheetBody className="grid gap-4">
                {lineMode === 'view' ? (
                  <>
                    <DetailList
                      rows={[
                        {
                          label: 'Employee ID',
                          value: activeLine.employeeCode ?? activeLine.employeePublicId.slice(0, 8),
                        },
                        { label: 'Employee name', value: activeLine.employeeName || '—' },
                        { label: 'Gross salary', value: money(activeLine.gross, run.currencyCode) },
                        {
                          label: 'Deductions',
                          value: money(activeLine.deductions, run.currencyCode),
                        },
                        { label: 'Net payable', value: money(activeLine.net, run.currencyCode) },
                        {
                          label: 'Employer cost',
                          value: money(activeLine.employerCost, run.currencyCode),
                        },
                        {
                          label: 'Status',
                          value: <StatusText status={activeLine.status} compact />,
                        },
                        { label: 'Remarks', value: parseRemarks(activeLine.errorsJson) || '—' },
                      ]}
                    />
                  </>
                ) : (
                  <DetailList
                    rows={[
                      {
                        label: 'Employee ID',
                        value: activeLine.employeeCode ?? activeLine.employeePublicId.slice(0, 8),
                      },
                      { label: 'Employee name', value: activeLine.employeeName || '—' },
                      {
                        label: 'Gross salary',
                        value: (
                          <Input
                            inputMode="decimal"
                            value={draftGross}
                            onChange={(e) => setDraftGross(e.target.value)}
                          />
                        ),
                      },
                      {
                        label: 'Deductions',
                        value: (
                          <Input
                            inputMode="decimal"
                            value={draftDeductions}
                            onChange={(e) => setDraftDeductions(e.target.value)}
                          />
                        ),
                      },
                      {
                        label: 'Net payable',
                        value: (
                          <Input
                            inputMode="decimal"
                            value={draftNet}
                            onChange={(e) => setDraftNet(e.target.value)}
                          />
                        ),
                      },
                      {
                        label: 'Status',
                        value: (
                          <Select value={draftStatus} onValueChange={setDraftStatus}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {['Calculated', 'Verified', 'Query', 'Error'].map((s) => (
                                <SelectItem key={s} value={s}>
                                  {s}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ),
                      },
                      {
                        label: 'Remarks',
                        value: (
                          <Textarea
                            value={draftRemarks}
                            onChange={(e) => setDraftRemarks(e.target.value)}
                            placeholder="Required when raising a query"
                          />
                        ),
                      },
                    ]}
                  />
                )}
              </SheetBody>
              {lineMode === 'edit' ? (
                <SheetFooter className="flex-row justify-end">
                  <Button type="button" variant="outline" onClick={() => setLineMode('view')}>
            Cancel
          </Button>
                  <Button type="submit" disabled={savingLine}>
                    {savingLine ? 'Saving…' : 'Save'}
            </Button>
                </SheetFooter>
          ) : null}
            </form>
          ) : null}
        </SheetContent>
      </Sheet>
    </section>
  );
}

function RunTable({
  rows,
  onView,
  onEdit,
  onOpen,
  onDelete,
  deleting,
}: {
  rows: GlobalPayrollRunListItem[];
  onView: (row: GlobalPayrollRunListItem) => void;
  onEdit: (row: GlobalPayrollRunListItem) => void;
  onOpen: (row: GlobalPayrollRunListItem) => void;
  onDelete: (row: GlobalPayrollRunListItem) => Promise<void>;
  deleting: boolean;
}) {
  const [search, setSearch] = useState('');
  const [month, setMonth] = useState('all');
  const [group, setGroup] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  const months = useMemo(
    () => Array.from(new Set(rows.map((r) => monthKey(r.periodStart)))),
    [rows],
  );
  const groups = useMemo(
    () => Array.from(new Set(rows.map((r) => r.frequency).filter(Boolean))),
    [rows],
  );

  const filtered = rows.filter((row) => {
    const term = search.trim().toLowerCase();
    const code = row.name || row.id.slice(0, 8);
    const matchesTerm =
      !term ||
      code.toLowerCase().includes(term) ||
      row.legalEntityName.toLowerCase().includes(term) ||
      monthLabel(row.periodStart).toLowerCase().includes(term);
  return (
      matchesTerm &&
      (month === 'all' || monthKey(row.periodStart) === month) &&
      (group === 'all' || row.frequency === group) &&
      (status === 'all' || runLabel(row.status) === status)
    );
  });

  const runSortValue = useCallback((row: GlobalPayrollRunListItem, id: string) => {
    switch (id) {
      case 'runCode':
        return row.name || row.id.slice(0, 8);
      case 'month':
        return row.periodStart;
      case 'payGroup':
        return row.frequency;
      case 'employees':
        return row.employeeCount;
      case 'scope':
        return row.payrollGroup || row.legalEntityName;
      case 'createdOn':
        return row.createdDate;
      case 'status':
        return runLabel(row.status);
      default:
        return '';
    }
  }, []);

  const { sortedRows: sortedRuns, toggle: toggleRunSort, sortedDir: runSortedDir } =
    useClientSort(filtered, runSortValue);

  const pages = Math.max(1, Math.ceil(sortedRuns.length / pageSize));
  const current = Math.min(page, pages);
  const visible = sortedRuns.slice((current - 1) * pageSize, current * pageSize);

  return (
    <section className="rounded-2xl border bg-card">
      <div className="flex flex-wrap items-center gap-2 px-4 py-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
            className="pl-9"
            placeholder="Search run ID, legal entity or month"
          value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
        />
      </div>
        <Filter
          value={month}
          onChange={(v) => {
            setMonth(v);
            setPage(1);
          }}
          allLabel="All Months"
          options={months.map((m) => ({ id: m, name: monthLabel(`${m}-01`) }))}
        />
        <Filter
          value={group}
          onChange={(v) => {
            setGroup(v);
            setPage(1);
          }}
          allLabel="All Pay Groups"
          options={groups.map((g) => ({ id: g, name: g }))}
        />
        <Filter
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          allLabel="All Status"
          options={[
            'Draft',
            'Attendance Fetched',
            'Attendance Approved',
            'Processed',
            'HR Verified',
            'Approved',
            'Locked',
            'Released',
          ].map((s) => ({ id: s, name: s }))}
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] text-sm">
          <thead className="border-y bg-muted/40 text-left text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">#</th>
              <SortableTh
                label="Run ID"
                sorted={runSortedDir('runCode')}
                onSort={() => toggleRunSort('runCode')}
              />
              <SortableTh
                label="Month"
                sorted={runSortedDir('month')}
                onSort={() => toggleRunSort('month')}
              />
              <SortableTh
                label="Pay Group"
                sorted={runSortedDir('payGroup')}
                onSort={() => toggleRunSort('payGroup')}
              />
              <SortableTh
                label="Employees"
                sorted={runSortedDir('employees')}
                onSort={() => toggleRunSort('employees')}
              />
              <SortableTh
                label="Scope"
                sorted={runSortedDir('scope')}
                onSort={() => toggleRunSort('scope')}
              />
              <SortableTh
                label="Created On"
                sorted={runSortedDir('createdOn')}
                onSort={() => toggleRunSort('createdOn')}
              />
              <SortableTh
                label="Status"
                sorted={runSortedDir('status')}
                onSort={() => toggleRunSort('status')}
              />
              <th className="px-3 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-3 py-8 text-center text-muted-foreground">
                  No payroll runs yet. Create one for a month to begin.
                </td>
              </tr>
            ) : (
              visible.map((row, index) => (
                <tr key={row.id} className="border-b last:border-0">
                  <td className="px-3 py-3">{(current - 1) * pageSize + index + 1}</td>
                  <td className="px-3 py-3 font-medium">{row.name || row.id.slice(0, 8)}</td>
                  <td className="px-3 py-3">{monthLabel(row.periodStart)}</td>
                  <td className="px-3 py-3">{row.frequency}</td>
                  <td className="px-3 py-3">{row.employeeCount}</td>
                  <td className="px-3 py-3">
                    {row.payrollGroup || row.legalEntityName || 'All Employees'}
                </td>
                  <td className="px-3 py-3">{formatShortDate(row.createdDate)}</td>
                  <td className="px-3 py-3">
                    <StatusText status={row.status} />
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1">
            <Button
              type="button"
                    size="sm"
                    variant="ghost"
                        className="h-8 px-2.5"
                        onClick={() => onOpen(row)}
                  >
                        Run
            </Button>
            <Button
              type="button"
                        size="icon"
                        variant="ghost"
                        title="View"
                        onClick={() => onView(row)}
                      >
                        <Eye className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        title="Edit"
                        disabled={!canDeletePayrollRun(row.status)}
                        onClick={() => onEdit(row)}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        title={
                          canDeletePayrollRun(row.status)
                            ? 'Delete'
                            : 'Locked or released runs cannot be deleted'
                        }
                        disabled={!canDeletePayrollRun(row.status) || deleting}
                        onClick={() => {
                          if (!canDeletePayrollRun(row.status)) return;
                          const confirmed = window.confirm(
                            `Are you sure you want to delete payroll run ${row.name || row.id.slice(0, 8)}?`,
                          );
                          if (!confirmed) return;
                          void onDelete(row);
                        }}
                      >
                        <Trash2 className="size-4" />
            </Button>
                    </div>
                </td>
              </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm text-muted-foreground">
        <span>
          Showing {sortedRuns.length === 0 ? 0 : (current - 1) * pageSize + 1} to{' '}
          {Math.min(current * pageSize, sortedRuns.length)} of {sortedRuns.length} runs
        </span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={current <= 1}
            onClick={() => setPage(current - 1)}
          >
            Previous
          </Button>
          <span>
            {current} / {pages}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={current >= pages}
            onClick={() => setPage(current + 1)}
          >
            Next
          </Button>
          <Select
            value={String(pageSize)}
            onValueChange={(value) => {
              setPageSize(Number(value));
              setPage(1);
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
    </section>
  );
}

function Stepper({
  current,
  rank,
  onChange,
}: {
  current: number;
  rank: number;
  onChange: (step: number) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Payroll run steps"
      className="inline-flex w-fit max-w-full flex-wrap items-center gap-1 rounded-2xl border border-border/70 bg-card/70 p-1.5"
    >
      {STEPS.map((item) => {
        const done = item.id < current && (item.id === 1 || rank >= item.id - 1);
        const active = item.id === current;
        const enabled = item.id === 1 || rank >= item.id - 1;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={!enabled}
            title={item.body}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
              active
                ? 'border border-primary/40 bg-primary/15 text-primary shadow-sm'
                : 'border border-transparent text-muted-foreground hover:bg-muted/40 hover:text-foreground'
            } disabled:cursor-not-allowed disabled:opacity-45`}
            onClick={() => onChange(item.id)}
          >
            <span
              className={`grid size-5 place-items-center rounded-full text-[11px] font-semibold ${
                done
                  ? 'bg-emerald-500 text-white'
                  : active
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground'
              }`}
            >
              {done ? <Check className="size-3" /> : item.id}
            </span>
            <span>{item.title}</span>
          </button>
        );
      })}
    </div>
  );
}

function StatusText({ status, compact = false }: { status: string; compact?: boolean }) {
  const label = compact
    ? status === 'NotProcessed'
      ? 'Not Processed'
      : status === 'Query'
        ? 'Query Raised'
        : status
    : runLabel(status);
  const key = label.toLowerCase();
  const tone =
    key.includes('fail') || key.includes('error') || key.includes('cancel')
      ? 'border-destructive/30 bg-destructive/10 text-destructive'
      : key.includes('query') || key.includes('pending') || key.includes('not processed')
        ? 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400'
        : key.includes('draft')
          ? 'border-border/70 bg-muted/40 text-muted-foreground'
          : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400';
  return (
    <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${tone}`}>{label}</span>
  );
}

function Filter({
  value,
  onChange,
  allLabel,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  allLabel: string;
  options: { id: string; name: string }[];
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-[170px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
        <SelectItem value="all">{allLabel}</SelectItem>
        {options.map((item) => (
          <SelectItem key={item.id} value={item.id}>
            {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
  );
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

function fmtSnap(snap: Record<string, unknown>, key: string) {
  const v = snap[key] ?? snap[key.charAt(0).toUpperCase() + key.slice(1)];
  if (v == null) return '—';
  return String(v);
}
