import { Settings2 } from 'lucide-react';

import { defineModule } from '@/config/module.types';

import { WORKPLACE_SETTINGS_ROUTES } from './constants/workplaceSettings.constants';

/**
 * Profile Dock destination: personal preferences for every user, plus permission-gated
 * operational configuration indexes that deep-link into existing /ops screens.
 * accessPermissions is empty so authenticated users can open personal settings.
 */
export const workplaceSettingsModule = defineModule({
  key: 'workplace-settings',
  name: 'Workplace Settings',
  description: 'Personal preferences and organisation configuration hub.',
  basePath: WORKPLACE_SETTINGS_ROUTES.root,
  icon: Settings2,
  enabledByDefault: true,
  permissions: [],
  accessPermissions: [],
  navigation: [],
  routes: () => import('./routes/workplaceSettings.routes'),
});
