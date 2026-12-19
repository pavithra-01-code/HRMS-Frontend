import { ChartPie } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { ANALYTICS_ROUTES } from './constants/analytics.constants';

/** SA-11 People Analytics Studio and SA-12 Attrition & Cost Forecasts. */
export const analyticsModule = defineModule({
  key: 'analytics',
  name: 'Analytics',
  description: 'Workforce metrics explorer, saved views and attrition and cost forecasts.',
  basePath: ANALYTICS_ROUTES.studio,
  icon: ChartPie,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.ANALYTICS),
  accessPermissions: [PERMISSIONS.ANALYTICS.VIEW_ALL, PERMISSIONS.ANALYTICS.FORECAST],
  navigation: [
    {
      key: 'analytics.studio',
      label: 'People Analytics Studio',
      path: ANALYTICS_ROUTES.studio,
      permission: PERMISSIONS.ANALYTICS.VIEW_ALL,
    },
    {
      key: 'analytics.forecasts',
      label: 'Attrition & Cost Forecasts',
      path: ANALYTICS_ROUTES.forecasts,
      permission: PERMISSIONS.ANALYTICS.FORECAST,
    },
  ],
  routes: () => import('./routes/analytics.routes'),
});
