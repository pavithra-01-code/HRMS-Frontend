import { Plus, Upload } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { ExportButton } from '@/components/common/ExportButton';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { DeleteDialog } from '@/components/dialogs/DeleteDialog';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { PageTransition } from '@/components/motion/PageTransition';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { useDataTable } from '@/components/tables/useDataTable';
import { Button } from '@/components/ui/button';
import { useListParams } from '@/hooks/api/useListParams';
import { usePermission } from '@/hooks/auth/usePermission';
import { useModuleLabel } from '@/hooks/modules/useModuleLabel';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';
import { useUiStore } from '@/stores/ui/ui.store';

import { EmployeeFilters } from '../components/EmployeeFilters';
import { EmployeeTable } from '../components/EmployeeTable';
import {
  EMPLOYEE_FILTER_KEYS,
  EMPLOYEE_ROUTES,
  EMPLOYEE_STATUSES,
  EMPLOYEE_TABLE_KEY,
  type EmployeeStatus,
} from '../constants/employee.constants';
import { LIFECYCLE_ROUTES } from '../constants/lifecycle.constants';
import { useEmployees } from '../hooks/useEmployees';
import { useDeleteEmployee } from '../queries/employee.mutations';
import type { Employee, EmployeeListParams } from '../types/employee.types';
import { downloadEmployeeWorkbook } from '../utils/exportEmployees';
import { emptyDirectoryQuery } from '@/services/hrms/employees';

const GRID_PAGE_SIZE = 10;

const isEmployeeStatus = (value?: string): value is EmployeeStatus =>
  EMPLOYEE_STATUSES.some((status) => status === value);

export default function EmployeeListPage() {
  const title = useNavItemLabel(EMPLOYEE_ROUTES.list, useModuleLabel('employee', 'Employees'));
  usePageTitle(title);

  const { can } = usePermission();
  const view = useUiStore((state) => state.tableView);
  const list = useListParams({
    filterKeys: EMPLOYEE_FILTER_KEYS,
    defaultPageSize: view === 'grid' ? GRID_PAGE_SIZE : undefined,
  });
  const { status, departmentId } = list.filters;

  const params: EmployeeListParams = {
    ...list.params,
    status: isEmployeeStatus(status) ? status : undefined,
    departmentId,
  };
  const employees = useEmployees(params);
  const tableState = useDataTable(EMPLOYEE_TABLE_KEY, list, employees.data?.totalPages ?? 1);

  const [searchResetKey, setSearchResetKey] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<Employee | null>(null);
  const deleteEmployee = useDeleteEmployee();

  const handleExport = async () => {
    await downloadEmployeeWorkbook({
      ...emptyDirectoryQuery(),
      search: params.search ?? '',
      departments: params.departmentId ? [String(params.departmentId)] : [],
      statuses: params.status ? [params.status] : [],
    });
  };

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Search and filter the people you have access to."
        actions={
          <>
            {can(PERMISSIONS.EMPLOYEE.EXPORT) && <ExportButton onExport={handleExport} />}
            {can(PERMISSIONS.EMPLOYEE.IMPORT) && (
              <Button asChild variant="outline">
                <Link to={LIFECYCLE_ROUTES.import}>
                  <Upload aria-hidden /> Bulk import
                </Link>
              </Button>
            )}
            {can(PERMISSIONS.EMPLOYEE.CREATE) && (
              <Button asChild>
                <Link to={EMPLOYEE_ROUTES.create}>
                  <Plus aria-hidden /> Add employee
                </Link>
              </Button>
            )}
          </>
        }
      />

      {employees.isError && !employees.data ? (
        <ErrorState error={employees.error} onRetry={() => void employees.refetch()} />
      ) : (
        <EmployeeTable
          page={employees.data}
          tableState={tableState}
          isLoading={employees.isPending}
          isFetching={employees.isPlaceholderData}
          onDelete={setPendingDelete}
          empty={
            <EmptyState
              title="No employees found"
              description={
                list.activeFilterCount > 0
                  ? 'Try changing the search or filters.'
                  : 'Employees you add will appear here.'
              }
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput
                  key={searchResetKey}
                  defaultValue={list.params.search}
                  onSearch={list.setSearch}
                  placeholder="Search by name, code or email"
                />
              }
              filters={
                <EmployeeFilters
                  status={status}
                  departmentId={departmentId}
                  activeCount={list.activeFilterCount}
                  onChange={list.setFilter}
                  onReset={() => {
                    list.resetFilters();
                    setSearchResetKey((key) => key + 1);
                  }}
                />
              }
            />
          )}
        />
      )}

      <DeleteDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        entityLabel="employee"
        entityName={pendingDelete?.fullName}
        onConfirm={() => (pendingDelete ? deleteEmployee.mutateAsync(pendingDelete) : undefined)}
      />
    </PageTransition>
  );
}
