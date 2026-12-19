import { createColumnHelper, type Table } from '@tanstack/react-table';
import { ShieldAlert } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';

import { PersonCell } from '@/components/common/PersonCell';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableColumnHeader } from '@/components/tables/DataTableColumnHeader';
import type { ServerTableState } from '@/components/tables/useDataTable';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useFormatters } from '@/hooks/ui/useFormatters';
import type { Paginated } from '@/types/api/api.types';

import {
  AUDIT_ACTION_META,
  AUDIT_MODULE_LABELS,
  AUDIT_SEVERITY_META,
} from '../constants/audit.constants';
import type { AuditEvent } from '../types/audit.types';
import { needsReview } from '../utils/auditTrail';

const column = createColumnHelper<AuditEvent>();

interface AuditEventsTableProps {
  page?: Paginated<AuditEvent>;
  tableState: ServerTableState;
  isLoading: boolean;
  isFetching: boolean;
  onOpen: (event: AuditEvent) => void;
  toolbar: (table: Table<AuditEvent>) => ReactNode;
  empty: ReactNode;
}

export function AuditEventsTable({
  page,
  tableState,
  isLoading,
  isFetching,
  onOpen,
  toolbar,
  empty,
}: AuditEventsTableProps) {
  const format = useFormatters();

  const columns = useMemo(
    () => [
      column.accessor('timestamp', {
        header: ({ column: col }) => <DataTableColumnHeader column={col} title="When" />,
        meta: { label: 'When', cellClassName: 'whitespace-nowrap' },
        enableHiding: false,
        cell: ({ getValue }) => (
          <div className="text-[13px] tabular-nums">
            <p className="font-medium">{format.date(getValue())}</p>
            <p className="text-xs text-muted-foreground">
              {format.pattern(getValue(), 'HH:mm:ss')}
            </p>
          </div>
        ),
      }),
      column.accessor((event) => event.actor.name, {
        id: 'actor',
        header: 'Actor',
        meta: { label: 'Actor' },
        enableSorting: false,
        cell: ({ row: { original } }) => (
          <PersonCell
            className="min-w-44"
            name={original.actor.name}
            avatarUrl={original.actor.avatarUrl}
            subtitle={original.actor.role}
            size="sm"
          />
        ),
      }),
      column.accessor('summary', {
        header: 'Event',
        meta: { label: 'Event' },
        enableHiding: false,
        enableSorting: false,
        cell: ({ row: { original } }) => (
          <div className="max-w-80 min-w-56">
            <p className="flex items-center gap-1.5 text-[13px] font-medium">
              <span className="truncate">{original.summary}</span>
              {needsReview(original) && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <ShieldAlert
                      className="size-3.5 shrink-0 text-destructive"
                      aria-label="Awaiting review"
                    />
                  </TooltipTrigger>
                  <TooltipContent>Critical event awaiting review</TooltipContent>
                </Tooltip>
              )}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {AUDIT_MODULE_LABELS[original.module]} · {original.entityLabel}
            </p>
          </div>
        ),
      }),
      column.accessor('action', {
        header: 'Action',
        meta: { label: 'Action' },
        enableSorting: false,
        cell: ({ getValue }) => (
          <StatusBadge
            tone={AUDIT_ACTION_META[getValue()].tone}
            label={AUDIT_ACTION_META[getValue()].label}
            dot={false}
          />
        ),
      }),
      column.accessor('severity', {
        header: ({ column: col }) => <DataTableColumnHeader column={col} title="Severity" />,
        meta: { label: 'Severity' },
        cell: ({ getValue }) => (
          <StatusBadge
            tone={AUDIT_SEVERITY_META[getValue()].tone}
            label={AUDIT_SEVERITY_META[getValue()].label}
          />
        ),
      }),
      column.accessor('ipAddress', {
        header: 'Source',
        meta: { label: 'Source' },
        enableSorting: false,
        cell: ({ row: { original } }) => (
          <div className="min-w-40 text-[13px]">
            <p className="font-mono text-xs">{original.ipAddress}</p>
            <p className="truncate text-xs text-muted-foreground">
              {original.device} · {original.location}
            </p>
          </div>
        ),
      }),
    ],
    [format],
  );

  return (
    <DataTable
      columns={columns}
      data={page?.items ?? []}
      totalRows={page?.total ?? 0}
      serverState={tableState}
      isLoading={isLoading}
      isFetching={isFetching}
      getRowId={(event) => event.id}
      onRowClick={onOpen}
      toolbar={toolbar}
      empty={empty}
    />
  );
}
