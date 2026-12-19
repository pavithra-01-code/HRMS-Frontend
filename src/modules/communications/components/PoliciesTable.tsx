import { createColumnHelper } from '@tanstack/react-table';
import { BellRing, Eye, FilePlus2, FileText } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { ProgressCell } from '@/components/common/ProgressCell';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions, type RowAction } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';
import type { Option } from '@/types/common/common.types';

import {
  ACK_STATE_META,
  ACK_STATE_OPTIONS,
  POLICY_CATEGORY_LABELS,
  POLICY_CATEGORY_OPTIONS,
} from '../constants/communications.constants';
import type { Policy } from '../types/communications.types';
import { ackRate, ackState, pendingAcks } from '../utils/communicationStats';

const column = createColumnHelper<Policy>();

const ACK_BAR: Record<ReturnType<typeof ackState>, string> = {
  COMPLETE: 'bg-success',
  ON_TRACK: 'bg-info',
  BEHIND: 'bg-warning',
  INFO_ONLY: 'bg-muted-foreground',
};

interface PoliciesTableProps {
  policies: Policy[];
  onOpen: (policy: Policy) => void;
  onRemind: (policy: Policy) => void;
  onNewVersion: (policy: Policy) => void;
}

export function PoliciesTable({ policies, onOpen, onRemind, onNewVersion }: PoliciesTableProps) {
  const format = useFormatters();
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [category, setCategory] = useState<string>();
  const [status, setStatus] = useState<string>();
  const [owner, setOwner] = useState<string>();

  const ownerOptions: Option[] = [...new Set(policies.map((policy) => policy.owner))]
    .sort()
    .map((value) => ({ value, label: value }));

  const needle = query.trim().toLowerCase();
  const visible = policies.filter(
    (policy) =>
      (!category || policy.category === category) &&
      (!status || ackState(policy) === status) &&
      (!owner || policy.owner === owner) &&
      `${policy.title} ${policy.owner} ${policy.summary}`.toLowerCase().includes(needle),
  );

  const columns = useMemo(
    () => [
      column.accessor('title', {
        header: 'Policy',
        meta: { label: 'Policy' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <div className="flex min-w-52 items-center gap-3 sm:min-w-56">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FileText className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold">{original.title}</p>
              <p className="text-xs text-muted-foreground">
                {POLICY_CATEGORY_LABELS[original.category]} · {original.owner}
              </p>
            </div>
          </div>
        ),
      }),
      column.accessor('version', {
        header: 'Version',
        meta: { label: 'Version', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ row: { original } }) => (
          <div>
            <p className="font-medium tabular-nums">v{original.version}</p>
            <p className="text-xs text-muted-foreground">
              From {format.date(original.effectiveFrom)}
            </p>
          </div>
        ),
      }),
      column.accessor(ackRate, {
        id: 'acknowledgement',
        header: 'Acknowledgement',
        meta: { label: 'Acknowledgement' },
        cell: ({ row: { original } }) => {
          const state = ackState(original);
          if (state === 'INFO_ONLY') {
            return <StatusBadge tone="neutral" label={ACK_STATE_META.INFO_ONLY.label} />;
          }
          return (
            <ProgressCell
              value={ackRate(original)}
              label={`${original.title} acknowledgement`}
              fillClassName={ACK_BAR[state]}
            >
              <span className="whitespace-nowrap tabular-nums">
                {original.acknowledged} of {original.assigned}
              </span>
            </ProgressCell>
          );
        },
      }),
      column.accessor(ackState, {
        id: 'state',
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue, row: { original } }) =>
          getValue() === 'INFO_ONLY' ? (
            <span className="text-muted-foreground">—</span>
          ) : (
            <div className="space-y-0.5">
              <StatusBadge
                tone={ACK_STATE_META[getValue()].tone}
                label={ACK_STATE_META[getValue()].label}
              />
              {pendingAcks(original) > 0 && (
                <p className="text-xs text-muted-foreground">{pendingAcks(original)} pending</p>
              )}
            </div>
          ),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        cell: ({ row: { original } }) => {
          const actions: RowAction[] = [
            { label: 'View', icon: Eye, onSelect: () => onOpen(original) },
            {
              label: 'Publish new version',
              icon: FilePlus2,
              onSelect: () => onNewVersion(original),
              permission: PERMISSIONS.COMMUNICATIONS.MANAGE_POLICIES,
            },
          ];
          if (pendingAcks(original) > 0) {
            actions.splice(1, 0, {
              label: 'Remind pending',
              icon: BellRing,
              onSelect: () => onRemind(original),
              permission: PERMISSIONS.COMMUNICATIONS.MANAGE_POLICIES,
            });
          }
          return <DataTableRowActions label={original.title} actions={actions} />;
        },
      }),
    ],
    [format, onOpen, onRemind, onNewVersion],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(policy) => policy.id}
      onRowClick={onOpen}
      empty={
        <EmptyState
          icon={FileText}
          title="No policies match"
          description="Clear the search or filters to see every policy."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput key={searchKey} onSearch={setQuery} placeholder="Search policies" />}
          filters={
            <FilterPanel
              activeCount={[category, status, owner].filter(Boolean).length}
              onReset={() => {
                setCategory(undefined);
                setStatus(undefined);
                setOwner(undefined);
                setQuery('');
                setSearchKey((key) => key + 1);
              }}
            >
              <FilterSelect
                label="Categories"
                value={category}
                options={POLICY_CATEGORY_OPTIONS}
                onChange={setCategory}
              />
              <FilterSelect
                label="Statuses"
                value={status}
                options={ACK_STATE_OPTIONS}
                onChange={setStatus}
              />
              <FilterSelect
                label="Owners"
                value={owner}
                options={ownerOptions}
                onChange={setOwner}
              />
            </FilterPanel>
          }
        />
      )}
    />
  );
}
