import { ROLES } from '@/constants/role.constants';
import TeamDirectory from '@/roles/manager/my-department/TeamDirectory';
import { sortRolesByLevel } from '@/roles/roleRegistry';
import Workforce from '@/roles/super-admin/people-and-pay/Workforce';
import MyTeam from '@/roles/team-lead/team/MyTeam';
import { usePermissionStore } from '@/stores/permission/permission.store';

import EmployeeListPage from './EmployeeListPage';

/** Super Admin, Manager and Team Lead get their own directory. HR keeps the shared directory. */
export default function DirectoryRoute() {
  const roles = usePermissionStore((state) => state.roles);
  const primary = sortRolesByLevel(roles)[0];
  if (primary === ROLES.SUPER_ADMIN) return <Workforce />;
  if (primary === ROLES.MANAGER) return <TeamDirectory />;
  if (primary === ROLES.TEAM_LEAD) return <MyTeam />;
  return <EmployeeListPage />;
}
