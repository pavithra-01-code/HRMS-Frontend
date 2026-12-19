import { createColumnHelper } from '@tanstack/react-table';
import { FileSearch } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { PersonCell } from '@/components/common/PersonCell';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { useFormatters } from '@/hooks/ui/useFormatters';

import {
  REQUEST_STATUS_META,
  REQUEST_STATUS_OPTIONS,
  REQUEST_TYPE_META,
  REQUEST_TYPE_OPTIONS,
  REQUESTER_KIND_LABELS,
  SLA_STATE_META,
} from '../constants/privacy.constants';
import type { DataRequest } from '../types/privacy.types';
import { byDeadline, requestSla, slaCountdown } from '../utils/privacyRules';

const column = createColumnHelper<DataRequest>();

interface DataRequestsTableProps {
  requests: DataRequest[];
  onOpen: (request: DataRequest) => void;
}

export function DataRequestsTable({ requests, onOpen }: DataRequestsTableProps) {
  const format = useFormatters();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>();
  const [type, setType] = useState<string>();

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return requests
      .filter(
        (request) =>
          (!status || request.status === status) &&
          (!type || request.type === type) &&
          (!needle ||
            [request.reference, request.requester.fullName, request.requester.email].some((value) =>
              value.toLowerCase().includes(needle),
            )),
      )
      .sort(byDeadline);
  }, [requests, search, status, type]);

  const columns = useMemo(
    () => [
      column.accessor('reference', {
        header: 'Request',
        meta: { label: 'Request' },
        enableHiding: false,
        enableSorting: false,
        cell: ({ row: { original } }) => (
          <div className="min-w-36 space-y-1">
            <p className="font-mono text-xs font-semibold">{original.reference}</p>
            <StatusBadge
              tone={REQUEST_TYPE_META[original.type].tone}
              label={REQUEST_TYPE_META[original.type].label}
              dot={false}
            />
          </div>
        ),
      }),
      column.accessor((request) => request.requester.fullName, {
        id: 'requester',
        header: 'Requester',
        meta: { label: 'Requester' },
        cell: ({ row: { original } }) => (
          <PersonCell
            className="min-w-48"
            name={original.requester.fullName}
            avatarUrl={original.requester.avatarUrl}
            subtitle={`${REQUESTER_KIND_LABELS[original.requester.kind]} · ${original.channel}`}
            size="sm"
          />
        ),
      }),
      column.accessor('receivedOn', {
        header: 'Received',
        meta: { label: 'Received', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ getValue }) => format.date(getValue()),
      }),
      column.accessor('dueOn', {
        header: 'Statutory due date',
        meta: { label: 'Statutory due date', cellClassName: 'whitespace-nowrap' },
        cell: ({ row: { original } }) => {
          const state = requestSla(original);
          return (
            <div className="space-y-1">
              <p className="text-[13px] tabular-nums">{format.date(original.dueOn)}</p>
              <StatusBadge tone={SLA_STATE_META[state].tone} label={slaCountdown(original)} />
            </div>
          );
        },
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge
            tone={REQUEST_STATUS_META[getValue()].tone}
            label={REQUEST_STATUS_META[getValue()].label}
          />
        ),
      }),
    ],
    [format],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(request) => request.id}
      onRowClick={onOpen}
      empty={
        <EmptyState
          icon={FileSearch}
          title="No requests match"
          description="Clear the search or filters."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput onSearch={setSearch} placeholder="Search request, name or email" />}
          filters={
            <>
              <FilterSelect
                label="Statuses"
                value={status}
                options={REQUEST_STATUS_OPTIONS}
                onChange={setStatus}
              />
              <FilterSelect
                label="Types"
                value={type}
                options={REQUEST_TYPE_OPTIONS}
                onChange={setType}
              />
            </>
          }
        />
      )}
    />
  );
}
