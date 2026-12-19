import { createColumnHelper } from '@tanstack/react-table';
import { Check, CheckCircle2, Clock3, TriangleAlert, X } from 'lucide-react';
import { useMemo, useState } from 'react';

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
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ApprovalRejectDialog } from '@/modules/approvals/components/ApprovalRejectDialog';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import {
  useTeamQueueDecision,
  useTeamQueues,
  type QueueKind,
  type QueueRow,
} from '@/roles/common/hrms/teamQueue';
import type { Option } from '@/types/common/common.types';

import { SuperAdminScreen } from '../components/SuperAdminScreen';
import { SuperAdminStat } from '../components/SuperAdminStat';

const KIND_TONE: Record<QueueKind, StatusTone> = {
  Leave: 'warning',
  Attendance: 'info',
  Resignation: 'danger',
  Loan: 'success',
};

const TYPE_OPTIONS: Option[] = [
  { value: 'Leave', label: 'Leave' },
  { value: 'Attendance', label: 'Attendance' },
  { value: 'Resignation', label: 'Resignation' },
  { value: 'Loan', label: 'Loan & Advance' },
];

const column = createColumnHelper<QueueRow>();

export default function Approvals() {
  const queue = useTeamQueues();
  const decide = useTeamQueueDecision();
  const [kind, setKind] = useState<string>();
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [rejecting, setRejecting] = useState<QueueRow | null>(null);

  const visible = useMemo(
    () =>
      queue.rows.filter((row) => {
        if (kind && row.kind !== kind) return false;
        const haystack = `${row.id} ${row.who} ${row.code} ${row.detail} ${row.kind}`.toLowerCase();
        return haystack.includes(query.trim().toLowerCase());
      }),
    [queue.rows, kind, query],
  );
  const pending = queue.rows.filter((row) => row.status === 'Pending');

  const columns = useMemo(
    () => [
      column.accessor('who', {
        header: 'Employee',
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2">
            <PersonAvatar name={row.original.who} size="sm" />
            <span className="min-w-0">
              <span className="block truncate font-medium">{row.original.who}</span>
              <span className="block truncate text-xs text-muted-foreground">{row.original.code}</span>
            </span>
            <StatusBadge label={row.original.kind} tone={KIND_TONE[row.original.kind]} />
          </span>
        ),
      }),
      column.accessor('detail', {
        header: 'Detail',
        meta: { cellClassName: 'max-w-xs truncate text-muted-foreground', gridStacked: true },
      }),
      column.accessor('status', {
        header: 'Status',
        cell: ({ getValue }) => <StatusBadge label={getValue()} />,
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { headerClassName: 'text-right', label: 'Actions' },
        cell: ({ row }) =>
          row.original.canApprove ? (
            <div className="flex justify-end gap-1.5">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="outline"
                    aria-label={`Approve ${row.original.who}`}
                    className="border-success/30 bg-success/10 text-success hover:bg-success/20 hover:text-success"
                    onClick={() => decide.mutate({ row: row.original, approve: true })}
                  >
                    <Check />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Approve</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="outline"
                    aria-label={`Reject ${row.original.who}`}
                    className="border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20 hover:text-destructive"
                    onClick={() => setRejecting(row.original)}
                  >
                    <X />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Reject</TooltipContent>
              </Tooltip>
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">No action</span>
          ),
      }),
    ],
    [decide],
  );

  return (
    <SuperAdminScreen
      title="Approvals"
      description="Leave, attendance regularizations and resignations waiting on the team."
    >
      {queue.loading ? <LoadingState variant="rows" /> : null}
      {queue.error ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">{queue.error}</p>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-3">
        <SuperAdminStat label="Open" value={String(pending.length)} footnote="Pending decisions" icon={Clock3} />
        <SuperAdminStat
          label="Leave"
          value={String(queue.rows.filter((row) => row.kind === 'Leave' && row.status === 'Pending').length)}
          footnote="Team leave queue"
          icon={TriangleAlert}
          tone="warning"
        />
        <SuperAdminStat
          label="Total loaded"
          value={String(queue.rows.length)}
          footnote="All statuses"
          icon={CheckCircle2}
          tone="success"
        />
      </div>
      <DataTable
        columns={columns}
        data={visible}
        getRowId={(row) => `${row.kind}-${row.id}`}
        empty={<EmptyState title="No requests match these filters." description="Try another type or search." />}
        toolbar={(table) => (
          <DataTableToolbar
            table={table}
            search={<SearchInput key={searchKey} onSearch={setQuery} placeholder="Search requests" />}
            filters={
              <FilterPanel
                activeCount={Number(Boolean(kind))}
                onReset={() => {
                  setKind(undefined);
                  setQuery('');
                  setSearchKey((key) => key + 1);
                }}
              >
                <FilterSelect label="Types" value={kind} options={TYPE_OPTIONS} onChange={setKind} />
              </FilterPanel>
            }
          />
        )}
      />

      <ApprovalRejectDialog
        open={rejecting !== null}
        onOpenChange={(open) => !open && setRejecting(null)}
        description={
          rejecting ? `${rejecting.who} will be told that this ${rejecting.kind.toLowerCase()} request was rejected.` : undefined
        }
        onConfirm={async (reason) => {
          if (!rejecting) return;
          await decide.mutateAsync({ row: rejecting, approve: false, remarks: reason });
          setRejecting(null);
        }}
      />
    </SuperAdminScreen>
  );
}
