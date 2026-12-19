import type { RouteObject } from 'react-router';

import type { AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const routes: RouteObject[] = [
  {
    path: 'admin/audit',
    handle: {
      permission: PERMISSIONS.AUDIT.VIEW,
      breadcrumb: 'Audit trail',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const { default: Screen } = await import('@/roles/super-admin/governance/AuditTrailExplorer');
      return { Component: Screen };
    },
  },
];

export default routes;
