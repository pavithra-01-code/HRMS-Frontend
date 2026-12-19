import { createColumnHelper } from '@tanstack/react-table';
import { CalendarDays, CircleCheck, CircleX, Clock3, Download, List } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { DecisionDialog } from '@/roles/common/hrms/DecisionDialog';
import { formatDay, prettyRequestStatus } from '@/roles/common/hrms/statusLabel';
import { exportTable } from '@/roles/common/demoExport';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { leaveApprovalsApi, teamApprovalKeys, type LeaveApprovalRow } from '@/services/hrms/teamApprovals';
import { notify } from '@/services/notification/toast.service';
import type { Option } from '@/types/common/common.types';

import { TeamLeadScreen } from '../components/TeamLeadScreen';
import { TeamLeadStat } from '../components/TeamLeadStat';

type RequestStatus = 'Pending' | 'Approved' | 'Rejected';

const TONE: Record<RequestStatus, StatusTone> = {
  Pending: 'warning',
  Approved: 'success',
  Rejected: 'danger',
};

const column = createColumnHelper<LeaveApprovalRow>();

export default function LeaveAndWfhApprovals() {
  const queryClient = useQueryClient();
  const board = useQuery({
    queryKey: teamApprovalKeys.leave({}),
    queryFn: () => leaveApprovalsApi.board({}),
  });
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [status, setStatus] = useState<string>();
  const [openId, setOpenId] = useState<string | null>(null);
  const [decision, setDecision] = useState<{ mode: 'approve' | 'reject'; row: LeaveApprovalRow } | null>(
    null,
  );

  const rows = board.data?.items ?? [];
  const channelRows = rows;
  const viewing = rows.find((row) => row.id === openId);

  const mutation = useMutation({
    mutationFn: async ({
      id,
      approve,
      remarks,
    }: {
      id: string;
      approve: boolean;
      remarks?: string;
    }) => {
      if (approve) await leaveApprovalsApi.approve(id, remarks);
      else await leaveApprovalsApi.reject(id, remarks || 'Rejected');
    },
    onSuccess: async (_, { approve }) => {
      notify.success(approve ? 'Request approved' : 'Request rejected');
      setOpenId(null);
      setDecision(null);
      await queryClient.invalidateQueries({ queryKey: ['team-leave-approvals'] });
    },
    onError: (error) => notify.error(error, 'Could not record the decision'),
  });

  const statusOf = (row: LeaveApprovalRow) => prettyRequestStatus(row.status) as RequestStatus;
  const pending = channelRows.filter((row) => statusOf(row) === 'Pending').length;
  const statusOptions: Option[] = (['Pending', 'Approved', 'Rejected'] as const).map((value) => ({
    value,
    label: `${value} (${channelRows.filter((row) => statusOf(row) === value).length})`,
  }));

  const needle = query.trim().toLowerCase();
  const visible = channelRows.filter(
    (row) =>
      (!status || statusOf(row) === status) &&
      `${row.employeeName} ${row.employeeCode} ${row.leaveTypeName} ${row.department} ${row.reason}`
        .toLowerCase()
        .includes(needle),
  );

  const columns = useMemo(
    () => [
      column.accessor('employeeName', {
        header: 'Employee',
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            <PersonAvatar name={row.original.employeeName} size="sm" />
            <span className="min-w-0">
              <span className="block truncate font-medium">{row.original.employeeName}</span>
              <span className="block truncate text-xs text-muted-foreground">{row.original.employeeCode}</span>
            </span>
          </span>
        ),
      }),
      column.accessor('department', { header: 'Team' }),
      column.accessor('leaveTypeName', {
        header: 'Leave type',
        cell: ({ row }) => (
          <span className="block max-w-56 text-[13px]">
            <span className="block whitespace-nowrap">{row.original.leaveTypeName}</span>
            <span className="block truncate text-xs text-muted-foreground">{row.original.reason}</span>
          </span>
        ),
      }),
      column.accessor('startDate', {
        header: 'From',
        cell: ({ getValue }) => formatDay(getValue()),
      }),
      column.accessor('endDate', {
        header: 'To',
        cell: ({ getValue }) => formatDay(getValue()),
      }),
      column.accessor('totalDays', { header: 'Days' }),
      column.accessor((row) => statusOf(row), {
        id: 'status',
        header: 'Status',
        cell: ({ getValue }) => <StatusBadge label={getValue()} tone={TONE[getValue()]} />,
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { headerClassName: 'text-right', cellClassName: 'text-right' },
        cell: ({ row }) =>
          row.original.canApprove && statusOf(row.original) === 'Pending' ? (
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <Button variant="outline" size="sm" onClick={() => setOpenId(row.original.id)}>
                View
              </Button>
              <Button size="sm" onClick={() => setDecision({ mode: 'approve', row: row.original })}>
                Approve
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDecision({ mode: 'reject', row: row.original })}
              >
                Reject
              </Button>
            </span>
          ) : (
            <Button variant="outline" size="sm" onClick={() => setOpenId(row.original.id)}>
              View
            </Button>
          ),
      }),
    ],
    [mutation],
  );

  return (
    <TeamLeadScreen
      title="Leave Approvals"
      description="Review and act on leave requests from your team."
      actions={
        <Button
          variant="outline"
          onClick={() =>
            exportTable(
              'leave-wfh-requests.csv',
              channelRows,
              [
                { header: 'Employee', value: (row) => row.employeeName },
                { header: 'Type', value: (row) => row.leaveTypeName },
                { header: 'From', value: (row) => row.startDate },
                { header: 'To', value: (row) => row.endDate },
                { header: 'Days', value: (row) => row.totalDays },
                { header: 'Status', value: (row) => row.status },
              ],
              'Leave requests exported',
            )
          }
        >
          <Download aria-hidden /> Export
        </Button>
      }
    >
      {board.isLoading ? <LoadingState variant="rows" /> : null}
      {board.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(board.error)}
        </p>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <TeamLeadStat label="Approved" value={String(board.data?.approved ?? channelRows.filter((row) => statusOf(row) === 'Approved').length)} footnote="Board" icon={CircleCheck} tone="success" />
        <TeamLeadStat label="Pending" value={String(board.data?.pending ?? pending)} footnote="Needs review" icon={Clock3} tone="warning" />
        <TeamLeadStat label="Rejected" value={String(board.data?.rejected ?? channelRows.filter((row) => statusOf(row) === 'Rejected').length)} footnote="Board" icon={CircleX} tone="danger" />
        <TeamLeadStat label="Total" value={String(board.data?.total ?? channelRows.length)} footnote="All requests" icon={List} />
      </div>
      <DataTable
        columns={columns}
        data={visible}
        getRowId={(row) => row.id}
        onRowClick={(row) => setOpenId(row.id)}
        empty={<EmptyState icon={CalendarDays} title="No requests match" description="Try another type, status or search." />}
        toolbar={(table) => (
          <DataTableToolbar
            table={table}
            search={<SearchInput key={searchKey} onSearch={setQuery} placeholder="Search employee, leave type" />}
            filters={
              <FilterPanel
                activeCount={Number(Boolean(status))}
                onReset={() => {
                  setStatus(undefined);
                  setQuery('');
                  setSearchKey((key) => key + 1);
                }}
              >
                <FilterSelect label="Statuses" value={status} options={statusOptions} onChange={setStatus} />
              </FilterPanel>
            }
          />
        )}
      />
      <Dialog open={viewing !== undefined} onOpenChange={(open) => !open && setOpenId(null)}>
        <DialogContent>
          {viewing ? (
            <>
              <DialogHeader>
                <DialogTitle>
                  {viewing.employeeName} · {viewing.leaveTypeName}
                </DialogTitle>
                <DialogDescription>
                  {formatDay(viewing.startDate)} to {formatDay(viewing.endDate)} · {viewing.totalDays} day(s). {viewing.reason}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                {viewing.canApprove && statusOf(viewing) === 'Pending' ? (
                  <>
                    <Button variant="outline" onClick={() => setDecision({ mode: 'reject', row: viewing })}>
                      Reject
                    </Button>
                    <Button onClick={() => setDecision({ mode: 'approve', row: viewing })}>Approve</Button>
                  </>
                ) : (
                  <Button variant="outline" onClick={() => setOpenId(null)}>
                    Close
                  </Button>
                )}
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
      <DecisionDialog
        open={decision !== null}
        title={decision?.mode === 'reject' ? 'Reject leave request' : 'Approve leave request'}
        description={
          decision
            ? `${decision.row.employeeName} · ${decision.row.leaveTypeName} · ${formatDay(decision.row.startDate)} – ${formatDay(decision.row.endDate)}`
            : undefined
        }
        confirmLabel={decision?.mode === 'reject' ? 'Reject' : 'Approve'}
        tone={decision?.mode === 'reject' ? 'danger' : 'success'}
        requireRemarks={decision?.mode === 'reject'}
        busy={mutation.isPending}
        onClose={() => setDecision(null)}
        onSubmit={(remarks) => {
          if (!decision) return;
          mutation.mutate({
            id: decision.row.id,
            approve: decision.mode === 'approve',
            remarks,
          });
        }}
      />
    </TeamLeadScreen>
  );
}
