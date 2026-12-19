import { LogOut, Plus, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { CompactFormSheet, CompactSummaryCard } from '@/components/common/CompactFormSheet';
import { MetricCard, type MetricTone } from '@/components/common/MetricCard';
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
import { ManagerApprovalDetailPane } from '@/modules/offboarding/components/manager-approval/ManagerApprovalDetailPane';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  offboardingApi,
  offboardingKeys,
  sectionQuery,
  type CreateOffboarding,
  type OffboardingDetail,
  type OffboardingSection,
} from '@/services/hrms/offboardings';
import {
  resignationApprovalsApi,
  type ResignationApprovalRow,
} from '@/services/hrms/teamApprovals';
import { notify } from '@/services/notification/toast.service';

import { LifecycleOpsShell } from '../components/LifecycleOpsShell';
import { OffboardingWizardDialog } from './OffboardingWizardDialog';
import { dayLabel, lifecycleTone, todayIso } from '../utils/status';

function toApprovalRow(
  detail: OffboardingDetail,
  canHrApprove: boolean,
): ResignationApprovalRow {
  return {
    id: detail.id,
    caseNumber: detail.caseNumber,
    employeeName: detail.employeeName,
    employeeCode: detail.employeeCode,
    separationType: detail.separationType,
    lastWorkingDate: detail.confirmedLastWorkingDate || detail.lastWorkingDate,
    status: detail.status,
    nextAction: detail.nextAction,
    openAssets: detail.openAssetCount,
    reason: detail.reason,
    details: detail.details,
    canManagerDecide: detail.status === 'PendingManagerReview' || detail.status === 'Submitted',
    canHrDecide: canHrApprove && detail.status === 'PendingHrApproval',
    noticePeriodDays: detail.noticePeriodDays,
    departmentName: detail.departmentName,
    designationName: detail.designationName,
    requestedOn: detail.effectiveDate,
    experienceLabel: null,
    managerRemarks: null,
  };
}


const META: Record<OffboardingSection, { title: string; description: string }> = {
  dashboard: {
    title: 'Exit desk',
    description:
      'Monitor separations through request, approval, asset handover, feedback, exit documents, and final settlement.',
  },
  interviews: {
    title: 'Feedback',
    description: 'Cases where exit feedback has not been completed yet.',
  },
  inprogress: {
    title: 'Employee offboarding',
    description:
      'Relieving letter request → Approval → Asset handover → Feedback → Exit document → Final settlement.',
  },
  checklists: {
    title: 'Asset handover',
    description: 'Open asset handover work that blocks settlement.',
  },
  exceptions: {
    title: 'Offboarding exceptions',
    description: 'Open exceptions that block settlement / complete.',
  },
  'final-settlement': {
    title: 'Final settlement',
    description: 'Settlement, payment, account deactivation, and closure for exit cases.',
  },
  letters: {
    title: 'Exit documents',
    description: 'Generate, publish, and email relieving/experience letters after feedback is finalized.',
  },
  reports: {
    title: 'Offboarding reports',
    description: 'Filter and review separation cases.',
  },
};

export default function OffboardingDeskPage({ section }: { section: OffboardingSection }) {
  const meta = META[section];
  const queryClient = useQueryClient();
  const showKpis = section === 'dashboard' || section === 'inprogress' || section === 'reports';
  const [searchTerm, setSearchTerm] = useState('');
  const [applied, setApplied] = useState({ searchTerm: '' });
  const [createOpen, setCreateOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [form, setForm] = useState<CreateOffboarding>({
    employeeId: '',
    separationType: 'Termination',
    effectiveDate: todayIso(),
    lastWorkingDate: todayIso(),
    noticePeriodDays: 0,
    personalEmail: '',
    personalMobile: '',
    reason: '',
    otherReason: '',
    details: '',
    createResignationRecord: true,
  });

  const access = useQuery({
    queryKey: [...offboardingKeys.all, 'access'],
    queryFn: offboardingApi.access,
  });
  const lookups = useQuery({ queryKey: offboardingKeys.lookups, queryFn: offboardingApi.lookups });
  const kpis = useQuery({
    queryKey: offboardingKeys.kpis,
    queryFn: offboardingApi.kpis,
    enabled: showKpis,
  });
  const filters = useMemo(
    () => ({
      ...sectionQuery(section),
      searchTerm: applied.searchTerm || undefined,
      pageNumber: '1',
      pageSize: '100',
    }),
    [applied.searchTerm, section],
  );
  const board = useQuery({
    queryKey: offboardingKeys.list(section, filters),
    queryFn: () => offboardingApi.filter(filters),
  });
  const detail = useQuery({
    queryKey: offboardingKeys.detail(openId ?? ''),
    queryFn: () => offboardingApi.get(openId!),
    enabled: Boolean(openId),
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: offboardingKeys.all });
  };

  const create = useMutation({
    mutationFn: () => offboardingApi.create(form),
    onSuccess: async (row) => {
      notify.success('Offboarding case saved');
      setCreateOpen(false);
      await refresh();
      setOpenId(row.id);
    },
    onError: (error) => notify.error(error, 'Could not create case'),
  });

  const sync = useMutation({
    mutationFn: () => offboardingApi.syncResignations(),
    onSuccess: async (result) => {
      notify.success(result.message || `Synced ${result.created} case(s)`);
      await refresh();
    },
    onError: (error) => notify.error(error, 'Sync failed'),
  });

  const rows = board.data?.items ?? [];
  const caseRow = detail.data;
  const approvalRow = caseRow
    ? toApprovalRow(caseRow, Boolean(access.data?.canApprove))
    : null;

  const decide = useMutation({
    mutationFn: async ({ approve, remarks }: { approve: boolean; remarks?: string }) => {
      if (!approvalRow) throw new Error('No case selected');
      const note = remarks?.trim();
      if (!approve && !note) throw new Error('Remarks are required to reject.');
      if (approvalRow.canHrDecide) {
        if (approve) await resignationApprovalsApi.hrApprove(approvalRow.id, note);
        else await resignationApprovalsApi.hrReject(approvalRow.id, note!);
        return;
      }
      if (approvalRow.canManagerDecide) {
        if (approve) await resignationApprovalsApi.managerApprove(approvalRow.id, note);
        else await resignationApprovalsApi.managerReject(approvalRow.id, note!);
        return;
      }
      throw new Error('This request is not waiting for your decision.');
    },
    onSuccess: async (_, { approve }) => {
      notify.success(approve ? 'Request approved' : 'Request rejected');
      setOpenId(null);
      await refresh();
      await queryClient.invalidateQueries({ queryKey: ['team-resignation-approvals'] });
    },
    onError: (error) => notify.error(error, 'Could not record the decision'),
  });

  return (
    <LifecycleOpsShell
      title={meta.title}
      description={meta.description}
      actions={
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={sync.isPending} onClick={() => sync.mutate()}>
            <RefreshCw className="size-4" />
            Sync resignations
          </Button>
          {access.data?.canCreate ? (
            <Button type="button" onClick={() => setCreateOpen(true)}>
              <Plus />
              New case
            </Button>
          ) : null}
        </div>
      }
    >
      {showKpis ? (
        <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
          <Kpi label="Open" value={kpis.data?.totalOpen} toneIndex={0} />
          <Kpi label="Pending approval" value={kpis.data?.pendingApproval} toneIndex={1} />
          <Kpi label="In notice" value={kpis.data?.inNotice} toneIndex={2} />
          <Kpi label="Exit in progress" value={kpis.data?.exitInProgress} toneIndex={3} />
          <Kpi label="Overdue LWD" value={kpis.data?.overdueLastWorkingDay} toneIndex={4} />
          <Kpi label="Completed (month)" value={kpis.data?.completedThisMonth} toneIndex={5} />
        </div>
      ) : null}

      <div className="flex flex-wrap items-end gap-2 rounded-lg border p-3">
        <div className="space-y-1">
          <Label>Search</Label>
          <Input
            className="w-56"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Name, code, case…"
          />
        </div>
        <Button type="button" onClick={() => setApplied({ searchTerm })}>
          Apply
        </Button>
      </div>

      {board.isLoading ? <LoadingState variant="rows" /> : null}
      {board.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(board.error)}
        </p>
      ) : null}

      {rows.length === 0 && !board.isLoading ? (
        <EmptyState title="No cases" description="Create a case or sync resignations from My Exit." />
      ) : (
        <ul className="divide-y rounded-xl border border-white/10 bg-card/55 backdrop-blur-xl">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <button
                type="button"
                className="group flex min-w-0 flex-1 items-center gap-3 text-left"
                onClick={() => setOpenId(row.id)}
              >
                <PersonAvatar
                  name={row.employeeName}
                  size="sm"
                  previewable={false}
                  className="size-9 ring-1 ring-primary/30 [&_[data-slot=avatar-fallback]]:bg-primary/20 [&_[data-slot=avatar-fallback]]:font-semibold [&_[data-slot=avatar-fallback]]:text-primary"
                />
                <span className="min-w-0">
                  <span className="block truncate font-medium text-foreground group-hover:text-primary">
                    {row.employeeName}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {row.employeeCode} · {row.caseNumber} · LWD{' '}
                    {dayLabel(row.confirmedLastWorkingDate || row.lastWorkingDate)}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                    Next: {row.nextAction}
                  </span>
                </span>
              </button>
              <StatusBadge label={row.status} tone={lifecycleTone(row.status)} />
            </li>
          ))}
        </ul>
      )}

      <CompactFormSheet
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Company-initiated exit"
        width="lg"
        summary={
          <CompactSummaryCard
            icon={<LogOut className="size-5" />}
            title="Company-initiated exit"
            subtitle={form.separationType || 'Separation details'}
          />
        }
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={create.isPending || !form.employeeId || !form.separationType}
              onClick={() => {
                if (
                  (form.separationType === 'Other' ||
                    form.separationType === 'Termination' ||
                    form.separationType === 'Redundancy') &&
                  !form.reason?.trim() &&
                  !form.details?.trim() &&
                  !form.otherReason?.trim()
                ) {
                  notify.warning('Reason or explanation is required for this separation type');
                  return;
                }
                create.mutate();
              }}
            >
              Create
            </Button>
          </>
        }
      >
          <div className="grid gap-3">
            <p className="text-sm text-muted-foreground">
              Initiate Termination, End of Contract, Redundancy, Probation Exit, or Other. Employee
              resignations use My Exit.
            </p>
            <div className="space-y-1.5">
              <Label>Employee</Label>
              <Select
                value={form.employeeId || '__none'}
                onValueChange={(value) =>
                  setForm((c) => ({ ...c, employeeId: value === '__none' ? '' : value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Select…</SelectItem>
                  {(lookups.data?.employees ?? []).map((employee) => (
                    <SelectItem key={employee.id} value={employee.id}>
                      {employee.name}
                      {employee.code ? ` (${employee.code})` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Separation type</Label>
                <Select
                  value={form.separationType}
                  onValueChange={(separationType) =>
                    setForm((c) => ({
                      ...c,
                      separationType,
                      noticePeriodDays:
                        separationType === 'Resignation' || separationType === 'Retirement'
                          ? c.noticePeriodDays || 30
                          : 0,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(
                      lookups.data?.separationTypes ?? [
                        'Termination',
                        'EndOfContract',
                        'Redundancy',
                        'Other',
                      ]
                    )
                      .filter((type) => type !== 'Resignation')
                      .map((type) => (
                        <SelectItem key={type} value={type}>
                          {type === 'EndOfContract'
                          ? 'End of Contract'
                          : type === 'ProbationExit'
                            ? 'Probation Exit'
                            : type}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Notice days</Label>
                <Input
                  type="number"
                  value={form.noticePeriodDays ?? 0}
                  onChange={(e) =>
                    setForm((c) => ({ ...c, noticePeriodDays: Number(e.target.value) || 0 }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Notice / initiation date</Label>
                <Input
                  type="date"
                  value={form.effectiveDate}
                  onChange={(e) => setForm((c) => ({ ...c, effectiveDate: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Proposed last working day</Label>
                <Input
                  type="date"
                  value={form.lastWorkingDate ?? ''}
                  onChange={(e) => setForm((c) => ({ ...c, lastWorkingDate: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Reason for exit</Label>
              <Select
                value={form.reason || '__none'}
                onValueChange={(value) =>
                  setForm((c) => ({ ...c, reason: value === '__none' ? '' : value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select reason" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Select…</SelectItem>
                  {(lookups.data?.exitReasons ?? []).map((reason) => (
                    <SelectItem key={reason} value={reason}>
                      {reason}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {form.separationType === 'Other' || form.reason === 'Other' ? (
              <div className="space-y-1.5">
                <Label>Explanation (required for Other)</Label>
                <Input
                  value={form.otherReason ?? ''}
                  onChange={(e) => setForm((c) => ({ ...c, otherReason: e.target.value }))}
                  placeholder="Mandatory explanation"
                />
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label>Personal email</Label>
              <Input
                value={form.personalEmail ?? ''}
                onChange={(e) => setForm((c) => ({ ...c, personalEmail: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Personal mobile</Label>
              <Input
                value={form.personalMobile ?? ''}
                onChange={(e) => setForm((c) => ({ ...c, personalMobile: e.target.value }))}
                placeholder="+971 / +91 …"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Additional comments</Label>
              <Input
                value={form.details ?? ''}
                onChange={(e) => setForm((c) => ({ ...c, details: e.target.value }))}
              />
            </div>
          </div>
      </CompactFormSheet>

      {detail.isLoading && openId ? <LoadingState variant="rows" rows={1} /> : null}

      {/* Settlement desk: F&F → deactivate only. Letters desk: letters only.
          Other ops desks use the full wizard; approval boards keep the decision drawer. */}
      {openId && caseRow && (section === 'letters' || section === 'final-settlement' || section === 'checklists' || section === 'exceptions' || section === 'inprogress' || section === 'interviews') ? (
        <OffboardingWizardDialog
          detail={caseRow}
          focusStep={
            section === 'letters'
              ? 'letters'
              : section === 'final-settlement'
                ? 'settlement'
                : undefined
          }
          canApprove={Boolean(access.data?.canApprove)}
          onClose={() => setOpenId(null)}
          onChanged={(next) => {
            queryClient.setQueryData(offboardingKeys.detail(next.id), next);
            void refresh();
          }}
        />
      ) : (
        <ManagerApprovalDetailPane
          open={Boolean(openId && approvalRow)}
          row={approvalRow}
          busy={decide.isPending}
          onOpenChange={(open) => {
            if (!open) setOpenId(null);
          }}
          onDecide={(approve, remarks) => decide.mutate({ approve, remarks })}
        />
      )}
    </LifecycleOpsShell>
  );
}

const KPI_TONE_CYCLE: MetricTone[] = ['info', 'violet', 'warning', 'success'];

function Kpi({ label, value, toneIndex = 0 }: { label: string; value?: number; toneIndex?: number }) {
  return (
    <MetricCard
      label={label}
      value={value ?? '—'}
      tone={KPI_TONE_CYCLE[toneIndex % KPI_TONE_CYCLE.length]}
    />
  );
}
