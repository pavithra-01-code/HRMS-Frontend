import { Building, Building2, Network } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import {
  ORGANIZATION_ROUTES,
  ORGANIZATION_VIEW_PERMISSIONS,
} from './constants/organization.constants';

/**
 * HR-5 Org Chart & Positions, SA-2 Entities & Locations and Settings 12.1–12.3 Organization:
 * reporting tree, legal entities and offices, company profile, departments and grades.
 */
export const organizationModule = defineModule({
  key: 'organization',
  name: 'Organization',
  description: 'Org chart, positions, legal entities, locations, departments and grades.',
  basePath: ORGANIZATION_ROUTES.chart,
  icon: Network,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.ORGANIZATION),
  accessPermissions: ORGANIZATION_VIEW_PERMISSIONS,
  navigation: [
    {
      key: 'organization.chart',
      label: 'Org Chart & Positions',
      path: ORGANIZATION_ROUTES.chart,
      anyOf: ORGANIZATION_VIEW_PERMISSIONS,
    },
    {
      key: 'organization.entities',
      label: 'Entities & Locations',
      path: ORGANIZATION_ROUTES.entities,
      icon: Building2,
      permission: PERMISSIONS.ORGANIZATION.MANAGE,
    },
    {
      key: 'organization.settings',
      label: 'Organization',
      path: ORGANIZATION_ROUTES.settings,
      icon: Building,
      permission: PERMISSIONS.ORGANIZATION.MANAGE,
    },
  ],
  routes: () => import('./routes/organization.routes'),
});
