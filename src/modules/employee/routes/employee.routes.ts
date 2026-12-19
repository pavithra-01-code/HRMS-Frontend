import type { RouteObject } from 'react-router';

import { lazyPage, type AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { EMPLOYEE_VIEW_PERMISSIONS } from '../constants/employee.constants';

const routes: RouteObject[] = [
  {
    path: 'employees',
    handle: { breadcrumb: 'Employees' } satisfies AppRouteHandle,
    children: [
      {
        index: true,
        handle: { anyOf: EMPLOYEE_VIEW_PERMISSIONS } satisfies AppRouteHandle,
        lazy: lazyPage(() => import('../pages/DirectoryRoute')),
      },
      {
        path: 'new',
        handle: {
          permission: PERMISSIONS.EMPLOYEE.CREATE,
          breadcrumb: 'Add employee',
        } satisfies AppRouteHandle,
        lazy: lazyPage(() => import('../pages/EmployeeCreatePage')),
      },
      {
        path: 'import',
        handle: {
          permission: PERMISSIONS.EMPLOYEE.IMPORT,
          breadcrumb: 'Bulk import',
        } satisfies AppRouteHandle,
        lazy: lazyPage(() => import('../pages/BulkImportPage')),
      },
      {
        path: 'probation',
        handle: {
          permission: PERMISSIONS.EMPLOYEE.CONFIRM,
          breadcrumb: 'Probation',
        } satisfies AppRouteHandle,
        lazy: lazyPage(() => import('../pages/ProbationPage')),
      },
      {
        path: 'movements',
        handle: {
          permission: PERMISSIONS.EMPLOYEE.TRANSFER,
          breadcrumb: 'Transfers & promotions',
        } satisfies AppRouteHandle,
        lazy: lazyPage(() => import('../pages/MovementsPage')),
      },
      {
        path: ':employeeId',
        handle: {
          anyOf: EMPLOYEE_VIEW_PERMISSIONS,
          breadcrumb: 'Profile',
        } satisfies AppRouteHandle,
        children: [
          { index: true, lazy: lazyPage(() => import('../pages/EmployeeDetailsPage')) },
          {
            path: 'edit',
            handle: {
              permission: PERMISSIONS.EMPLOYEE.EDIT,
              breadcrumb: 'Edit',
            } satisfies AppRouteHandle,
            lazy: lazyPage(() => import('../pages/EmployeeEditPage')),
          },
        ],
      },
    ],
  },
];

export default routes;
