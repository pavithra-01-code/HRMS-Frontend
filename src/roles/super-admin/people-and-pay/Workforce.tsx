import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { Building2, Eye, Pencil, Plus, Trash2, Upload, UserMinus, UserPlus, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { DeleteDialog } from '@/components/dialogs/DeleteDialog';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ExportButton } from '@/components/common/ExportButton';
import { Button } from '@/components/ui/button';
import { usePermission } from '@/hooks/auth/usePermission';
import { AddEmployeeDialog } from '@/modules/employee/components/AddEmployeeDialog';
import { EMPLOYEE_ROUTES } from '@/modules/employee/constants/employee.constants';
import { LIFECYCLE_ROUTES } from '@/modules/employee/constants/lifecycle.constants';
import { useDeleteEmployee } from '@/modules/employee/queries/employee.mutations';
import { downloadEmployeeWorkbook } from '@/modules/employee/utils/exportEmployees';
import { PERMISSIONS } from '@/permissions/permissions';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import {
  emptyDirectoryQuery,
  employeeKeys,
  employeesApi,
  type DirectoryInsights,
  type EmployeeListItem,
} from '@/services/hrms/employees';
import type { Option } from '@/types/common/common.types';

import { SuperAdminScreen } from '../components/SuperAdminScreen';
import { SuperAdminStat } from '../components/SuperAdminStat';

interface Person {
  id: string;
  name: string;
  code: string;
  role: string;
  company: string;
  location: string;
  status: string;
  tone: StatusTone;
}

const column = createColumnHelper<Person>();

function kpiValue(insights: DirectoryInsights | undefined, key: string) {
  return insights?.kpis.find((item) => item.key === key)?.value ?? 0;
}

function statusTone(status: string): StatusTone {
  const value = status.toLowerCase();
  if (value.includes('leave')) return 'warning';
  if (value.includes('notice') || value.includes('inactive') || value.includes('exit')) return 'danger';
  if (value.includes('probation')) return 'info';
  return 'success';
}

function toPerson(row: EmployeeListItem): Person {
  return {
    id: row.id,
    name: row.fullName,
    code: row.employeeCode,
    role: row.designation || '—',
    company: row.organization || '—',
    location: row.location || '—',
    status: row.employmentStatus || (row.isActive ? 'Active' : 'Inactive'),
    tone: statusTone(row.employmentStatus || (row.isActive ? 'Active' : 'Inactive')),
  };
}

/** Group workforce from the same `/api/v1/employees` directory as HRMS_OLD. */
export default function Workforce() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { can } = usePermission();
  const deleteEmployee = useDeleteEmployee();
  const [companyId, setCompanyId] = useState<string>();
  const [departmentId, setDepartmentId] = useState<string>();
  const [statusId, setStatusId] = useState<string>();
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [addOpen, setAddOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Person | null>(null);

  const directoryQuery = {
    ...emptyDirectoryQuery(),
    pageNumber,
    pageSize: 10,
    search: query,
    organizations: companyId ? [companyId] : [],
    departments: departmentId ? [departmentId] : [],
    statuses: statusId ? [statusId] : [],
  };

  const lookups = useQuery({
    queryKey: employeeKeys.lookups,
    queryFn: employeesApi.lookups,
  });
  const insights = useQuery({
    queryKey: employeeKeys.insights(directoryQuery),
    queryFn: () => employeesApi.insights(directoryQuery),
    placeholderData: keepPreviousData,
  });
  const list = useQuery({
    queryKey: employeeKeys.list(directoryQuery),
    queryFn: () => employeesApi.list(directoryQuery),
    placeholderData: keepPreviousData,
  });

  const people = (list.data?.items ?? []).map(toPerson);
  const companyOptions: Option[] = (lookups.data?.organizations ?? []).map((item) => ({
    value: item.id,
    label: item.name,
  }));
  const departmentOptions: Option[] = (lookups.data?.departments ?? []).map((item) => ({
    value: item.id,
    label: item.name,
  }));
  const statusOptions: Option[] = (lookups.data?.statuses ?? []).map((item) => ({
    value: item.id,
    label: item.name,
  }));
  const companyCount = lookups.data?.organizations.length ?? 0;
  const countryCount = insights.data?.coverage.countries ?? 0;
  const total = kpiValue(insights.data, 'total') || list.data?.totalCount || 0;
  const joined = kpiValue(insights.data, 'joined');
  const inactive = kpiValue(insights.data, 'inactive');

  const columns = useMemo(
    () => [
      column.accessor('name', {
        header: 'Name',
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2">
            <PersonAvatar
              name={row.original.name}
              size="sm"
              employeeId={row.original.id}
              code={row.original.code}
              designation={row.original.role}
            />
            <span className="truncate font-medium">{row.original.name}</span>
          </span>
        ),
      }),
      column.accessor('role', { header: 'Role' }),
      column.accessor('company', { header: 'Company' }),
      column.accessor('location', { header: 'Location' }),
      column.accessor('status', {
        header: 'Status',
        cell: ({ row }) => <StatusBadge label={row.original.status} tone={row.original.tone} />,
      }),
      column.display({
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <DataTableRowActions
            label={row.original.name}
            actions={[
              {
                label: 'View',
                icon: Eye,
                onSelect: () => navigate(EMPLOYEE_ROUTES.detail(row.original.id)),
              },
              {
                label: 'Edit',
                icon: Pencil,
                permission: PERMISSIONS.EMPLOYEE.EDIT,
                onSelect: () => navigate(EMPLOYEE_ROUTES.edit(row.original.id)),
              },
              {
                label: 'Delete',
                icon: Trash2,
                destructive: true,
                permission: PERMISSIONS.EMPLOYEE.DELETE,
                onSelect: () => setPendingDelete(row.original),
              },
            ]}
          />
        ),
      }),
    ],
    [navigate],
  );

  return (
    <SuperAdminScreen
      title="Employees"
      description={
        companyCount
          ? `Everyone in the group, across ${companyCount} ${companyCount === 1 ? 'company' : 'companies'}.`
          : 'Everyone in the group.'
      }
      actions={
        <>
          {can(PERMISSIONS.EMPLOYEE.EXPORT) ? (
            <ExportButton onExport={() => downloadEmployeeWorkbook(directoryQuery)} />
          ) : null}
          {can(PERMISSIONS.EMPLOYEE.IMPORT) ? (
            <Button asChild variant="outline">
              <Link to={LIFECYCLE_ROUTES.import}>
                <Upload /> Bulk import
              </Link>
            </Button>
          ) : null}
          {can(PERMISSIONS.EMPLOYEE.CREATE) ? (
            <Button type="button" onClick={() => setAddOpen(true)}>
              <Plus />
              Add employee
            </Button>
          ) : null}
        </>
      }
    >
      {list.isError && !list.data ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : list.isPending && !list.data ? (
        <LoadingState variant="page" />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SuperAdminStat label="Employees" value={String(total)} footnote="Active headcount" icon={Users} />
            <SuperAdminStat
              label="Companies"
              value={String(companyCount)}
              footnote={countryCount ? `${countryCount} ${countryCount === 1 ? 'country' : 'countries'}` : undefined}
              icon={Building2}
              tone="violet"
            />
            <SuperAdminStat label="Joined this month" value={String(joined)} icon={UserPlus} tone="success" />
            <SuperAdminStat label="Inactive" value={String(inactive)} icon={UserMinus} tone="warning" />
          </div>
          <AddEmployeeDialog
            open={addOpen}
            onOpenChange={setAddOpen}
            onCreated={() => {
              void queryClient.invalidateQueries({ queryKey: employeeKeys.all });
            }}
          />
          <DeleteDialog
            open={pendingDelete !== null}
            onOpenChange={(open) => !open && setPendingDelete(null)}
            entityLabel="employee"
            entityName={pendingDelete?.name}
            onConfirm={async () => {
              if (!pendingDelete) return;
              await deleteEmployee.mutateAsync({
                id: pendingDelete.id,
                code: pendingDelete.code,
                firstName: pendingDelete.name,
                lastName: '',
                fullName: pendingDelete.name,
                workEmail: '',
                departmentId: '',
                departmentName: '',
                designation: pendingDelete.role,
                employmentType: 'FULL_TIME',
                status: 'ACTIVE',
                dateOfJoining: '',
                customFields: {},
              });
              setPendingDelete(null);
            }}
          />
          <DataTable
            columns={columns}
            data={people}
            getRowId={(row) => row.id}
            onRowClick={(row) => navigate(EMPLOYEE_ROUTES.detail(row.id))}
            empty={<EmptyState title="No people match these filters." />}
            toolbar={(table) => (
              <DataTableToolbar
                table={table}
                search={
                  <SearchInput
                    key={searchKey}
                    onSearch={(value) => {
                      setQuery(value);
                      setPageNumber(1);
                    }}
                    placeholder="Search name, code or email"
                  />
                }
                filters={
                  <FilterPanel
                    activeCount={
                      Number(Boolean(companyId)) +
                      Number(Boolean(departmentId)) +
                      Number(Boolean(statusId))
                    }
                    onReset={() => {
                      setCompanyId(undefined);
                      setDepartmentId(undefined);
                      setStatusId(undefined);
                      setQuery('');
                      setPageNumber(1);
                      setSearchKey((key) => key + 1);
                    }}
                  >
                    <FilterSelect
                      label="Companies"
                      value={companyId}
                      options={companyOptions}
                      onChange={(value) => {
                        setCompanyId(value);
                        setPageNumber(1);
                      }}
                    />
                    <FilterSelect
                      label="Departments"
                      value={departmentId}
                      options={departmentOptions}
                      onChange={(value) => {
                        setDepartmentId(value);
                        setPageNumber(1);
                      }}
                    />
                    <FilterSelect
                      label="Statuses"
                      value={statusId}
                      options={statusOptions}
                      onChange={(value) => {
                        setStatusId(value);
                        setPageNumber(1);
                      }}
                    />
                  </FilterPanel>
                }
              />
            )}
          />
          {(list.data?.totalPages ?? 1) > 1 ? (
            <div className="flex items-center justify-end gap-2 text-sm">
              <span className="text-muted-foreground">
                Page {list.data?.pageNumber ?? pageNumber} of {list.data?.totalPages ?? 1}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!list.data?.hasPreviousPage}
                onClick={() => setPageNumber((current) => Math.max(1, current - 1))}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!list.data?.hasNextPage}
                onClick={() => setPageNumber((current) => current + 1)}
              >
                Next
              </Button>
            </div>
          ) : null}
        </>
      )}
    </SuperAdminScreen>
  );
}
