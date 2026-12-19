import type { RouteObject } from 'react-router';

import type { AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import type { WorkspaceModuleKey } from '../constants/globalPayroll.constants';

const viewHandle = {
  permission: PERMISSIONS.GLOBAL_PAYROLL.VIEW,
} satisfies AppRouteHandle;

const configureHandle = {
  permission: PERMISSIONS.GLOBAL_PAYROLL.CONFIGURE,
} satisfies AppRouteHandle;

function workspaceRedirect(module: WorkspaceModuleKey) {
  return async () => {
    const { default: Redirect } = await import('../pages/GlobalPayrollWorkspaceRedirectPage');
    function Component() {
      return <Redirect module={module} />;
    }
    return { Component };
  };
}

const routes: RouteObject[] = [
  {
    path: 'global-payroll',
    handle: { breadcrumb: 'Global Payroll' } satisfies AppRouteHandle,
    children: [
      {
        index: true,
        handle: { ...viewHandle, breadcrumb: 'Overview' } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import('../pages/GlobalPayrollOverviewPage');
          return { Component };
        },
      },
      {
        path: 'overview',
        handle: { ...viewHandle, breadcrumb: 'Overview' } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import('../pages/GlobalPayrollOverviewPage');
          return { Component };
        },
      },
      {
        path: 'organizations',
        handle: { ...viewHandle, breadcrumb: 'Organizations' } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import('../pages/GlobalPayrollOrganizationsPage');
          return { Component };
        },
      },
      {
        path: 'legal-entities',
        handle: { ...viewHandle, breadcrumb: 'Legal Entities' } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import('../pages/GlobalPayrollLegalEntitiesPage');
          return { Component };
        },
      },
      {
        path: 'country-packs',
        handle: { ...viewHandle, breadcrumb: 'Country Packs' } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import('../pages/GlobalPayrollCountryPacksPage');
          return { Component };
        },
      },
      {
        path: 'demo-packages',
        handle: {
          ...configureHandle,
          breadcrumb: 'Demo Packages',
        } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import(
            '../pages/GlobalPayrollDemoPackagesPage'
          );
          return { Component };
        },
      },
      {
        path: 'configuration-workspace',
        handle: {
          ...configureHandle,
          breadcrumb: 'Payroll Setup',
        } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import(
            '../pages/GlobalPayrollConfigurationWorkspacePage'
          );
          return { Component };
        },
      },
      {
        path: 'payroll-setup',
        handle: {
          ...configureHandle,
          breadcrumb: 'Payroll Setup',
        } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import(
            '../pages/GlobalPayrollConfigurationWorkspacePage'
          );
          return { Component };
        },
      },
      // Streamlined workflow routes → Configuration Workspace tabs
      {
        path: 'components',
        handle: { ...viewHandle, breadcrumb: 'Global Components' } satisfies AppRouteHandle,
        lazy: workspaceRedirect('global-components'),
      },
      {
        path: 'statutory-rules',
        handle: { ...configureHandle, breadcrumb: 'Statutory Rules' } satisfies AppRouteHandle,
        lazy: workspaceRedirect('statutory-rules'),
      },
      {
        path: 'formula-builder',
        handle: { ...configureHandle, breadcrumb: 'Formula Builder' } satisfies AppRouteHandle,
        lazy: workspaceRedirect('formula-builder'),
      },
      {
        path: 'salary-structures',
        handle: { ...configureHandle, breadcrumb: 'Salary Structures' } satisfies AppRouteHandle,
        lazy: workspaceRedirect('salary-structures'),
      },
      {
        path: 'employee-payroll-setup',
        handle: {
          ...configureHandle,
          breadcrumb: 'Employee Payroll Setup',
        } satisfies AppRouteHandle,
        lazy: workspaceRedirect('employee-payroll-setup'),
      },
      {
        path: 'payroll-defaults',
        handle: { ...configureHandle, breadcrumb: 'Payroll Defaults' } satisfies AppRouteHandle,
        lazy: workspaceRedirect('payroll-defaults'),
      },
      {
        path: 'run-desk',
        handle: { ...configureHandle, breadcrumb: 'Payroll Run Desk' } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import('../pages/GlobalPayrollRunDeskPage');
          return { Component };
        },
      },
      {
        path: 'payslip-templates',
        handle: {
          ...configureHandle,
          breadcrumb: 'Document Configuration',
        } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import(
            '../pages/GlobalPayrollPayslipTemplatesPage'
          );
          return { Component };
        },
      },
      {
        path: 'payslip-templates/designer',
        handle: {
          ...configureHandle,
          breadcrumb: 'Payslip Template Designer',
        } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import(
            '../pages/GlobalPayrollPayslipTemplateDesignerPage'
          );
          return { Component };
        },
      },
      {
        path: 'payslips',
        handle: { ...viewHandle, breadcrumb: 'Payslips' } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import('../pages/GlobalPayrollPayslipsPage');
          return { Component };
        },
      },
      {
        path: 'reports',
        handle: { ...viewHandle, breadcrumb: 'Reports & Audit' } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import('../pages/GlobalPayrollReportsPage');
          return { Component };
        },
      },
      {
        path: 'audit',
        handle: { ...viewHandle, breadcrumb: 'Audit & Reconciliation' } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import('../pages/GlobalPayrollAuditPage');
          return { Component };
        },
      },
    ],
  },
];

export default routes;
