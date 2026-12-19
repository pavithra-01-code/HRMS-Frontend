import { HandCoins } from 'lucide-react';
import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';
import { LOANS_ADVANCES_ROUTES } from './constants/loansAdvances.constants';

export const loansAdvancesModule = defineModule({
  key: 'loans-advances',
  name: 'Loans & Advances',
  description:
    'Company loans, salary advances, eligibility policies, multi-tier approvals, disbursement, and automated payroll recovery.',
  basePath: LOANS_ADVANCES_ROUTES.root,
  icon: HandCoins,
  enabledByDefault: true,
  permissions: [
    PERMISSIONS.LOAN.VIEW,
    PERMISSIONS.LOAN.APPLY,
    PERMISSIONS.LOAN.MANAGE,
    PERMISSIONS.LOAN.APPROVE,
    PERMISSIONS.LOAN.DISBURSE,
    PERMISSIONS.LOAN.LEDGER,
    PERMISSIONS.LOAN.RECONCILE,
    PERMISSIONS.LOAN.REPORT,
  ],
  accessPermissions: [
    PERMISSIONS.LOAN.VIEW,
    PERMISSIONS.LOAN.APPLY,
    PERMISSIONS.LOAN.MANAGE,
    PERMISSIONS.LOAN.APPROVE,
    PERMISSIONS.LOAN.DISBURSE,
  ],
  navigation: [
    {
      key: 'loans-advances.policies',
      label: 'Loan Policies',
      path: LOANS_ADVANCES_ROUTES.superAdmin.policies,
      permission: PERMISSIONS.LOAN.MANAGE,
    },
    {
      key: 'loans-advances.available',
      label: 'Available Loans',
      path: LOANS_ADVANCES_ROUTES.employee.availablePolicies,
      permission: PERMISSIONS.LOAN.APPLY,
    },
    {
      key: 'loans-advances.my-applications',
      label: 'My Applications',
      path: LOANS_ADVANCES_ROUTES.employee.myApplications,
      permission: PERMISSIONS.LOAN.VIEW,
    },
    {
      key: 'loans-advances.my-loans',
      label: 'My Active Loans',
      path: LOANS_ADVANCES_ROUTES.employee.myLoans,
      permission: PERMISSIONS.LOAN.VIEW,
    },
    {
      key: 'loans-advances.hr-queue',
      label: 'HR Loan Queue',
      path: LOANS_ADVANCES_ROUTES.hrAdmin.queue,
      permission: PERMISSIONS.LOAN.APPROVE,
    },
    {
      key: 'loans-advances.finance-queue',
      label: 'Finance Approvals',
      path: LOANS_ADVANCES_ROUTES.finance.queue,
      permission: PERMISSIONS.LOAN.APPROVE,
    },
    {
      key: 'loans-advances.disbursements',
      label: 'Disbursement Queue',
      path: LOANS_ADVANCES_ROUTES.finance.disbursements,
      permission: PERMISSIONS.LOAN.DISBURSE,
    },
    {
      key: 'loans-advances.ledger',
      label: 'Loan Ledger',
      path: LOANS_ADVANCES_ROUTES.finance.ledger,
      permission: PERMISSIONS.LOAN.LEDGER,
    },
    {
      key: 'loans-advances.reconciliation',
      label: 'Reconciliation & Ledger',
      path: LOANS_ADVANCES_ROUTES.finance.reconciliation,
      permission: PERMISSIONS.LOAN.RECONCILE,
    },
    {
      key: 'loans-advances.reports',
      label: 'Reports',
      path: LOANS_ADVANCES_ROUTES.finance.reports,
      permission: PERMISSIONS.LOAN.REPORT,
    },
    {
      key: 'loans-advances.payroll-preview',
      label: 'Loan Recovery Preview',
      path: LOANS_ADVANCES_ROUTES.payroll.preview,
      permission: PERMISSIONS.PAYROLL.PROCESS,
    },
    {
      key: 'loans-advances.audit',
      label: 'Audit Log',
      path: LOANS_ADVANCES_ROUTES.superAdmin.audit,
      permission: PERMISSIONS.LOAN.MANAGE,
    },
  ],
  routes: () => import('./routes/loansAdvances.routes'),
});
