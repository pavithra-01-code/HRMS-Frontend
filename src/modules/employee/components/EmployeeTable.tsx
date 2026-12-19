import { useQuery } from '@tanstack/react-query';
import { createColumnHelper, type Table } from '@tanstack/react-table';
import { CircleCheck, Eye, Pencil, Trash2 } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { useNavigate } from 'react-router';

import { DepartmentTag } from '@/components/common/DepartmentTag';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableColumnHeader } from '@/components/tables/DataTableColumnHeader';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import type { ServerTableState } from '@/components/tables/useDataTable';
import { usePermission } from '@/hooks/auth/usePermission';
import { useFieldRules } from '@/hooks/forms/useFieldRules';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { documentQueries } from '@/modules/documents';
import { PERMISSIONS } from '@/permissions/permissions';
import type { Paginated } from '@/types/api/api.types';

import {
  EMPLOYEE_ENTITY,
  EMPLOYEE_ROUTES,
  EMPLOYMENT_TYPE_LABELS,
} from '../constants/employee.constants';
import { useDepartmentIcons } from '../hooks/useDepartmentIcons';
import type { Employee } from '../types/employee.types';
import { profileCompletionReport } from '../utils/profileCompletion';

import { EmployeeStatusBadge } from './EmployeeStatusBadge';
import { ProfileAvatar } from './ProfileAvatar';

const EMPTY_FILES = new Set<string>();

const column = createColumnHelper<Employee>();
const MUTED_CELL = 'text-[13px] text-muted-foreground';

interface EmployeeTableProps {
  page?: Paginated<Employee>;
  tableState: ServerTableState;
  isLoading: boolean;
  isFetching: boolean;
  onDelete: (employee: Employee) => void;
  toolbar: (table: Table<Employee>) => ReactNode;
  empty: ReactNode;
}

export function EmployeeTable({
  page,
  tableState,
  isLoading,
  isFetching,
  onDelete,
  toolbar,
  empty,
}: EmployeeTableProps) {
  const navigate = useNavigate();
  const format = useFormatters();
  const departmentIcon = useDepartmentIcons();
  const fieldRules = useFieldRules(EMPLOYEE_ENTITY);
  const { can } = usePermission();
  const documents = useQuery({
    ...documentQueries.library(),
    enabled: can(PERMISSIONS.DOCUMENT.MANAGE),
  });

  const filesByEmployee = useMemo(() => {
    if (!documents.data) return undefined;
    const files = new Map<string, Set<string>>();
    for (const document of documents.data.documents) {
      const ownerId = document.owner?.id;
      if (!ownerId) continue;
      const categories = files.get(ownerId) ?? new Set<string>();
      categories.add(document.category);
      files.set(ownerId, categories);
    }
    return files;
  }, [documents.data]);

  const columns = useMemo(
    () => [
      column.accessor('fullName', {
        header: ({ column: col }) => <DataTableColumnHeader column={col} title="Employee" />,
        meta: { label: 'Employee' },
        enableHiding: false,
        cell: ({ row: { original } }) => {
          const completion = profileCompletionReport(
            original,
            fieldRules,
            filesByEmployee ? (filesByEmployee.get(original.id) ?? EMPTY_FILES) : undefined,
          );
          return (
            <div className="flex items-center gap-3">
              <ProfileAvatar
                name={original.fullName}
                src={original.avatarUrl}
                percent={completion.percent}
                incomplete={completion.incomplete}
                rejected={original.status === 'INACTIVE'}
                employee={original}
              />
              <div>
                <p className="flex items-center gap-1 text-[13px] font-semibold">
                  {original.fullName}
                  {completion.incomplete.length === 0 && original.status !== 'INACTIVE' && (
                    <CircleCheck
                      className="size-3.5 shrink-0 fill-success text-background"
                      aria-label="Profile complete"
                    />
                  )}
                </p>
                <p className="text-[11px] text-muted-foreground">{original.code}</p>
              </div>
            </div>
          );
        },
      }),
      column.accessor('workEmail', {
        id: 'email',
        header: 'Email',
        meta: { label: 'Email', cellClassName: MUTED_CELL },
        enableSorting: false,
      }),
      column.accessor('departmentName', {
        header: ({ column: col }) => <DataTableColumnHeader column={col} title="Department" />,
        meta: { label: 'Department' },
        cell: ({ row: { original } }) => (
          <DepartmentTag
            departmentId={original.departmentId}
            name={original.departmentName}
            icon={departmentIcon(original.departmentId)}
          />
        ),
      }),
      column.accessor('designation', {
        header: 'Designation',
        meta: { label: 'Designation', cellClassName: MUTED_CELL },
        enableSorting: false,
      }),
      column.accessor('employmentType', {
        header: 'Type',
        meta: { label: 'Employment type', cellClassName: MUTED_CELL },
        enableSorting: false,
        cell: ({ getValue }) => EMPLOYMENT_TYPE_LABELS[getValue()],
      }),
      column.accessor('dateOfJoining', {
        header: ({ column: col }) => <DataTableColumnHeader column={col} title="Joined" />,
        meta: { label: 'Date of joining', cellClassName: MUTED_CELL },
        cell: ({ getValue }) => format.date(getValue()),
      }),
      column.accessor('status', {
        header: ({ column: col }) => <DataTableColumnHeader column={col} title="Status" />,
        meta: { label: 'Status' },
        cell: ({ getValue }) => <EmployeeStatusBadge status={getValue()} />,
      }),
      column.display({
        id: 'actions',
        enableHiding: false,
        meta: { headerClassName: 'w-12' },
        cell: ({ row: { original } }) => (
          <DataTableRowActions
            label={original.fullName}
            actions={[
              {
                label: 'View',
                icon: Eye,
                onSelect: () => navigate(EMPLOYEE_ROUTES.detail(original.id)),
              },
              {
                label: 'Edit',
                icon: Pencil,
                permission: PERMISSIONS.EMPLOYEE.EDIT,
                onSelect: () => navigate(EMPLOYEE_ROUTES.edit(original.id)),
              },
              {
                label: 'Delete',
                icon: Trash2,
                destructive: true,
                permission: PERMISSIONS.EMPLOYEE.DELETE,
                onSelect: () => onDelete(original),
              },
            ]}
          />
        ),
      }),
    ],
    [departmentIcon, fieldRules, filesByEmployee, format, navigate, onDelete],
  );

  return (
    <DataTable
      columns={columns}
      data={page?.items ?? []}
      totalRows={page?.total ?? 0}
      serverState={tableState}
      isLoading={isLoading}
      isFetching={isFetching}
      getRowId={(employee) => employee.id}
      onRowClick={(employee) => navigate(EMPLOYEE_ROUTES.detail(employee.id))}
      toolbar={toolbar}
      empty={empty}
    />
  );
}
