import { lazy, Suspense } from 'react';

import { LoadingState } from '@/components/feedback/LoadingState';
import { RouteProgress } from '@/components/feedback/RouteProgress';
import { ROLES } from '@/constants/role.constants';
import { useAuth } from '@/hooks/auth/useAuth';
import { sortRolesByLevel } from '@/roles/roleRegistry';
import { usePermissionStore } from '@/stores/permission/permission.store';

const CommandCenter = lazy(() => import('@/roles/super-admin/home/Dashboard'));
const DepartmentDashboard = lazy(() => import('@/roles/manager/home/DepartmentDashboard'));
const MemberHome = lazy(() => import('@/roles/member/home/MemberHome'));
const TeamToday = lazy(() => import('@/roles/team-lead/home/TeamToday'));
const HrDashboard = lazy(() => import('@/roles/hr-admin/home/HrDashboard'));
const DashboardPage = lazy(() => import('./DashboardPage'));

/** Each primary role gets a dedicated home that fetches live dashboard APIs. */
export default function HomeRoute() {
  const { isAuthenticated } = useAuth();
  const roles = usePermissionStore((state) => state.roles);
  // Session apply already defaults empty roles to MEMBER; keep Member home as last resort.
  const primary = sortRolesByLevel(roles)[0] ?? (isAuthenticated ? ROLES.MEMBER : undefined);

  let screen = <DashboardPage />;
  if (primary === ROLES.SUPER_ADMIN) screen = <CommandCenter />;
  else if (primary === ROLES.HR_ADMIN || primary === ROLES.FINANCE) screen = <HrDashboard />;
  else if (primary === ROLES.MANAGER) screen = <DepartmentDashboard />;
  else if (primary === ROLES.MEMBER) screen = <MemberHome />;
  else if (primary === ROLES.TEAM_LEAD) screen = <TeamToday />;

  return (
    <Suspense
      fallback={
        <>
          <RouteProgress />
          <LoadingState variant="spinner" />
        </>
      }
    >
      {screen}
    </Suspense>
  );
}
