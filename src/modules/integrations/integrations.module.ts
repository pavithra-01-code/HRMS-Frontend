import { Plug } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { INTEGRATIONS_ROUTES } from './constants/integrations.constants';

/** SA-4 Integrations Hub: connectors to third-party systems, API keys and webhooks. */
export const integrationsModule = defineModule({
  key: 'integrations',
  name: 'Integrations',
  description: 'Connectors, sync health, API keys and webhooks.',
  basePath: INTEGRATIONS_ROUTES.hub,
  icon: Plug,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.INTEGRATION),
  accessPermissions: [PERMISSIONS.INTEGRATION.MANAGE],
  navigation: [
    {
      key: 'integrations.hub',
      label: 'Integrations Hub',
      path: INTEGRATIONS_ROUTES.hub,
      icon: Plug,
      permission: PERMISSIONS.INTEGRATION.MANAGE,
    },
  ],
  routes: () => import('./routes/integrations.routes'),
});
