import { ArrowLeftRight, BadgeCheck, Users } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { EMPLOYEE_ROUTES, EMPLOYEE_VIEW_PERMISSIONS } from './constants/employee.constants';
import { LIFECYCLE_ROUTES } from './constants/lifecycle.constants';

const { EMPLOYEE } = PERMISSIONS;

/**
 * One directory, three scopes: HR-3 "Employee Directory" (all), M-3 "Team Directory"
 * (department) and TL-3 "My Team" (direct team). The backend filters rows by the caller's scope.
 * Lifecycle screens: HR-4 Bulk Import (opened from the directory), HR-10 Probation & Confirmation,
 * HR-11 Transfers & Promotions.
 */
export const employeeModule = defineModule({
  key: 'employee',
  name: 'Employees',
  description: 'Employee directory, profiles and lifecycle.',
  basePath: EMPLOYEE_ROUTES.list,
  icon: Users,
  enabledByDefault: true,
  permissions: Object.values(EMPLOYEE),
  accessPermissions: EMPLOYEE_VIEW_PERMISSIONS,
  navigation: [
    {
      key: 'employee.directory',
      label: 'Employee Directory',
      path: EMPLOYEE_ROUTES.list,
      permission: EMPLOYEE.VIEW_ALL,
    },
    {
      key: 'employee.department-directory',
      label: 'Team Directory',
      path: EMPLOYEE_ROUTES.list,
      permission: EMPLOYEE.VIEW_DEPARTMENT,
    },
    {
      key: 'employee.my-team',
      label: 'My Team',
      path: EMPLOYEE_ROUTES.list,
      permission: EMPLOYEE.VIEW_TEAM,
    },
    {
      key: 'employee.probation',
      label: 'Probation & Confirmation',
      path: LIFECYCLE_ROUTES.probation,
      icon: BadgeCheck,
      permission: EMPLOYEE.CONFIRM,
    },
    {
      key: 'employee.movements',
      label: 'Transfers & Promotions',
      path: LIFECYCLE_ROUTES.movements,
      icon: ArrowLeftRight,
      permission: EMPLOYEE.TRANSFER,
    },
  ],
  routes: () => import('./routes/employee.routes'),
  extensions: [
    {
      point: 'dashboard.widget',
      key: 'employee.headcount',
      title: 'Headcount',
      order: 10,
      anyOf: EMPLOYEE_VIEW_PERMISSIONS,
      load: () => import('./components/widgets/HeadcountWidget'),
    },
    {
      point: 'dashboard.widget',
      key: 'employee.recent-joiners',
      title: 'Recent joiners',
      order: 20,
      anyOf: EMPLOYEE_VIEW_PERMISSIONS,
      load: () => import('./components/widgets/RecentJoinersWidget'),
    },
    {
      point: 'dashboard.widget',
      key: 'employee.total',
      title: 'Total employees',
      order: 30,
      anyOf: EMPLOYEE_VIEW_PERMISSIONS,
      load: () => import('./components/widgets/TotalEmployeesWidget'),
    },
    {
      point: 'dashboard.widget',
      key: 'employee.growth',
      title: 'Employee growth',
      order: 40,
      anyOf: EMPLOYEE_VIEW_PERMISSIONS,
      load: () => import('./components/widgets/EmployeeGrowthWidget'),
    },
    {
      point: 'dashboard.widget',
      key: 'employee.workforce-distribution',
      title: 'Workforce distribution',
      order: 50,
      anyOf: EMPLOYEE_VIEW_PERMISSIONS,
      load: () => import('./components/widgets/WorkforceDistributionWidget'),
    },
    {
      point: 'dashboard.widget',
      key: 'employee.directory-preview',
      title: 'Employee directory',
      order: 60,
      anyOf: EMPLOYEE_VIEW_PERMISSIONS,
      load: () => import('./components/widgets/DirectoryPreviewWidget'),
    },
    {
      point: 'shell.sidebar',
      key: 'employee.sidebar-departments',
      title: 'Departments',
      permission: EMPLOYEE.VIEW_ALL,
      load: () => import('./components/SidebarDepartments'),
    },
  ],
});
