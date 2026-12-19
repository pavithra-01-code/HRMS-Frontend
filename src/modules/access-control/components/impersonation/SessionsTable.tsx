import { createColumnHelper } from '@tanstack/react-table';
import { History, Square } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { PersonCell } from '@/components/common/PersonCell';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';

import {
  SESSION_STATUS_META,
  SESSION_STATUS_OPTIONS,
} from '../../constants/impersonation.constants';
import type { ImpersonationSession } from '../../types/impersonation.types';
import { formatDuration, sessionMinutes, sessionStatus } from '../../utils/impersonation';

const column = createColumnHelper<ImpersonationSession>();

interface SessionsTableProps {
  sessions: ImpersonationSession[];
  now: Date;
  onEnd: (session: ImpersonationSession) => void;
}

export function SessionsTable({ sessions, now, onEnd }: SessionsTableProps) {
  const format = useFormatters();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>();

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return sessions.filter(
      (session) =>
        (!status || sessionStatus(session, now) === status) &&
        (!needle ||
          [session.adminName, session.target.fullName, session.reason, session.ticketRef ?? '']
            .join(' ')
            .toLowerCase()
            .includes(needle)),
    );
  }, [sessions, search, status, now]);

  const columns = useMemo(
    () => [
      column.accessor('adminName', {
        header: 'Admin',
        meta: { label: 'Admin' },
        cell: ({ row: { original } }) => (
          <PersonCell
            name={original.adminName}
            avatarUrl={original.adminAvatarUrl}
            size="sm"
            className="min-w-40"
          />
        ),
      }),
      column.accessor((session) => session.target.fullName, {
        id: 'target',
        header: 'Viewed as',
        meta: { label: 'Viewed as' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <PersonCell
            name={original.target.fullName}
            avatarUrl={original.target.avatarUrl}
            subtitle={original.target.roleName}
            size="sm"
            className="min-w-40"
          />
        ),
      }),
      column.accessor('reason', {
        header: 'Reason',
        meta: { label: 'Reason' },
        cell: ({ row: { original } }) => (
          <div className="max-w-80 min-w-56">
            <p className="line-clamp-2 text-[13px]" title={original.reason}>
              {original.reason}
            </p>
            {original.ticketRef && (
              <p className="font-mono text-xs text-muted-foreground">{original.ticketRef}</p>
            )}
          </div>
        ),
      }),
      column.accessor('startedAt', {
        header: 'Started',
        meta: { label: 'Started', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ getValue }) => format.dateTime(getValue()),
      }),
      column.accessor((session) => sessionMinutes(session, now), {
        id: 'duration',
        header: 'Duration',
        meta: { label: 'Duration', cellClassName: 'whitespace-nowrap text-[13px] tabular-nums' },
        cell: ({ getValue, row: { original } }) => (
          <span>
            {formatDuration(getValue())}
            <span className="text-muted-foreground"> / {original.durationMinutes}m</span>
          </span>
        ),
      }),
      column.accessor((session) => sessionStatus(session, now), {
        id: 'status',
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge
            tone={SESSION_STATUS_META[getValue()].tone}
            label={SESSION_STATUS_META[getValue()].label}
          />
        ),
      }),
      column.accessor('actionsCount', {
        header: 'Actions',
        meta: {
          label: 'Actions recorded',
          cellClassName: 'text-[13px] tabular-nums',
        },
        cell: ({ getValue }) => format.number(getValue()),
      }),
      column.display({
        id: 'actions',
        meta: { label: 'Row actions', headerClassName: 'w-12' },
        enableHiding: false,
        cell: ({ row: { original } }) =>
          sessionStatus(original, now) === 'ACTIVE' ? (
            <DataTableRowActions
              label={`session as ${original.target.fullName}`}
              actions={[
                {
                  label: 'End session',
                  icon: Square,
                  onSelect: () => onEnd(original),
                  permission: PERMISSIONS.ACCESS.IMPERSONATE,
                  destructive: true,
                },
              ]}
            />
          ) : null,
      }),
    ],
    [format, now, onEnd],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(session) => session.id}
      empty={
        <EmptyState
          icon={History}
          title="No sessions match"
          description="Clear the search or status filter."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput onSearch={setSearch} placeholder="Search admin, user or ticket" />}
          filters={
            <FilterSelect
              label="Statuses"
              value={status}
              options={SESSION_STATUS_OPTIONS}
              onChange={setStatus}
            />
          }
        />
      )}
    />
  );
}
