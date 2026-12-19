import { createColumnHelper } from '@tanstack/react-table';
import { CheckCheck, MessageSquareWarning } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { PersonCell } from '@/components/common/PersonCell';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';

import {
  AI_FEATURE_META,
  AI_FEATURE_OPTIONS,
  FLAG_REASON_META,
  FLAG_STATUS_META,
  FLAG_STATUS_OPTIONS,
} from '../constants/aiPolicies.constants';
import type { FlaggedConversation } from '../types/aiPolicies.types';

const column = createColumnHelper<FlaggedConversation>();

const byOpenThenNewest = (a: FlaggedConversation, b: FlaggedConversation) =>
  Number(a.status === 'REVIEWED') - Number(b.status === 'REVIEWED') ||
  b.flaggedAt.localeCompare(a.flaggedAt);

interface FlaggedConversationsTableProps {
  flags: FlaggedConversation[];
  onReview: (flag: FlaggedConversation) => void;
}

export function FlaggedConversationsTable({ flags, onReview }: FlaggedConversationsTableProps) {
  const format = useFormatters();
  const [status, setStatus] = useState<string>();
  const [feature, setFeature] = useState<string>();

  const visible = useMemo(
    () =>
      flags
        .filter(
          (flag) => (!status || flag.status === status) && (!feature || flag.feature === feature),
        )
        .sort(byOpenThenNewest),
    [flags, status, feature],
  );

  const columns = useMemo(
    () => [
      column.accessor((flag) => flag.user.fullName, {
        id: 'user',
        header: 'User',
        meta: { label: 'User' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <PersonCell
            className="min-w-44"
            name={original.user.fullName}
            avatarUrl={original.user.avatarUrl}
            subtitle={original.user.code}
            size="sm"
          />
        ),
      }),
      column.accessor('feature', {
        header: 'Feature',
        meta: { label: 'Feature', cellClassName: 'text-[13px] whitespace-nowrap' },
        cell: ({ getValue }) => AI_FEATURE_META[getValue()].label,
      }),
      column.accessor('reason', {
        header: 'Reason flagged',
        meta: { label: 'Reason flagged' },
        cell: ({ row: { original } }) => (
          <div className="max-w-96 min-w-60 space-y-1">
            <StatusBadge
              tone={FLAG_REASON_META[original.reason].tone}
              label={FLAG_REASON_META[original.reason].label}
              dot={false}
            />
            <p className="line-clamp-2 text-xs text-muted-foreground">{original.excerpt}</p>
          </div>
        ),
      }),
      column.accessor('flaggedAt', {
        header: 'Date',
        meta: { label: 'Date', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ getValue }) => format.dateTime(getValue()),
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ row: { original } }) => (
          <div className="space-y-0.5">
            <StatusBadge
              tone={FLAG_STATUS_META[original.status].tone}
              label={FLAG_STATUS_META[original.status].label}
            />
            {original.reviewedBy && (
              <p className="text-xs whitespace-nowrap text-muted-foreground">
                by {original.reviewedBy}
              </p>
            )}
          </div>
        ),
      }),
      column.display({
        id: 'actions',
        meta: { label: 'Actions', headerClassName: 'w-12' },
        enableHiding: false,
        cell: ({ row: { original } }) =>
          original.status === 'OPEN' && (
            <DataTableRowActions
              label={`conversation from ${original.user.fullName}`}
              actions={[
                {
                  label: 'Mark reviewed',
                  icon: CheckCheck,
                  onSelect: () => onReview(original),
                  permission: PERMISSIONS.AI.MANAGE_POLICIES,
                },
              ]}
            />
          ),
      }),
    ],
    [format, onReview],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(flag) => flag.id}
      pageSizeOptions={[5, 10, 20]}
      empty={
        <EmptyState
          icon={MessageSquareWarning}
          title="No flagged conversations"
          description="Nothing matches these filters."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          filters={
            <>
              <FilterSelect
                label="Statuses"
                value={status}
                options={FLAG_STATUS_OPTIONS}
                onChange={setStatus}
              />
              <FilterSelect
                label="Features"
                value={feature}
                options={AI_FEATURE_OPTIONS}
                onChange={setFeature}
              />
            </>
          }
        />
      )}
    />
  );
}
