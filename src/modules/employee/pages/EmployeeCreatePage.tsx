import { useNavigate } from 'react-router';

import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/PageTransition';
import { usePageTitle } from '@/hooks/ui/usePageTitle';

import { EmployeeForm } from '../components/EmployeeForm';
import { EMPLOYEE_ROUTES } from '../constants/employee.constants';
import { useCreateEmployee } from '../queries/employee.mutations';

export default function EmployeeCreatePage() {
  usePageTitle('Add employee');
  const navigate = useNavigate();
  const createEmployee = useCreateEmployee();

  return (
    <PageTransition className="max-w-5xl space-y-5">
      <PageHeader title="Add employee" description="Create a new employee record." />
      <EmployeeForm
        submitLabel="Add employee"
        pending={createEmployee.isPending}
        onCancel={() => navigate(EMPLOYEE_ROUTES.list)}
        onSubmit={async (values) => {
          const employee = await createEmployee.mutateAsync(values);
          navigate(EMPLOYEE_ROUTES.detail(employee.id), { replace: true });
        }}
      />
    </PageTransition>
  );
}
