import { createColumnHelper } from '@tanstack/react-table';
import { Archive, Eye, Pencil } from 'lucide-react';
import { useMemo } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { Switch } from '@/components/ui/switch';
import { usePermission } from '@/hooks/auth/usePermission';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';

import {
  DATA_CATEGORY_META,
  PURGE_WINDOW_DAYS,
  RETENTION_ACTION_META,
} from '../constants/privacy.constants';
import type { RetentionPolicy } from '../types/privacy.types';
import { formatRetention } from '../utils/privacyRules';

const column = createColumnHelper<RetentionPolicy>();

interface RetentionPoliciesTableProps {
  policies: RetentionPolicy[];
  onEdit: (policy: RetentionPolicy) => void;
  onToggleHold: (policy: RetentionPolicy) => void;
}

export function RetentionPoliciesTable({
  policies,
  onEdit,
  onToggleHold,
}: RetentionPoliciesTableProps) {
  const format = useFormatters();
  const { can } = usePermission();
  const canManage = can(PERMISSIONS.PRIVACY.MANAGE);

  const columns = useMemo(
    () => [
      column.accessor('category', {
        header: 'Data category',
        meta: { label: 'Data category' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <div className="max-w-72 min-w-52">
            <p className="text-[13px] font-semibold">
              {DATA_CATEGORY_META[original.category].label}
            </p>
            <p className="line-clamp-2 text-xs text-muted-foreground">{original.description}</p>
          </div>
        ),
      }),
      column.accessor('retentionMonths', {
        header: 'Retention',
        meta: { label: 'Retention', cellClassName: 'text-[13px]' },
        cell: ({ row: { original } }) => (
          <div className="min-w-32">
            <p className="font-medium">{formatRetention(original.retentionMonths)}</p>
            <p className="text-xs text-muted-foreground">
              {DATA_CATEGORY_META[original.category].trigger}
            </p>
          </div>
        ),
      }),
      column.accessor('action', {
        header: 'At end',
        meta: { label: 'Action at end' },
        cell: ({ getValue }) => (
          <StatusBadge
            tone={RETENTION_ACTION_META[getValue()].tone}
            label={RETENTION_ACTION_META[getValue()].label}
            dot={false}
          />
        ),
      }),
      column.accessor('legalBasis', {
        header: 'Legal basis',
        meta: { label: 'Legal basis' },
        enableSorting: false,
        cell: ({ getValue }) => (
          <p
            className="line-clamp-2 max-w-64 min-w-44 text-xs text-muted-foreground"
            title={getValue()}
          >
            {getValue()}
          </p>
        ),
      }),
      column.accessor('dueForPurge', {
        header: `Due in ${PURGE_WINDOW_DAYS} days`,
        meta: { label: `Due for purge in ${PURGE_WINDOW_DAYS} days`, cellClassName: 'text-[13px]' },
        cell: ({ row: { original } }) =>
          original.legalHold ? (
            <div>
              <p className="font-medium text-muted-foreground tabular-nums">Paused</p>
              <p className="text-xs text-muted-foreground">
                {format.number(original.heldFromPurge)} held back
              </p>
            </div>
          ) : (
            <div>
              <p className="font-semibold tabular-nums">{format.number(original.dueForPurge)}</p>
              <p className="text-xs text-muted-foreground">
                of {format.number(original.totalRecords)} records
              </p>
            </div>
          ),
      }),
      column.accessor('legalHold', {
        header: 'Legal hold',
        meta: { label: 'Legal hold' },
        cell: ({ row: { original } }) => (
          <div className="flex items-center gap-2" onClick={(event) => event.stopPropagation()}>
            <Switch
              checked={original.legalHold}
              disabled={!canManage}
              onCheckedChange={() => onToggleHold(original)}
              aria-label={`Legal hold on ${DATA_CATEGORY_META[original.category].label}`}
            />
            {original.legalHold && <StatusBadge tone="warning" label="On hold" />}
          </div>
        ),
      }),
      column.display({
        id: 'actions',
        meta: { label: 'Actions', headerClassName: 'w-12' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <DataTableRowActions
            label={DATA_CATEGORY_META[original.category].label}
            actions={[
              {
                label: 'View',
                icon: Eye,
                onSelect: () => onEdit(original),
                permission: PERMISSIONS.PRIVACY.MANAGE,
              },
              {
                label: 'Edit',
                icon: Pencil,
                onSelect: () => onEdit(original),
                permission: PERMISSIONS.PRIVACY.MANAGE,
              },
            ]}
          />
        ),
      }),
    ],
    [canManage, format, onEdit, onToggleHold],
  );

  return (
    <DataTable
      columns={columns}
      data={policies}
      getRowId={(policy) => policy.id}
      onRowClick={canManage ? onEdit : undefined}
      empty={<EmptyState icon={Archive} title="No retention policies" />}
    />
  );
}
