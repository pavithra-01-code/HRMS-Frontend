import { ROLES } from '@/constants/role.constants';
import { PERMISSIONS } from '@/permissions/permissions';

import { ORGANISATION_DASHBOARD, hrAdminRole } from '../hr-admin/hr-admin.role';
import type { RoleDefinition } from '../role.types';

const { DASHBOARD, GLOBAL_PAYROLL, PAYROLL, APPROVAL, EMPLOYEE } = PERMISSIONS;

/**
 * Finance workspace — same People / Global Payroll shell as HR Admin so Run Desk and
 * loan/finance queues stay reachable. Actions remain permission-gated (FinanceApprove).
 */
export const financeRole: RoleDefinition = {
  id: ROLES.FINANCE,
  name: 'Finance',
  level: 1,
  permissions: [
    DASHBOARD.VIEW,
    DASHBOARD.VIEW_ORGANISATION,
    EMPLOYEE.VIEW_ALL,
    EMPLOYEE.VIEW_SALARY,
    APPROVAL.VIEW_ALL,
    PAYROLL.VIEW,
    GLOBAL_PAYROLL.VIEW,
    GLOBAL_PAYROLL.FINANCE_APPROVE,
  ],
  screens: hrAdminRole.screens,
  navigation: hrAdminRole.navigation,
  dashboard: ORGANISATION_DASHBOARD,
};
