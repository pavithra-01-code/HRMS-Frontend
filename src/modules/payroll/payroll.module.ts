import { Wallet } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { PAYROLL_ROUTES } from './constants/payroll.constants';

/** HR-17 Payroll Run: the monthly run from inputs to bank transfer, payslips and statutory dues. */
export const payrollModule = defineModule({
  key: 'payroll',
  name: 'Payroll',
  description: 'Monthly payroll processing, payslips and statutory dues.',
  basePath: PAYROLL_ROUTES.run,
  icon: Wallet,
  enabledByDefault: true,
  featureFlag: 'payroll',
  permissions: Object.values(PERMISSIONS.PAYROLL),
  accessPermissions: [PERMISSIONS.PAYROLL.PROCESS],
  navigation: [
    {
      key: 'payroll.run',
      label: 'Payroll Run',
      path: PAYROLL_ROUTES.run,
      permission: PERMISSIONS.PAYROLL.PROCESS,
    },
  ],
  routes: () => import('./routes/payroll.routes'),
});
