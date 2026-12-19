import { createColumnHelper } from '@tanstack/react-table';
import { DoorOpen } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageTransition } from '@/components/motion/PageTransition';
import { DataTable } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { ManagerApprovalDetailPane } from '@/modules/offboarding/components/manager-approval/ManagerApprovalDetailPane';
import { formatDay, prettyRequestStatus } from '@/roles/common/hrms/statusLabel';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  resignationApprovalsApi,
  teamApprovalKeys,
  type ResignationApprovalRow,
} from '@/services/hrms/teamApprovals';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

type StatusTab = 'pending' | 'approved' | 'rejected' | 'all';

const column = createColumnHelper<ResignationApprovalRow>();

function requestTone(status: string): StatusTone {
  const label = prettyRequestStatus(status);
  if (label === 'Approved' || label === 'Verified') return 'success';
  if (label === 'Rejected') return 'danger';
  return 'warning';
}

function canDecide(row: ResignationApprovalRow) {
  return row.canManagerDecide || row.canDeptHeadDecide || row.canHrDecide;
}

type Props = {
  title?: string;
  description?: string;
};

/** Offboarding Approvals — compact glass drawer on employee name click (Manager / TL / HR). */
export default function ResignationApprovalsPage({
  title = 'Manager Approval – Offboarding',
  description = "Review and approve your team member's offboarding requests and clearance tasks.",
}: Props = {}) {
  usePageTitle(title);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<StatusTab>('pending');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [checked, setChecked] = useState<Set<string>>(new Set());

  const list = useQuery({
    queryKey: teamApprovalKeys.resignation({ status: tab, search: query }),
    queryFn: () =>
      resignationApprovalsApi.list({
        status: tab,
        searchTerm: query.trim() || undefined,
      }),
  });

  const rows = list.data?.items ?? [];
  const selected = rows.find((row) => row.id === selectedId) ?? null;

  useEffect(() => {
    setChecked(new Set());
  }, [tab]);

  useEffect(() => {
    if (drawerOpen && selectedId && !rows.some((row) => row.id === selectedId)) {
      setDrawerOpen(false);
      setSelectedId(null);
    }
  }, [rows, selectedId, drawerOpen]);

  const openDrawer = (id: string) => {
    setSelectedId(id);
    setDrawerOpen(true);
  };

  const mutation = useMutation({
    mutationFn: async ({
      row,
      approve,
      remarks,
    }: {
      row: ResignationApprovalRow;
      approve: boolean;
      remarks?: string;
    }) => {
      const note = remarks?.trim();
      if (!approve && !note) throw new Error('Remarks are required to reject.');
      if (row.canHrDecide) {
        if (approve) await resignationApprovalsApi.hrApprove(row.id, note);
        else await resignationApprovalsApi.hrReject(row.id, note!);
        return;
      }
      if (row.canDeptHeadDecide) {
        if (approve) await resignationApprovalsApi.deptHeadApprove(row.id, note);
        else await resignationApprovalsApi.deptHeadReject(row.id, note!);
        return;
      }
      if (approve) await resignationApprovalsApi.managerApprove(row.id, note);
      else await resignationApprovalsApi.managerReject(row.id, note!);
    },
    onSuccess: async (_, { approve }) => {
      notify.success(approve ? 'Request approved' : 'Request rejected');
      setChecked(new Set());
      setDrawerOpen(false);
      setSelectedId(null);
      await queryClient.invalidateQueries({ queryKey: ['team-resignation-approvals'] });
    },
    onError: (error) => notify.error(error, 'Could not record the decision'),
  });

  const bulkMutation = useMutation({
    mutationFn: async ({ approve, remarks }: { approve: boolean; remarks?: string }) => {
      const targets = rows.filter((row) => checked.has(row.id) && canDecide(row));
      if (targets.length === 0) throw new Error('Select at least one actionable request.');
      if (!approve && !remarks?.trim()) throw new Error('Remarks are required to reject.');
      for (const row of targets) {
        const note = remarks?.trim();
        if (row.canHrDecide) {
          if (approve) await resignationApprovalsApi.hrApprove(row.id, note);
          else await resignationApprovalsApi.hrReject(row.id, note!);
        } else if (row.canDeptHeadDecide) {
          if (approve) await resignationApprovalsApi.deptHeadApprove(row.id, note);
          else await resignationApprovalsApi.deptHeadReject(row.id, note!);
        } else if (approve) {
          await resignationApprovalsApi.managerApprove(row.id, note);
        } else {
          await resignationApprovalsApi.managerReject(row.id, note!);
        }
      }
      return targets.length;
    },
    onSuccess: async (count, { approve }) => {
      notify.success(approve ? `Approved ${count} request(s)` : `Rejected ${count} request(s)`);
      setChecked(new Set());
      await queryClient.invalidateQueries({ queryKey: ['team-resignation-approvals'] });
    },
    onError: (error) => notify.error(error, 'Bulk action failed'),
  });

  const toggleChecked = (id: string, next: boolean) => {
    setChecked((prev) => {
      const copy = new Set(prev);
      if (next) copy.add(id);
      else copy.delete(id);
      return copy;
    });
  };

  const allSelectable = rows.filter(canDecide);
  const allChecked =
    allSelectable.length > 0 && allSelectable.every((row) => checked.has(row.id));

  const columns = useMemo(
    () => [
      column.display({
        id: 'select',
        header: () => (
          <Checkbox
            checked={allChecked}
            onCheckedChange={(value) => {
              if (value) setChecked(new Set(allSelectable.map((row) => row.id)));
              else setChecked(new Set());
            }}
            aria-label="Select all actionable"
          />
        ),
        cell: ({ row }) => (
          <div onClick={(event) => event.stopPropagation()}>
            <Checkbox
              checked={checked.has(row.original.id)}
              disabled={!canDecide(row.original)}
              onCheckedChange={(value) => toggleChecked(row.original.id, Boolean(value))}
              aria-label={`Select ${row.original.employeeName}`}
            />
          </div>
        ),
        meta: { headerClassName: 'w-10', cellClassName: 'w-10' },
      }),
      column.accessor('employeeName', {
        header: 'Employee',
        cell: ({ row }) => (
          <button
            type="button"
            className="group flex min-w-0 items-center gap-2.5 text-left"
            onClick={(event) => {
              event.stopPropagation();
              openDrawer(row.original.id);
            }}
          >
            <PersonAvatar
              name={row.original.employeeName}
              size="sm"
              previewable={false}
              className="size-8 ring-1 ring-primary/30 [&_[data-slot=avatar-fallback]]:bg-primary/20 [&_[data-slot=avatar-fallback]]:font-semibold [&_[data-slot=avatar-fallback]]:text-primary"
            />
            <span className="min-w-0">
              <span className="block truncate font-medium text-foreground group-hover:text-primary">
                {row.original.employeeName}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {row.original.employeeCode}
              </span>
            </span>
          </button>
        ),
      }),
      column.display({
        id: 'deptRole',
        header: 'Department / Role',
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {[row.original.departmentName, row.original.designationName].filter(Boolean).join(' · ') ||
              '—'}
          </span>
        ),
      }),
      column.accessor('lastWorkingDate', {
        header: 'Last working date',
        cell: ({ getValue }) => formatDay(getValue()),
      }),
      column.accessor('requestedOn', {
        header: 'Requested on',
        cell: ({ getValue }) => formatDay(String(getValue()).slice(0, 10)),
      }),
      column.accessor('status', {
        header: 'Status',
        cell: ({ getValue }) => (
          <StatusBadge label={prettyRequestStatus(getValue())} tone={requestTone(getValue())} />
        ),
      }),
    ],
    [allChecked, allSelectable, checked],
  );

  const pending = list.data?.pending ?? 0;
  const approved = list.data?.approved ?? 0;
  const rejected = list.data?.rejected ?? 0;
  const total = list.data?.total ?? 0;
  const selectedCount = checked.size;
  const busy = mutation.isPending || bulkMutation.isPending;

  return (
    <PageTransition className="space-y-4">
      <PageHeader title={title} description={description} />
      <Tabs value={tab} onValueChange={(value) => setTab(value as StatusTab)}>
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="pending">Pending approval ({pending})</TabsTrigger>
          <TabsTrigger value="approved">Approved ({approved})</TabsTrigger>
          <TabsTrigger value="rejected">Rejected ({rejected})</TabsTrigger>
          <TabsTrigger value="all">All requests ({total})</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput onSearch={setQuery} placeholder="Search employee or case" />
      </div>

      {list.isLoading ? <LoadingState variant="rows" /> : null}
      {list.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(list.error)}
        </p>
      ) : null}

      <div className="space-y-3">
        <DataTable
          columns={columns}
          data={rows}
          getRowId={(row) => row.id}
          onRowClick={(row) => openDrawer(row.id)}
          rowClassName={(row) =>
            cn(selectedId === row.id && drawerOpen && 'bg-primary/5 ring-1 ring-inset ring-primary/30')
          }
          empty={
            <EmptyState
              icon={DoorOpen}
              title="No offboarding requests"
              description="Nothing in this tab for your approval scope."
            />
          }
        />

        {selectedCount > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-4 py-3 text-sm">
            <span>
              {selectedCount} of {rows.length} selected
            </span>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={busy}
                onClick={() => {
                  const remarks = window.prompt('Rejection remarks (required)')?.trim();
                  if (!remarks) {
                    notify.warning('Remarks are required to reject');
                    return;
                  }
                  bulkMutation.mutate({ approve: false, remarks });
                }}
              >
                Reject
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={busy}
                onClick={() => bulkMutation.mutate({ approve: true })}
              >
                Approve request
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      <ManagerApprovalDetailPane
        open={drawerOpen && Boolean(selected)}
        row={selected}
        busy={busy}
        onOpenChange={(open) => {
          setDrawerOpen(open);
          if (!open) setSelectedId(null);
        }}
        onDecide={(approve, remarks) => {
          if (!selected) return;
          mutation.mutate({ row: selected, approve, remarks });
        }}
      />
    </PageTransition>
  );
}
