import { Download, Pencil } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { EmployeeProfileBody } from '@/modules/employee/components/EmployeeProfileBody';
import { useLinkedEmployee } from '@/modules/employee/hooks/useLinkedEmployee';
import { downloadEmployeeProfile } from '@/modules/employee/utils/downloadEmployeeProfile';
import { useAuth } from '@/hooks/auth/useAuth';

import { SuperAdminScreen } from '../components/SuperAdminScreen';

/** My Profile — opens from the sidebar account menu. */
export default function MyProfile() {
  const { user } = useAuth();
  const { employee } = useLinkedEmployee();
  const name = user?.fullName ?? 'Super Admin';

  return (
    <SuperAdminScreen
      title="My Profile"
      description="View and manage employee profile information."
      actions={
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => downloadEmployeeProfile(name, employee, user?.email)}
          >
            <Download aria-hidden />
            Download profile
          </Button>
          <Button type="button" size="icon-sm" variant="outline" disabled title="HR publishes job data changes" aria-label="Edit">
            <Pencil aria-hidden />
          </Button>
        </div>
      }
    >
      <EmployeeProfileBody
        employee={employee ?? null}
        fallbackName={name}
        fallbackEmail={user?.email}
        fallbackAvatar={user?.avatarUrl}
        demoFill={false}
      />
    </SuperAdminScreen>
  );
}
