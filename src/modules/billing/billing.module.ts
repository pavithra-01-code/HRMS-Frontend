import { CreditCard } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { BILLING_ROUTES } from './constants/billing.constants';

/** SA-3 Licences & Billing: the subscription, seat licences, usage and invoices. */
export const billingModule = defineModule({
  key: 'billing',
  name: 'Licences & Billing',
  description: 'Subscription plan, seat licences, usage and invoices.',
  basePath: BILLING_ROUTES.home,
  icon: CreditCard,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.BILLING),
  accessPermissions: [PERMISSIONS.BILLING.MANAGE],
  navigation: [
    {
      key: 'billing.home',
      label: 'Licences & Billing',
      path: BILLING_ROUTES.home,
      icon: CreditCard,
      permission: PERMISSIONS.BILLING.MANAGE,
    },
  ],
  routes: () => import('./routes/billing.routes'),
});
