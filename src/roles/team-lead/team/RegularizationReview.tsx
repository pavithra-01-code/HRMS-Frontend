import { createColumnHelper } from '@tanstack/react-table';
import { CircleCheck, CircleX, ClipboardCheck, Clock3, Download, Eye, ShieldCheck } from 'lucide-react';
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
import { formatDay, isWfhType, prettyRequestStatus } from '@/roles/common/hrms/statusLabel';
import { exportTable } from '@/roles/common/demoExport';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  attendanceApprovalsApi,
  teamApprovalKeys,
  type AttendanceApprovalRow,
} from '@/services/hrms/teamApprovals';
import { notify } from '@/services/notification/toast.service';
import type { Option } from '@/types/common/common.types';

import { TeamLeadScreen } from '../components/TeamLeadScreen';
import { TeamLeadStat } from '../components/TeamLeadStat';

type RequestStatus = 'Approved' | 'Rejected' | 'Verified' | 'Pending';

const STATUS_TONE: Record<RequestStatus, StatusTone> = {
  Approved: 'success',
  Rejected: 'danger',
  Verified: 'info',
  Pending: 'warning',
};

const ATTENDANCE_TYPES: Option[] = [
  { value: 'MissingPunch', label: 'Missing Punch' },
  { value: 'AttendanceCorrection', label: 'Attendance Correction' },
  { value: 'OnDuty', label: 'On Duty' },
  { value: 'HourlyPermission', label: 'Hourly Permission' },
  { value: 'WorkFromHome', label: 'Work From Home' },
];

const column = createColumnHelper<AttendanceApprovalRow>();

export default function RegularizationReview() {
  const queryClient = useQueryClient();
  const list = useQuery({
    queryKey: teamApprovalKeys.attendance({}),
    queryFn: () => attendanceApprovalsApi.list({}),
  });
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [type, setType] = useState<string>();
  const [status, setStatus] = useState<string>();
  const [openId, setOpenId] = useState<string | null>(null);
  const [decision, setDecision] = useState<{
    mode: 'approve' | 'reject' | 'verify' | 'approve-all' | 'reject-all';
    row?: AttendanceApprovalRow;
  } | null>(null);

  const rows = list.data ?? [];
  const statusOf = (row: AttendanceApprovalRow) => prettyRequestStatus(row.status) as RequestStatus;
  const viewing = rows.find((row) => row.id === openId);

  const mutation = useMutation({
    mutationFn: async ({
      mode,
      id,
      remarks,
      enableWebPunch,
    }: {
      mode: 'approve' | 'reject' | 'verify' | 'approve-all' | 'reject-all';
      id?: string;
      remarks?: string;
      enableWebPunch?: boolean;
    }) => {
      if (mode === 'approve' && id) return attendanceApprovalsApi.approve(id, remarks, enableWebPunch);
      if (mode === 'reject' && id) return attendanceApprovalsApi.reject(id, remarks || 'Rejected');
      if (mode === 'verify' && id) return attendanceApprovalsApi.verify(id, remarks);
      if (mode === 'approve-all') return attendanceApprovalsApi.approveAll({});
      return attendanceApprovalsApi.rejectAll({}, remarks || 'Rejected');
    },
    onSuccess: async (_, { mode }) => {
      notify.success(
        mode === 'reject' || mode === 'reject-all'
          ? 'Request rejected'
          : mode === 'verify'
            ? 'Request verified'
            : 'Request approved',
      );
      setOpenId(null);
      setDecision(null);
      await queryClient.invalidateQueries({ queryKey: ['team-attendance-approvals'] });
    },
    onError: (error) => notify.error(error, 'Could not record the decision'),
  });

  const statusOptions: Option[] = (['Pending', 'Approved', 'Rejected', 'Verified'] as const).map((value) => ({
    value,
    label: `${value} (${rows.filter((row) => statusOf(row) === value).length})`,
  }));
  const typeOptions: Option[] = ATTENDANCE_TYPES;

  const needle = query.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      (!type || row.regularizationType === type || row.typeLabel === type) &&
      (!status || statusOf(row) === status) &&
      `${row.employeeName} ${row.employeeCode} ${row.typeLabel} ${row.reason}`.toLowerCase().includes(needle),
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
      column.accessor((row) => row.typeLabel || row.regularizationType, { id: 'type', header: 'Type' }),
      column.accessor('attendanceDate', {
        header: 'Date',
        cell: ({ row }) =>
          row.original.endDate && row.original.endDate !== row.original.attendanceDate
            ? `${formatDay(row.original.attendanceDate)} → ${formatDay(row.original.endDate)}`
            : formatDay(row.original.attendanceDate),
      }),
      column.accessor((row) => row.windows.map((item) => `${item.checkIn}–${item.checkOut}`).join(', ') || '—', {
        id: 'windows',
        header: 'Windows',
      }),
      column.accessor('reason', { header: 'Reason' }),
      column.accessor((row) => statusOf(row), {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <span className="block">
            <StatusBadge label={statusOf(row.original)} tone={STATUS_TONE[statusOf(row.original)]} />
            {isWfhType(`${row.original.typeLabel} ${row.original.regularizationType}`) &&
            (statusOf(row.original) === 'Approved' || statusOf(row.original) === 'Verified') ? (
              <span className="mt-1 block text-xs text-muted-foreground">
                Web punch: {row.original.allowWebPunch ? 'Enabled' : 'Not enabled'}
              </span>
            ) : null}
          </span>
        ),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { headerClassName: 'text-right', cellClassName: 'text-right' },
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-0.5 whitespace-nowrap">
            <Button variant="ghost" size="icon-sm" aria-label={`View ${row.original.employeeName}`} onClick={() => setOpenId(row.original.id)}>
              <Eye />
            </Button>
            {row.original.canApprove && statusOf(row.original) === 'Pending' ? (
              <>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Approve ${row.original.employeeName}`}
                  onClick={() => setDecision({ mode: 'approve', row: row.original })}
                >
                  <CircleCheck />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Reject ${row.original.employeeName}`}
                  onClick={() => setDecision({ mode: 'reject', row: row.original })}
                >
                  <CircleX />
                </Button>
              </>
            ) : null}
            {row.original.canVerify ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDecision({ mode: 'verify', row: row.original })}
              >
                HR Verify
              </Button>
            ) : null}
          </span>
        ),
      }),
    ],
    [mutation],
  );

  return (
    <TeamLeadScreen
      title="Attendance Approvals"
      description="Review attendance regularization requests raised by your reporting employees."
      actions={
        <>
          {rows.some((row) => row.canApprove && statusOf(row) === 'Pending') ? (
            <>
              <Button type="button" size="sm" onClick={() => setDecision({ mode: 'approve-all' })}>
                Approve all
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setDecision({ mode: 'reject-all' })}
              >
                Reject all
              </Button>
            </>
          ) : null}
        <Button
          variant="outline"
          onClick={() =>
            exportTable(
              'regularization-requests.csv',
              rows,
              [
                { header: 'Employee', value: (row) => row.employeeName },
                { header: 'Type', value: (row) => row.typeLabel || row.regularizationType },
                { header: 'Date', value: (row) => row.attendanceDate },
                { header: 'Reason', value: (row) => row.reason },
                { header: 'Status', value: (row) => row.status },
              ],
              'Requests exported',
            )
          }
        >
          <Download aria-hidden /> Export
        </Button>
        </>
      }
    >
      {list.isLoading ? <LoadingState variant="rows" /> : null}
      {list.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(list.error)}
        </p>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <TeamLeadStat label="Pending" value={String(rows.filter((row) => statusOf(row) === 'Pending').length)} footnote="Awaiting action" icon={Clock3} tone="warning" />
        <TeamLeadStat label="Approved" value={String(rows.filter((row) => statusOf(row) === 'Approved').length)} icon={CircleCheck} tone="success" />
        <TeamLeadStat label="Rejected" value={String(rows.filter((row) => statusOf(row) === 'Rejected').length)} icon={CircleX} tone="danger" />
        <TeamLeadStat label="Verified" value={String(rows.filter((row) => statusOf(row) === 'Verified').length)} icon={ShieldCheck} tone="info" />
      </div>
      <DataTable
        columns={columns}
        data={visible}
        getRowId={(row) => row.id}
        onRowClick={(row) => setOpenId(row.id)}
        empty={<EmptyState icon={ClipboardCheck} title="No requests match" description="Try another type or status." />}
        toolbar={(table) => (
          <DataTableToolbar
            table={table}
            search={<SearchInput key={searchKey} onSearch={setQuery} placeholder="Search employee, reason" />}
            filters={
              <FilterPanel
                activeCount={[type, status].filter(Boolean).length}
                onReset={() => {
                  setType(undefined);
                  setStatus(undefined);
                  setQuery('');
                  setSearchKey((key) => key + 1);
                }}
              >
                <FilterSelect label="Types" value={type} options={typeOptions} onChange={setType} />
                <FilterSelect label="Statuses" value={status} options={statusOptions} onChange={setStatus} />
              </FilterPanel>
            }
          />
        )}
      />
      <Dialog open={Boolean(viewing)} onOpenChange={(open) => !open && setOpenId(null)}>
        <DialogContent>
          {viewing ? (
            <>
              <DialogHeader>
                <DialogTitle>
                  {viewing.employeeName} · {viewing.typeLabel || viewing.regularizationType}
                </DialogTitle>
                <DialogDescription>
                  {formatDay(viewing.attendanceDate)} · {viewing.reason}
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
        title={
          decision?.mode === 'reject' || decision?.mode === 'reject-all'
            ? 'Reject attendance request'
            : decision?.mode === 'verify'
              ? 'Verify attendance request'
              : 'Approve attendance request'
        }
        description={
          decision?.row
            ? `${decision.row.employeeName} · ${decision.row.typeLabel || decision.row.regularizationType}`
            : decision?.mode === 'approve-all' || decision?.mode === 'reject-all'
              ? 'This applies to every pending request you can act on.'
              : undefined
        }
        confirmLabel={
          decision?.mode === 'reject' || decision?.mode === 'reject-all'
            ? 'Reject'
            : decision?.mode === 'verify'
              ? 'Verify'
              : 'Approve'
        }
        tone={decision?.mode === 'reject' || decision?.mode === 'reject-all' ? 'danger' : 'success'}
        requireRemarks={decision?.mode === 'reject' || decision?.mode === 'reject-all'}
        showEnableWebPunch={Boolean(
          decision?.mode === 'approve' &&
            decision.row &&
            isWfhType(`${decision.row.typeLabel} ${decision.row.regularizationType}`),
        )}
        busy={mutation.isPending}
        onClose={() => setDecision(null)}
        onSubmit={(remarks, enableWebPunch) => {
          if (!decision) return;
          mutation.mutate({
            mode: decision.mode,
            id: decision.row?.id,
            remarks,
            enableWebPunch,
          });
        }}
      />
    </TeamLeadScreen>
  );
}
