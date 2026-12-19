import { Download, Pencil } from 'lucide-react';
import { Link } from 'react-router';

import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { Button } from '@/components/ui/button';
import { EmployeeProfileBody } from '@/modules/employee/components/EmployeeProfileBody';
import { EMPLOYEE_ROUTES } from '@/modules/employee/constants/employee.constants';
import { useLinkedEmployee } from '@/modules/employee/hooks/useLinkedEmployee';
import { downloadEmployeeProfile } from '@/modules/employee/utils/downloadEmployeeProfile';
import { useAuth } from '@/hooks/auth/useAuth';

import { AdminPage } from '../addons/kit';

export default function ProfilePage() {
  const { user } = useAuth();
  const { query, employee } = useLinkedEmployee();
  const name = employee?.fullName ?? user?.fullName ?? 'HR Admin';

  return (
    <AdminPage
      title="My profile"
      description="View and manage employee profile information."
      actions={
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => downloadEmployeeProfile(name, employee, user?.email)}
          >
            <Download />
            Download profile
          </Button>
          {employee && (
            <Button asChild size="icon-sm" variant="outline" title="Edit">
              <Link to={EMPLOYEE_ROUTES.edit(employee.id)} aria-label="Edit">
                <Pencil />
              </Link>
            </Button>
          )}
        </div>
      }
    >
      <QueryState query={query} loading={<LoadingState variant="page" rows={3} />}>
        {() => (
          <EmployeeProfileBody
            employee={employee ?? null}
            fallbackName={name}
            fallbackEmail={user?.email}
            fallbackAvatar={user?.avatarUrl}
            demoFill={false}
          />
        )}
      </QueryState>
    </AdminPage>
  );
}
