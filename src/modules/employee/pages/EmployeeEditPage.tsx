import { useNavigate } from 'react-router';

import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { usePageTitle } from '@/hooks/ui/usePageTitle';

import { EmployeeForm } from '../components/EmployeeForm';
import { EMPLOYEE_ROUTES } from '../constants/employee.constants';
import { useEmployee } from '../hooks/useEmployee';
import { useEmployeeIdParam } from '../hooks/useEmployeeIdParam';
import { useUpdateEmployee } from '../queries/employee.mutations';

export default function EmployeeEditPage() {
  usePageTitle('Edit employee');
  const navigate = useNavigate();
  const employeeId = useEmployeeIdParam();
  const employee = useEmployee(employeeId);
  const updateEmployee = useUpdateEmployee(employeeId);

  return (
    <PageTransition className="max-w-5xl space-y-5">
      <QueryState query={employee} loading={<LoadingState variant="page" />}>
        {(data) => (
          <>
            <PageHeader title={`Edit ${data.fullName}`} description={data.code} />
            <EmployeeForm
              employee={data}
              submitLabel="Save changes"
              pending={updateEmployee.isPending}
              onCancel={() => navigate(EMPLOYEE_ROUTES.detail(employeeId))}
              onSubmit={async (values) => {
                await updateEmployee.mutateAsync(values);
                navigate(EMPLOYEE_ROUTES.detail(employeeId), { replace: true });
              }}
            />
          </>
        )}
      </QueryState>
    </PageTransition>
  );
}
