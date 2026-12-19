import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { DoorOpen, Download, MoreVertical, Search } from 'lucide-react';

import { MetricCard, type MetricTone } from '@/components/common/MetricCard';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { LifecycleOpsShell } from '@/modules/lifecycle-ops/components/LifecycleOpsShell';
import { OpsAssetHandoverDrawer } from '@/modules/offboarding/components/asset-handover/OpsAssetHandoverDrawer';
import {
  HandoverStatusPill,
  resolveBoardHandoverStatus,
} from '@/modules/offboarding/components/asset-handover/HandoverStatusPill';
import { OpsAssetHandoverWorkbench } from '@/modules/offboarding/components/asset-handover/OpsAssetHandoverWorkbench';
import {
  HANDOVER_STATUS,
  requiresExceptionRemarks,
} from '@/modules/offboarding/utils/assetHandoverStatus';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  offboardingApi,
  offboardingKeys,
  type AssetHandoverBoardRow,
} from '@/services/hrms/offboardings';
import { notify } from '@/services/notification/toast.service';
import { formatDay } from '@/roles/common/hrms/statusLabel';
import { cn } from '@/utils/cn';

function handoverTone(status: string): StatusTone {
  if (status === HANDOVER_STATUS.cleared) return 'success';
  if (status === HANDOVER_STATUS.pendingVerification) return 'warning';
  if (status === HANDOVER_STATUS.inProgress) return 'info';
  if (status === 'Exceptions' || /exception/i.test(status)) return 'danger';
  return 'neutral';
}

const BOARD_TABS = [
  { value: '__all', label: 'All Cases', countKey: 'totalCases' as const },
  { value: HANDOVER_STATUS.notStarted, label: 'Not Started', countKey: 'notStarted' as const },
  { value: HANDOVER_STATUS.inProgress, label: 'In Progress', countKey: 'inProgress' as const },
  {
    value: HANDOVER_STATUS.pendingVerification,
    label: 'Pending Verification',
    countKey: 'pendingVerification' as const,
  },
  { value: HANDOVER_STATUS.cleared, label: 'Returned', countKey: 'cleared' as const },
  { value: 'Exceptions', label: 'Exceptions', countKey: 'withExceptions' as const },
] as const;

/** HR / ops Asset Handover desk — board + checklist, verify, exceptions, clear. */
export default function OpsAssetHandoverPage() {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  /** Full-page checklist workbench (Add Asset / mark lines). */
  const [caseId, setCaseId] = useState(() => searchParams.get('caseId')?.trim() || '');
  /** Compact right drawer for View Details + approve. */
  const [drawerCaseId, setDrawerCaseId] = useState('');
  const [decisionStatus, setDecisionStatus] = useState<'keep' | 'approved' | 'rejected'>('keep');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('__all');
  const [page, setPage] = useState(1);
  const [handoverDate, setHandoverDate] = useState('');
  const [handoverLocation, setHandoverLocation] = useState('');
  const [receivedByUserId, setReceivedByUserId] = useState('');
  const [remarks, setRemarks] = useState('');
  const [drafts, setDrafts] = useState<Record<string, { condition?: string; remarks?: string }>>({});

  const activeCaseId = caseId || drawerCaseId;

  const boardFilters = useMemo(
    () => ({
      pageNumber: page,
      pageSize: 20,
      searchTerm: search.trim() || undefined,
      handoverStatus: statusFilter === '__all' ? undefined : statusFilter,
    }),
    [page, search, statusFilter],
  );

  const board = useQuery({
    queryKey: offboardingKeys.list('asset-handover-board', boardFilters),
    queryFn: () => offboardingApi.assetHandoverBoard(boardFilters),
    enabled: !caseId,
  });

  const packageQuery = useQuery({
    queryKey: activeCaseId
      ? [...offboardingKeys.detail(activeCaseId), 'asset-handover']
      : ['asset-handover', 'none'],
    queryFn: () => offboardingApi.getAssetHandover(activeCaseId),
    enabled: Boolean(activeCaseId),
  });

  const assignable = useQuery({
    queryKey: caseId ? [...offboardingKeys.detail(caseId), 'assets-assignable'] : ['assets-assignable', 'none'],
    queryFn: () => offboardingApi.assignableExitAssets(caseId),
    enabled: Boolean(caseId),
  });

  const syncForm = (data: typeof packageQuery.data) => {
    if (!data) return;
    setHandoverDate(data.handoverDate?.slice(0, 10) ?? '');
    setHandoverLocation(data.handoverLocation ?? '');
    setReceivedByUserId(data.receivedByUserId ?? '');
    setRemarks(data.remarks ?? '');
    setDrafts({});
  };

  useEffect(() => {
    syncForm(packageQuery.data);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hydrate when package identity refreshes
  }, [packageQuery.data?.id, packageQuery.dataUpdatedAt]);

  const refresh = async () => {
    if (activeCaseId) {
      await queryClient.invalidateQueries({ queryKey: offboardingKeys.detail(activeCaseId) });
    }
    await queryClient.invalidateQueries({ queryKey: ['people-offboarding', 'asset-handover-board'] });
  };

  const openDrawer = (row: AssetHandoverBoardRow) => {
    setDrawerCaseId(row.id);
    setDecisionStatus('keep');
    setRemarks('');
    setDrafts({});
  };

  const closeDrawer = () => {
    setDrawerCaseId('');
    setDecisionStatus('keep');
  };

  const openFullChecklist = (id?: string) => {
    const nextId = id || drawerCaseId;
    if (!nextId) return;
    setDrawerCaseId('');
    setCaseId(nextId);
    setDrafts({});
  };

  const closeCase = () => {
    setCaseId('');
    setDrafts({});
    void refresh();
  };

  const addAsset = useMutation({
    mutationFn: (body: Parameters<typeof offboardingApi.addChecklistAsset>[1]) =>
      offboardingApi.addChecklistAsset(activeCaseId, body),
    onSuccess: async (data) => {
      notify.success('Asset added to checklist');
      await refresh();
      syncForm(data);
      await assignable.refetch();
    },
    onError: (error) => notify.error(error, 'Could not add asset'),
  });

  const markReturned = useMutation({
    mutationFn: async (checklistItemIds: string[]) => {
      let last: Awaited<ReturnType<typeof offboardingApi.verifyChecklistItem>> | undefined;
      for (const itemId of checklistItemIds) {
        const draft = drafts[itemId];
        const condition = draft?.condition || 'Good';
        const note = draft?.remarks || remarks || undefined;
        if (requiresExceptionRemarks(condition) && !note?.trim()) {
          throw new Error('Remarks are required for damaged or missing assets.');
        }
        last = await offboardingApi.verifyChecklistItem(activeCaseId, itemId, {
          conditionAtReturn: condition,
          remarks: note,
        });
      }
      return last;
    },
    onSuccess: async (data) => {
      notify.success('Selected assets verified as returned');
      await refresh();
      if (data) syncForm(data);
      else {
        const next = await packageQuery.refetch();
        syncForm(next.data);
      }
      setDrafts({});
    },
    onError: (error) => notify.error(error, 'Could not verify asset return'),
  });

  const upload = useMutation({
    mutationFn: async (files: File[]) => {
      for (const file of files) await offboardingApi.uploadAssetEvidence(activeCaseId, file);
    },
    onSuccess: async () => {
      notify.success('Evidence uploaded');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Could not upload evidence'),
  });

  const saveDraft = useMutation({
    mutationFn: async () => {
      let last: Awaited<ReturnType<typeof offboardingApi.saveAssetHandover>> | undefined;
      for (const [itemId, draft] of Object.entries(drafts)) {
        if (!draft.condition && !draft.remarks) continue;
        last = await offboardingApi.updateChecklistItem(activeCaseId, itemId, {
          conditionAtReturn: draft.condition,
          remarks: draft.remarks,
        });
      }
      last = await offboardingApi.saveAssetHandover(activeCaseId, {
        handoverDate: handoverDate || null,
        handoverLocation: handoverLocation || null,
        receivedByUserId: receivedByUserId || null,
        remarks: remarks || null,
      });
      return last;
    },
    onSuccess: async (data) => {
      notify.success('Draft saved');
      await refresh();
      syncForm(data);
      setDrafts({});
    },
    onError: (error) => notify.error(error, 'Could not save draft'),
  });

  const submit = useMutation({
    mutationFn: async () => {
      await offboardingApi.saveAssetHandover(activeCaseId, {
        handoverDate: handoverDate || null,
        handoverLocation: handoverLocation || null,
        receivedByUserId: receivedByUserId || null,
        remarks: remarks || null,
      });
      return offboardingApi.submitAssetHandover(activeCaseId, remarks || undefined);
    },
    onSuccess: async (data) => {
      notify.success('Submitted for verification');
      await refresh();
      syncForm(data);
    },
    onError: (error) => notify.error(error, 'Could not submit handover'),
  });

  const approve = useMutation({
    mutationFn: () => offboardingApi.approveAssetHandover(activeCaseId, remarks || undefined),
    onSuccess: async (data) => {
      notify.success('Handover approved — assets marked Returned');
      await refresh();
      syncForm(data);
      setDecisionStatus('keep');
      closeDrawer();
    },
    onError: (error) => notify.error(error, 'Could not approve handover'),
  });

  const reject = useMutation({
    mutationFn: (reason: string) => offboardingApi.rejectAssetHandover(activeCaseId, reason),
    onSuccess: async (data) => {
      notify.success('Asset handover rejected');
      await refresh();
      syncForm(data);
      setDecisionStatus('keep');
      closeDrawer();
    },
    onError: (error) => notify.error(error, 'Could not reject handover'),
  });

  const resolveException = useMutation({
    mutationFn: ({ exceptionId, resolution }: { exceptionId: string; resolution: string }) =>
      offboardingApi.resolveException(exceptionId, resolution),
    onSuccess: async () => {
      notify.success('Exception resolved');
      await refresh();
      await packageQuery.refetch();
    },
    onError: (error) => notify.error(error, 'Could not resolve exception'),
  });

  const busy =
    addAsset.isPending ||
    markReturned.isPending ||
    upload.isPending ||
    saveDraft.isPending ||
    submit.isPending ||
    approve.isPending ||
    reject.isPending ||
    resolveException.isPending;

  const pkg = packageQuery.data;
  const summary = board.data?.summary;
  const items = board.data?.items ?? [];
  const totalPages = Math.max(1, Math.ceil((board.data?.totalCount ?? 0) / (board.data?.pageSize ?? 20)));

  const exportCsv = () => {
    const header = [
      'Employee',
      'Employee ID',
      'Department',
      'Designation',
      'Reporting Manager',
      'Last Working Date',
      'Assets',
      'Returned',
      'Pending',
      'Exceptions',
      'Handover Status',
      'Case',
    ];
    const lines = items.map((row) =>
      [
        row.employeeName,
        row.employeeCode,
        row.departmentName ?? '',
        row.designationName ?? '',
        row.reportingManagerName ?? '',
        row.lastWorkingDate ?? '',
        row.assignedAssetCount,
        row.returnedAssetCount,
        row.pendingAssetCount,
        row.exceptionCount,
        row.handoverStatus,
        row.caseNumber,
      ]
        .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
        .join(','),
    );
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `asset-handover-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <LifecycleOpsShell
      title="Asset Handover"
      description="Manage and verify the return of company assets for employees in the offboarding process."
      actions={
        caseId ? (
          <Button variant="outline" size="sm" type="button" onClick={closeCase}>
            Back to board
          </Button>
        ) : (
          <Button variant="outline" size="sm" asChild>
            <Link to="/ops/offboarding/clearances">Back to Offboarding</Link>
          </Button>
        )
      }
    >
      <p className="text-sm text-muted-foreground">
        People <span className="text-foreground">›</span> Offboarding{' '}
        <span className="text-foreground">›</span> Asset Handover
      </p>

      {!caseId ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
            {(
              [
                ['Total Cases', summary?.totalCases, 'Approved offboarding cases'],
                ['Not Started', summary?.notStarted, 'No checklist created'],
                ['In Progress', summary?.inProgress, 'Assets being returned'],
                ['Pending Verification', summary?.pendingVerification, 'Awaiting verification'],
                ['Returned', summary?.cleared, 'All assets returned'],
                ['Exceptions', summary?.withExceptions, 'Missing / Damaged'],
              ] as const
            ).map(([label, value, hint], index) => {
              const tones: MetricTone[] = ['info', 'violet', 'warning', 'success'];
              const isActive =
                statusFilter === label ||
                (label === 'Total Cases' && statusFilter === '__all') ||
                (label === 'Exceptions' && statusFilter === 'Exceptions') ||
                (label === 'Returned' && statusFilter === HANDOVER_STATUS.cleared);
              return (
                <MetricCard
                  key={label}
                  label={label}
                  value={board.isLoading ? '—' : (value ?? 0)}
                  note={hint}
                  tone={tones[index % tones.length]}
                  className={cn(isActive && 'border-primary/50 ring-1 ring-primary/30')}
                  onClick={() => {
                    setStatusFilter(
                      label === 'Total Cases'
                        ? '__all'
                        : label === 'Exceptions'
                          ? 'Exceptions'
                          : label === 'Returned'
                            ? HANDOVER_STATUS.cleared
                            : label,
                    );
                    setPage(1);
                  }}
                />
              );
            })}
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="inline-flex flex-wrap gap-1 rounded-xl border bg-card/70 p-1">
              {BOARD_TABS.map((tab) => {
                const count = summary ? summary[tab.countKey] : 0;
                const active = statusFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                      active
                        ? 'bg-primary/12 font-semibold text-primary shadow-sm'
                        : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                    )}
                    onClick={() => {
                      setStatusFilter(tab.value);
                      setPage(1);
                    }}
                  >
                    {tab.label} ({board.isLoading ? '—' : count})
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={statusFilter}
                onValueChange={(value) => {
                  setStatusFilter(value);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-[220px]" aria-label="Handover status filter">
                  <SelectValue placeholder="Handover status" />
                </SelectTrigger>
                <SelectContent>
                  {BOARD_TABS.map((tab) => (
                    <SelectItem key={tab.value} value={tab.value}>
                      {tab.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="button" size="sm" variant="outline" disabled={items.length === 0} onClick={exportCsv}>
                <Download className="size-4" aria-hidden />
                Export
              </Button>
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Search by name, ID, department..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Search asset handover cases"
                />
              </div>
            </div>
          </div>

          {board.isLoading ? <LoadingState variant="rows" /> : null}
          {board.isError ? <PageNotice tone="danger">{getErrorMessage(board.error)}</PageNotice> : null}
          {!board.isLoading && items.length === 0 ? (
            <EmptyState
              icon={DoorOpen}
              title="No asset handover cases"
              description="When an employee submits asset handover for verification, the case appears here for Super Admin / HR."
            />
          ) : null}

          {items.length > 0 ? (
            <div className="overflow-x-auto rounded-xl border bg-card">
              <table className="w-full min-w-[1320px] text-left text-sm">
                <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Employee</th>
                    <th className="px-3 py-2">Employee ID</th>
                    <th className="px-3 py-2">Department</th>
                    <th className="px-3 py-2">Designation</th>
                    <th className="px-3 py-2">Reporting Manager</th>
                    <th className="px-3 py-2">Last Working Date</th>
                    <th className="px-3 py-2">Assets</th>
                    <th className="px-3 py-2">Returned</th>
                    <th className="px-3 py-2">Pending</th>
                    <th className="px-3 py-2">Exceptions</th>
                    <th className="sticky right-[148px] z-10 min-w-[180px] bg-muted/95 px-3 py-2 backdrop-blur">
                      Handover Status
                    </th>
                    <th className="sticky right-0 z-10 min-w-[148px] bg-muted/95 px-3 py-2 backdrop-blur">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((row, index) => {
                    const statusLabel = resolveBoardHandoverStatus(row);
                    return (
                    <tr key={row.id} className="border-t">
                      <td className="px-3 py-2 tabular-nums text-muted-foreground">
                        {(page - 1) * (board.data?.pageSize ?? 20) + index + 1}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <PersonAvatar name={row.employeeName} code={row.employeeCode} size="sm" previewable={false} />
                          <span className="font-medium">{row.employeeName}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">{row.employeeCode}</td>
                      <td className="px-3 py-2 text-muted-foreground">{row.departmentName || '—'}</td>
                      <td className="px-3 py-2 text-muted-foreground">{row.designationName || '—'}</td>
                      <td className="px-3 py-2 text-muted-foreground">{row.reportingManagerName || '—'}</td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {row.lastWorkingDate ? formatDay(row.lastWorkingDate) : '—'}
                      </td>
                      <td className="px-3 py-2 tabular-nums">{row.assignedAssetCount}</td>
                      <td className="px-3 py-2 tabular-nums">{row.returnedAssetCount}</td>
                      <td className="px-3 py-2 tabular-nums">{row.pendingAssetCount}</td>
                      <td className="px-3 py-2 tabular-nums">{row.exceptionCount}</td>
                      <td className="sticky right-[148px] z-10 bg-card px-3 py-2">
                        <HandoverStatusPill status={statusLabel} />
                      </td>
                      <td className="sticky right-0 z-10 bg-card px-3 py-2">
                        <div className="flex items-center gap-1">
                          <Button type="button" size="sm" variant="outline" onClick={() => openDrawer(row)}>
                            View Details
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button type="button" size="icon-sm" variant="ghost" aria-label="More actions">
                                <MoreVertical className="size-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => openDrawer(row)}>View details</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => openFullChecklist(row.id)}>
                                Open full checklist
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => {
                                  setStatusFilter(statusLabel === 'Exceptions' ? 'Exceptions' : statusLabel);
                                  setPage(1);
                                }}
                              >
                                Filter by this status
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2 text-sm text-muted-foreground">
                <p>
                  Showing {(page - 1) * (board.data?.pageSize ?? 20) + 1} to{' '}
                  {Math.min(page * (board.data?.pageSize ?? 20), board.data?.totalCount ?? 0)} of{' '}
                  {board.data?.totalCount ?? 0} cases
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={page <= 1 || board.isFetching}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={page >= totalPages || board.isFetching}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </>
      ) : null}

      {caseId ? (
        packageQuery.isLoading ? (
          <LoadingState variant="rows" />
        ) : packageQuery.isError ? (
          <PageNotice tone="danger">{getErrorMessage(packageQuery.error)}</PageNotice>
        ) : pkg ? (
          <div className="space-y-4">
            <div className={cn('rounded-xl border bg-card p-4')}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold">
                    {pkg.employeeName}{' '}
                    <span className="text-sm font-normal text-muted-foreground">({pkg.employeeCode})</span>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {[pkg.designationName, pkg.departmentName].filter(Boolean).join(' · ') || '—'}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Case {pkg.caseNumber} · LWD{' '}
                    {pkg.lastWorkingDate ? formatDay(pkg.lastWorkingDate) : '—'}
                    {pkg.handoverDueDate ? ` · Due ${formatDay(pkg.handoverDueDate)}` : ''}
                    {pkg.reportingManagerName ? ` · Manager ${pkg.reportingManagerName}` : ''}
                  </p>
                </div>
                <StatusBadge
                  label={pkg.handoverStatusLabel || pkg.status}
                  tone={handoverTone(pkg.handoverStatusLabel || '')}
                />
              </div>
            </div>

            <OpsAssetHandoverWorkbench
              packageData={pkg}
              assignableAssets={assignable.data ?? []}
              employeeLabel={
                pkg.employeeName
                  ? `${pkg.employeeName}${pkg.employeeCode ? ` (${pkg.employeeCode})` : ''}`
                  : undefined
              }
              caseNumber={pkg.caseNumber}
              busy={busy}
              drafts={drafts}
              onDraftChange={(id, patch) =>
                setDrafts((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }))
              }
              handoverDate={handoverDate || pkg.handoverDate?.slice(0, 10) || ''}
              handoverLocation={handoverLocation || pkg.handoverLocation || ''}
              receivedByUserId={receivedByUserId || pkg.receivedByUserId || ''}
              remarks={remarks}
              onHandoverDateChange={setHandoverDate}
              onHandoverLocationChange={setHandoverLocation}
              onReceivedByChange={setReceivedByUserId}
              onRemarksChange={setRemarks}
              onAddAsset={async (payload) => {
                await addAsset.mutateAsync(payload);
              }}
              onMarkReturned={async (allocationIds) => {
                await markReturned.mutateAsync(allocationIds);
              }}
              onUploadEvidence={async (files) => {
                await upload.mutateAsync(files);
              }}
              onSaveDraft={async () => {
                await saveDraft.mutateAsync();
              }}
              onSubmit={async () => {
                await submit.mutateAsync();
              }}
              onApprove={async () => {
                await approve.mutateAsync();
              }}
              onReject={async (reason) => {
                await reject.mutateAsync(reason);
              }}
              onResolveException={async (exceptionId, resolution) => {
                await resolveException.mutateAsync({ exceptionId, resolution });
              }}
              onCancel={closeCase}
            />
          </div>
        ) : null
      ) : null}

      <OpsAssetHandoverDrawer
        open={Boolean(drawerCaseId) && !caseId}
        onOpenChange={(open) => {
          if (!open) closeDrawer();
        }}
        packageData={drawerCaseId ? pkg : null}
        loading={Boolean(drawerCaseId) && packageQuery.isLoading}
        errorMessage={
          drawerCaseId && packageQuery.isError ? getErrorMessage(packageQuery.error) : null
        }
        busy={busy}
        decisionStatus={decisionStatus}
        remarks={remarks}
        onDecisionStatusChange={setDecisionStatus}
        onRemarksChange={setRemarks}
        onApprove={async () => {
          await approve.mutateAsync();
        }}
        onReject={async () => {
          if (!remarks.trim()) {
            notify.error(new Error('Rejection reason is required'), 'Could not reject handover');
            return;
          }
          await reject.mutateAsync(remarks.trim());
        }}
        onOpenFullChecklist={() => openFullChecklist()}
      />
    </LifecycleOpsShell>
  );
}
