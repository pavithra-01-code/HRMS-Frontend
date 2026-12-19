import { Target } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { PERFORMANCE_ROUTES } from './constants/performance.constants';

/** HR-18 Performance Cycles: goal setting, reviews, calibration and results. */
export const performanceModule = defineModule({
  key: 'performance',
  name: 'Performance',
  description: 'Review cycles, ratings and calibration.',
  basePath: PERFORMANCE_ROUTES.cycles,
  icon: Target,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.PERFORMANCE),
  accessPermissions: [PERMISSIONS.PERFORMANCE.MANAGE_CYCLES],
  navigation: [
    {
      key: 'performance.cycles',
      label: 'Performance Cycles',
      path: PERFORMANCE_ROUTES.cycles,
      permission: PERMISSIONS.PERFORMANCE.MANAGE_CYCLES,
    },
  ],
  routes: () => import('./routes/performance.routes'),
});
