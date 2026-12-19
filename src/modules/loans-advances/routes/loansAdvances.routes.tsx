import type { RouteObject } from 'react-router';
import type { AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const routes: RouteObject[] = [
  // Super Admin
  {
    path: 'policies',
    handle: {
      permission: PERMISSIONS.LOAN.MANAGE,
      breadcrumb: 'Loan Policies',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const { default: Component } = await import('../pages/super-admin/LoanPoliciesPage');
      return { Component };
    },
  },
  {
    path: 'simulator',
    handle: {
      permission: PERMISSIONS.LOAN.MANAGE,
      breadcrumb: 'Policy Simulator',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const { default: Component } = await import('../pages/super-admin/PolicySimulatorPage');
      return { Component };
    },
  },
  {
    path: 'audit',
    handle: {
      permission: PERMISSIONS.LOAN.MANAGE,
      breadcrumb: 'Policy Audit',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const { default: Component } = await import('../pages/super-admin/PolicyAuditPage');
      return { Component };
    },
  },

  // Employee Self-Service
  {
    path: 'available-policies',
    handle: {
      permission: PERMISSIONS.LOAN.APPLY,
      breadcrumb: 'Available Loans',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const { default: Component } = await import('../pages/employee/AvailablePoliciesPage');
      return { Component };
    },
  },
  {
    path: 'available',
    handle: {
      permission: PERMISSIONS.LOAN.APPLY,
      breadcrumb: 'Available Loans',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const { default: Component } = await import('../pages/employee/AvailablePoliciesPage');
      return { Component };
    },
  },
  {
    path: 'my-applications',
    handle: {
      permission: PERMISSIONS.LOAN.VIEW,
      breadcrumb: 'My Applications',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const { default: Component } = await import('../pages/employee/MyApplicationsPage');
      return { Component };
    },
  },
  {
    path: 'applications',
    handle: {
      permission: PERMISSIONS.LOAN.VIEW,
      breadcrumb: 'My Applications',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const { default: Component } = await import('../pages/employee/MyApplicationsPage');
      return { Component };
    },
  },
  {
    path: 'my-loans',
    handle: {
      permission: PERMISSIONS.LOAN.VIEW,
      breadcrumb: 'My Active Loans',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const { default: Component } = await import('../pages/employee/MyActiveLoansPage');
      return { Component };
    },
  },
  {
    path: 'active',
    handle: {
      permission: PERMISSIONS.LOAN.VIEW,
      breadcrumb: 'My Active Loans',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const { default: Component } = await import('../pages/employee/MyActiveLoansPage');
      return { Component };
    },
  },
  {
    path: 'statement',
    handle: {
      permission: PERMISSIONS.LOAN.VIEW,
      breadcrumb: 'Loan Statement',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const { default: Component } = await import('../pages/employee/LoanStatementPage');
      return { Component };
    },
  },

  // HR Admin
  {
    path: 'hr-queue',
    handle: {
      permission: PERMISSIONS.LOAN.APPROVE,
      breadcrumb: 'HR Review Desk',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const { default: Component } = await import('../pages/hr-admin/LoanRequestQueuePage');
      return { Component };
    },
  },
  {
    path: 'hr-history',
    handle: {
      permission: PERMISSIONS.LOAN.APPROVE,
      breadcrumb: 'HR Decision History',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const { default: Component } = await import('../pages/hr-admin/HrApprovalHistoryPage');
      return { Component };
    },
  },

  // Finance
  {
    path: 'finance-queue',
    handle: {
      permission: PERMISSIONS.LOAN.APPROVE,
      breadcrumb: 'Finance Approval Queue',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const { default: Component } = await import('../pages/finance/FinanceApprovalQueuePage');
      return { Component };
    },
  },
  {
    path: 'disbursement-queue',
    handle: {
      permission: PERMISSIONS.LOAN.DISBURSE,
      breadcrumb: 'Disbursement Queue',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const { default: Component } = await import('../pages/finance/LoanDisbursementQueuePage');
      return { Component };
    },
  },
  {
    path: 'ledger',
    handle: {
      permission: PERMISSIONS.LOAN.LEDGER,
      breadcrumb: 'Loan Ledger',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const { default: Component } = await import('../pages/finance/LoanLedgerPage');
      return { Component };
    },
  },
  {
    path: 'reconciliation',
    handle: {
      permission: PERMISSIONS.LOAN.RECONCILE,
      breadcrumb: 'Loan Reconciliation',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const { default: Component } = await import('../pages/finance/LoanReconciliationPage');
      return { Component };
    },
  },
  {
    path: 'reports',
    handle: {
      permission: PERMISSIONS.LOAN.REPORT,
      breadcrumb: 'Loan Reports',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const { default: Component } = await import('../pages/finance/LoanReportsPage');
      return { Component };
    },
  },

  // Payroll
  {
    path: 'payroll-preview',
    handle: {
      permission: PERMISSIONS.PAYROLL.PROCESS,
      breadcrumb: 'Loan Recovery Preview',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const { default: Component } = await import('../pages/payroll/PayrollLoanRecoveryPreviewPage');
      return { Component };
    },
  },
  {
    path: 'deduction-register',
    handle: {
      permission: PERMISSIONS.PAYROLL.VIEW,
      breadcrumb: 'Deduction Register',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const { default: Component } = await import('../pages/payroll/LoanDeductionRegisterPage');
      return { Component };
    },
  },
];

export default routes;
