import { Download, Pencil } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { EmployeeProfileBody } from '@/modules/employee/components/EmployeeProfileBody';
import { useLinkedEmployee } from '@/modules/employee/hooks/useLinkedEmployee';
import { downloadEmployeeProfile } from '@/modules/employee/utils/downloadEmployeeProfile';
import { useAuth } from '@/hooks/auth/useAuth';

import { TeamLeadScreen } from '../components/TeamLeadScreen';

/** E-12 · My Profile. */
export default function MyProfile() {
  const { user } = useAuth();
  const { employee } = useLinkedEmployee();
  const name = user?.fullName ?? 'Team Lead';

  return (
    <TeamLeadScreen
      title="My Profile"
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
          <Button type="button" size="icon-sm" variant="outline" disabled title="Use section edit on Personal" aria-label="Edit">
            <Pencil />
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
    </TeamLeadScreen>
  );
}
