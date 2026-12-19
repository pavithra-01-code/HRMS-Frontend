import { createColumnHelper } from '@tanstack/react-table';
import { Archive, ArchiveRestore, CornerDownRight, Eye, Layers, Pencil } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DEPARTMENT_ICONS } from '@/components/common/departmentIcons';
import { FilterSelect } from '@/components/common/FilterSelect';
import { PersonCell } from '@/components/common/PersonCell';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES, toneFor } from '@/components/common/tones';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions, type RowAction } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';
import { cn } from '@/utils/cn';

import {
  DEPARTMENT_STATUS_META,
  DEPARTMENT_STATUS_OPTIONS,
} from '../constants/orgSettings.constants';
import type { OrgDepartment } from '../types/orgSettings.types';
import { sortAsTree } from '../utils/orgSettings';

const column = createColumnHelper<OrgDepartment>();

interface DepartmentsTableProps {
  departments: OrgDepartment[];
  onEdit: (department: OrgDepartment) => void;
  onToggleArchive: (department: OrgDepartment) => void;
}

export function DepartmentsTable({ departments, onEdit, onToggleArchive }: DepartmentsTableProps) {
  const format = useFormatters();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>();

  const nameOf = useMemo(() => {
    const names = new Map(departments.map((department) => [department.id, department.name]));
    return (id?: string) => (id ? names.get(id) : undefined);
  }, [departments]);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return sortAsTree(departments).filter(
      (department) =>
        (!status || department.status === status) &&
        (!needle ||
          [department.name, department.code, department.costCentre, department.head?.fullName]
            .filter(Boolean)
            .some((value) => value?.toLowerCase().includes(needle))),
    );
  }, [departments, search, status]);

  const columns = useMemo(
    () => [
      column.accessor('name', {
        header: 'Department',
        meta: { label: 'Department' },
        enableHiding: false,
        cell: ({ row: { original } }) => {
          const Icon = DEPARTMENT_ICONS[original.icon].icon;
          return (
            <div className="flex min-w-48 items-center gap-2">
              {original.parentId && (
                <CornerDownRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              )}
              <span
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-md',
                  TONE_STYLES[toneFor(original.id)].soft,
                )}
              >
                <Icon className="size-4" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold">{original.name}</p>
                <p className="font-mono text-xs text-muted-foreground">{original.code}</p>
              </div>
            </div>
          );
        },
      }),
      column.accessor((department) => department.head?.fullName ?? '', {
        id: 'head',
        header: 'Head',
        meta: { label: 'Head' },
        cell: ({ row: { original } }) =>
          original.head ? (
            <PersonCell
              name={original.head.fullName}
              avatarUrl={original.head.avatarUrl}
              subtitle={original.head.designation}
              size="sm"
              className="min-w-44"
            />
          ) : (
            <span className="text-[13px] text-muted-foreground">Not assigned</span>
          ),
      }),
      column.accessor((department) => nameOf(department.parentId) ?? '', {
        id: 'parent',
        header: 'Parent',
        meta: { label: 'Parent', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ getValue }) => getValue() || <span className="text-muted-foreground">—</span>,
      }),
      column.accessor('headcount', {
        header: 'Headcount',
        meta: { label: 'Headcount', cellClassName: 'text-[13px] font-semibold tabular-nums' },
        cell: ({ getValue }) => format.number(getValue()),
      }),
      column.accessor('costCentre', {
        header: 'Cost centre',
        meta: { label: 'Cost centre', cellClassName: 'font-mono text-xs whitespace-nowrap' },
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge
            tone={DEPARTMENT_STATUS_META[getValue()].tone}
            label={DEPARTMENT_STATUS_META[getValue()].label}
          />
        ),
      }),
      column.display({
        id: 'actions',
        meta: { label: 'Actions', headerClassName: 'w-12' },
        enableHiding: false,
        cell: ({ row: { original } }) => {
          const archived = original.status === 'ARCHIVED';
          const actions: RowAction[] = [];
          if (!archived) {
            actions.push(
              {
                label: 'View',
                icon: Eye,
                onSelect: () => onEdit(original),
                permission: PERMISSIONS.ORGANIZATION.MANAGE,
              },
              {
                label: 'Edit',
                icon: Pencil,
                onSelect: () => onEdit(original),
                permission: PERMISSIONS.ORGANIZATION.MANAGE,
              },
            );
          }
          actions.push({
            label: archived ? 'Restore' : 'Archive',
            icon: archived ? ArchiveRestore : Archive,
            onSelect: () => onToggleArchive(original),
            permission: PERMISSIONS.ORGANIZATION.MANAGE,
            destructive: !archived,
          });
          return <DataTableRowActions label={original.name} actions={actions} />;
        },
      }),
    ],
    [format, nameOf, onEdit, onToggleArchive],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(department) => department.id}
      empty={
        <EmptyState
          icon={Layers}
          title="No departments match"
          description="Clear the search or status filter."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput onSearch={setSearch} placeholder="Search name, code or email" />}
          filters={
            <FilterSelect
              label="Statuses"
              value={status}
              options={DEPARTMENT_STATUS_OPTIONS}
              onChange={setStatus}
            />
          }
        />
      )}
    />
  );
}
