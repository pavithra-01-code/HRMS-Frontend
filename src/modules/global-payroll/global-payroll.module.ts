import { Globe2 } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { GLOBAL_PAYROLL_ROUTES } from './constants/globalPayroll.constants';

export const globalPayrollModule = defineModule({
  key: 'global-payroll',
  name: 'Global Payroll',
  description:
    'Multi-country payroll configuration and processing hub. Independent of India V1 payroll.',
  basePath: GLOBAL_PAYROLL_ROUTES.overview,
  icon: Globe2,
  enabledByDefault: true,
  featureFlag: 'globalPayroll',
  permissions: [PERMISSIONS.GLOBAL_PAYROLL.VIEW, PERMISSIONS.GLOBAL_PAYROLL.CONFIGURE],
  accessPermissions: [PERMISSIONS.GLOBAL_PAYROLL.VIEW, PERMISSIONS.GLOBAL_PAYROLL.CONFIGURE],
  navigation: [
    {
      key: 'global-payroll.overview',
      label: 'Overview',
      path: GLOBAL_PAYROLL_ROUTES.overview,
      permission: PERMISSIONS.GLOBAL_PAYROLL.VIEW,
    },
    {
      key: 'global-payroll.payroll-setup',
      label: 'Payroll Setup',
      path: GLOBAL_PAYROLL_ROUTES.payrollSetup,
      permission: PERMISSIONS.GLOBAL_PAYROLL.CONFIGURE,
    },
    {
      key: 'global-payroll.run-desk',
      label: 'Run Payroll Desk',
      path: GLOBAL_PAYROLL_ROUTES.runDesk,
      permission: PERMISSIONS.GLOBAL_PAYROLL.VIEW,
    },
    {
      key: 'global-payroll.release-payslip',
      label: 'Release Payslip',
      path: GLOBAL_PAYROLL_ROUTES.payslips,
      permission: PERMISSIONS.GLOBAL_PAYROLL.VIEW,
    },
    {
      key: 'global-payroll.reports',
      label: 'Reports & Audit',
      path: GLOBAL_PAYROLL_ROUTES.reports,
      permission: PERMISSIONS.GLOBAL_PAYROLL.VIEW,
    },
  ],
  routes: () => import('./routes/globalPayroll.routes'),
});
