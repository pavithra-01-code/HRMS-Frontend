import { MessageSquareHeart } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { ENGAGEMENT_ROUTES } from './constants/engagement.constants';

/** HR-20 Surveys & eNPS: employee listening, engagement drivers and survey administration. */
export const engagementModule = defineModule({
  key: 'engagement',
  name: 'Engagement',
  description: 'Surveys, eNPS and engagement drivers.',
  basePath: ENGAGEMENT_ROUTES.surveys,
  icon: MessageSquareHeart,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.ENGAGEMENT),
  accessPermissions: [PERMISSIONS.ENGAGEMENT.MANAGE_SURVEYS],
  navigation: [
    {
      key: 'engagement.surveys',
      label: 'Surveys & eNPS',
      path: ENGAGEMENT_ROUTES.surveys,
      permission: PERMISSIONS.ENGAGEMENT.MANAGE_SURVEYS,
    },
  ],
  routes: () => import('./routes/engagement.routes'),
});
