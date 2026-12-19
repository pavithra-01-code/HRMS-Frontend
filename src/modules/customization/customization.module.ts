import { Palette, Puzzle, Workflow } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { CUSTOMIZATION_ROUTES } from './constants/customization.constants';

/** SA-15 Theme & Branding, SA-16 Add-ons & Custom Modules and SA-5 Workflow Builder. */
export const customizationModule = defineModule({
  key: 'customization',
  name: 'Customization',
  description: 'Branding, add-ons, custom modules and approval workflows.',
  basePath: CUSTOMIZATION_ROUTES.branding,
  icon: Palette,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.CUSTOMIZATION),
  accessPermissions: [
    PERMISSIONS.CUSTOMIZATION.MANAGE_BRANDING,
    PERMISSIONS.CUSTOMIZATION.MANAGE_ADDONS,
    PERMISSIONS.CUSTOMIZATION.MANAGE_WORKFLOWS,
  ],
  navigation: [
    {
      key: 'customization.branding',
      label: 'Theme & Branding',
      path: CUSTOMIZATION_ROUTES.branding,
      icon: Palette,
      permission: PERMISSIONS.CUSTOMIZATION.MANAGE_BRANDING,
    },
    {
      key: 'customization.add-ons',
      label: 'Add-ons & Custom Modules',
      path: CUSTOMIZATION_ROUTES.addOns,
      icon: Puzzle,
      permission: PERMISSIONS.CUSTOMIZATION.MANAGE_ADDONS,
    },
    {
      key: 'customization.workflows',
      label: 'Workflow Builder',
      path: CUSTOMIZATION_ROUTES.workflows,
      icon: Workflow,
      permission: PERMISSIONS.CUSTOMIZATION.MANAGE_WORKFLOWS,
    },
  ],
  routes: () => import('./routes/customization.routes'),
});
