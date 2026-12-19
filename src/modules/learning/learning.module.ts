import { GraduationCap } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { LEARNING_ROUTES } from './constants/learning.constants';

/** HR-19 Learning Admin: course catalogue, assignments and mandatory training. */
export const learningModule = defineModule({
  key: 'learning',
  name: 'Learning',
  description: 'Courses, assignments and training compliance.',
  basePath: LEARNING_ROUTES.admin,
  icon: GraduationCap,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.LEARNING),
  accessPermissions: [PERMISSIONS.LEARNING.MANAGE],
  navigation: [
    {
      key: 'learning.admin',
      label: 'Learning Admin',
      path: LEARNING_ROUTES.admin,
      permission: PERMISSIONS.LEARNING.MANAGE,
    },
  ],
  routes: () => import('./routes/learning.routes'),
});
