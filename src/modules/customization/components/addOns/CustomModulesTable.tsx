import { createColumnHelper } from '@tanstack/react-table';
import { Blocks, FilePen, Rocket } from 'lucide-react';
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
  CUSTOM_MODULE_STATUS_META,
  CUSTOM_MODULE_STATUS_OPTIONS,
  MODULE_ICON_META,
} from '../../constants/addOns.constants';
import type { CustomModule } from '../../types/addOns.types';

const column = createColumnHelper<CustomModule>();

interface CustomModulesTableProps {
  modules: CustomModule[];
  onToggleStatus: (module: CustomModule) => void;
}

export function CustomModulesTable({ modules, onToggleStatus }: CustomModulesTableProps) {
  const format = useFormatters();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>();

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return modules.filter(
      (module) =>
        (!status || module.status === status) &&
        (!needle || module.name.toLowerCase().includes(needle) || module.key.includes(needle)),
    );
  }, [modules, search, status]);

  const columns = useMemo(
    () => [
      column.accessor('name', {
        header: 'Module',
        meta: { label: 'Module' },
        enableHiding: false,
        cell: ({ row: { original } }) => {
          const Icon = MODULE_ICON_META[original.icon].icon;
          return (
            <div className="flex min-w-60 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="size-4" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold">{original.name}</p>
                <p className="line-clamp-1 text-xs text-muted-foreground">{original.description}</p>
              </div>
            </div>
          );
        },
      }),
      column.accessor('key', {
        header: 'Key',
        meta: { label: 'Key', cellClassName: 'whitespace-nowrap' },
        cell: ({ getValue }) => (
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{getValue()}</code>
        ),
      }),
      column.accessor('version', {
        header: 'Version',
        meta: { label: 'Version', cellClassName: 'whitespace-nowrap text-[13px] tabular-nums' },
        cell: ({ getValue }) => `v${getValue()}`,
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue, row: { original } }) => (
          <div className="space-y-0.5">
            <StatusBadge
              tone={CUSTOM_MODULE_STATUS_META[getValue()].tone}
              label={CUSTOM_MODULE_STATUS_META[getValue()].label}
            />
            {original.records > 0 && (
              <p className="text-xs text-muted-foreground tabular-nums">
                {format.number(original.records)} records
              </p>
            )}
          </div>
        ),
      }),
      column.accessor('owner', {
        header: 'Owner',
        meta: { label: 'Owner' },
        cell: ({ row: { original } }) => (
          <PersonCell
            name={original.owner}
            avatarUrl={original.ownerAvatarUrl}
            size="sm"
            className="min-w-40"
          />
        ),
      }),
      column.accessor('updatedAt', {
        header: 'Last updated',
        meta: { label: 'Last updated', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ getValue }) => format.dateTime(getValue()),
      }),
      column.display({
        id: 'actions',
        meta: { label: 'Actions', headerClassName: 'w-12' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <DataTableRowActions
            label={original.name}
            actions={[
              original.status === 'DRAFT'
                ? {
                    label: 'Publish',
                    icon: Rocket,
                    onSelect: () => onToggleStatus(original),
                    permission: PERMISSIONS.CUSTOMIZATION.MANAGE_ADDONS,
                  }
                : {
                    label: 'Move back to draft',
                    icon: FilePen,
                    onSelect: () => onToggleStatus(original),
                    permission: PERMISSIONS.CUSTOMIZATION.MANAGE_ADDONS,
                  },
            ]}
          />
        ),
      }),
    ],
    [format, onToggleStatus],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(module) => module.id}
      empty={
        <EmptyState
          icon={Blocks}
          title={modules.length ? 'No modules match' : 'No custom modules yet'}
          description={
            modules.length
              ? 'Clear the search or status filter.'
              : 'Build a module for a process the product does not cover, like canteen coupons.'
          }
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput onSearch={setSearch} placeholder="Search modules or keys" />}
          filters={
            <FilterSelect
              label="Statuses"
              value={status}
              options={CUSTOM_MODULE_STATUS_OPTIONS}
              onChange={setStatus}
            />
          }
        />
      )}
    />
  );
}
