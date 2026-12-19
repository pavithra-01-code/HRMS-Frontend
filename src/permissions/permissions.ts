import type { Permission, PermissionCheck } from './permission.types';

/**
 * Permission catalog: `<resource>.<action>`. The backend is the source of truth for grants;
 * this catalog is the typed contract the UI checks against. Never use permission literals elsewhere.
 *
 * Reads are scoped: `view-all` (HR), `view-department` (Manager), `view-team` (Team Lead);
 * the backend filters data to the scope. A module's group is added when the module is built;
 * the full plan per screen is in docs/product/screen-map.md.
 */
export const PERMISSIONS = {
  DASHBOARD: {
    VIEW: 'dashboard.view',
    /** Organisation-wide figures on the home: attendance, absence, hiring, leave requests. */
    VIEW_ORGANISATION: 'dashboard.view-organisation',
  },
  EMPLOYEE: {
    VIEW_ALL: 'employee.view-all',
    VIEW_DEPARTMENT: 'employee.view-department',
    VIEW_TEAM: 'employee.view-team',
    CREATE: 'employee.create',
    EDIT: 'employee.edit',
    DELETE: 'employee.delete',
    IMPORT: 'employee.import',
    EXPORT: 'employee.export',
    VIEW_SALARY: 'employee.view-salary',
    CONFIRM: 'employee.confirm',
    TRANSFER: 'employee.transfer',
  },
  APPROVAL: {
    VIEW_ALL: 'approval.view-all',
    ACT: 'approval.act',
  },
  ORGANIZATION: {
    VIEW: 'organization.view',
    MANAGE: 'organization.manage',
  },
  DOCUMENT: {
    MANAGE: 'document.manage',
  },
  RECRUITMENT: {
    MANAGE: 'recruitment.manage',
    MANAGE_OFFERS: 'offer.manage',
  },
  ONBOARDING: {
    MANAGE: 'onboarding.manage',
  },
  OFFBOARDING: {
    MANAGE: 'offboarding.manage',
  },
  ATTENDANCE: {
    VIEW_ALL: 'attendance.view-all',
    /** Correct a day by hand (regularise); kept on the audit trail. */
    MANAGE: 'attendance.manage',
  },
  SHIFT: {
    MANAGE: 'shift.manage',
  },
  LEAVE: {
    MANAGE_BALANCES: 'leave.manage-balances',
  },
  SPL: {
    VIEW_CONFIG: 'spl.view-config',
    MANAGE_POLICY: 'spl.manage-policy',
    MANAGE_ELIGIBILITY: 'spl.manage-eligibility',
    GRANT_ENTITLEMENT: 'spl.grant-entitlement',
    TRANSFER: 'spl.transfer',
    VIEW_OWN_HISTORY: 'spl.view-own-history',
    VIEW_ORG_HISTORY: 'spl.view-org-history',
    REVERSE_TRANSFER: 'spl.reverse-transfer',
    APPROVE_TRANSFER: 'spl.approve-transfer',
    VIEW_REPORTS: 'spl.view-reports',
  },
  HOLIDAY: {
    MANAGE: 'holiday.manage',
  },
  PAYROLL: {
    VIEW: 'payroll.view',
    PROCESS: 'payroll.process',
    /** Salary structures, components and statutory settings (Settings → Payroll Config). */
    CONFIGURE: 'payroll.configure',
  },
  /** Multi-country Global Payroll hub — independent of India V1 payroll ops. */
  GLOBAL_PAYROLL: {
    VIEW: 'global-payroll.view',
    CONFIGURE: 'global-payroll.configure',
    HR_APPROVE: 'global-payroll.hr-approve',
    FINANCE_APPROVE: 'global-payroll.finance-approve',
  },
  /** Configurable multi-country Global Onboarding — independent of existing Onboarding. */
  GLOBAL_ONBOARDING: {
    VIEW: 'global-onboarding.view',
    CONFIGURE: 'global-onboarding.configure',
  },
  LOAN: {
    VIEW: 'loan.view',
    APPLY: 'loan.apply',
    MANAGE: 'loan.manage',
    APPROVE: 'loan.approve',
    DISBURSE: 'loan.disburse',
    LEDGER: 'loan.ledger',
    RECONCILE: 'loan.reconcile',
    REPORT: 'loan.report',
  },
  PERFORMANCE: {
    MANAGE_CYCLES: 'performance.manage-cycles',
  },
  LEARNING: {
    MANAGE: 'learning.manage',
  },
  ENGAGEMENT: {
    MANAGE_SURVEYS: 'survey.manage',
  },
  HELPDESK: {
    RESOLVE: 'helpdesk.resolve',
  },
  COMMUNICATIONS: {
    MANAGE_ANNOUNCEMENTS: 'announcement.manage',
    MANAGE_POLICIES: 'policy.manage',
  },
  REPORT: {
    VIEW: 'report.view',
    BUILD: 'report.build',
  },
  BILLING: {
    MANAGE: 'billing.manage',
  },
  INTEGRATION: {
    MANAGE: 'integration.manage',
  },
  CUSTOMIZATION: {
    MANAGE_BRANDING: 'branding.manage',
    MANAGE_ADDONS: 'addon.manage',
    MANAGE_WORKFLOWS: 'workflow.manage',
  },
  ACCESS: {
    MANAGE_ROLES: 'role.manage',
    MANAGE_USERS: 'user.manage',
    MANAGE_FIELD_SECURITY: 'field-security.manage',
    /** Read-only, recorded sessions as another user. */
    IMPERSONATE: 'user.impersonate',
  },
  AUDIT: {
    VIEW: 'audit.view',
  },
  PRIVACY: {
    MANAGE: 'privacy.manage',
  },
  AI: {
    MANAGE_POLICIES: 'ai.manage-policies',
  },
  ANALYTICS: {
    VIEW_ALL: 'analytics.view-all',
    FORECAST: 'analytics.forecast',
  },
  SYSTEM: {
    VIEW: 'system.view',
    MANAGE: 'system.manage',
  },
  TIME_CONFIG: {
    MANAGE: 'time-config.manage',
  },
  EMS: {
    VIEW_DASHBOARD: 'ems.view-dashboard',
    VIEW_SELF: 'ems.view-self',
    VIEW_TEAM: 'ems.view-team',
    VIEW_ORGANIZATION: 'ems.view-organization',
    VIEW_SCREENSHOTS: 'ems.view-screenshots',
    VIEW_REPORTS: 'ems.view-reports',
    MANAGE_DEVICES: 'ems.manage-devices',
    CONFIGURE: 'ems.configure',
  },
} as const;

export const WILDCARD_ALL = '*';

export interface PermissionContext {
  granted: ReadonlySet<string>;
  bypass?: boolean;
  wildcards?: boolean;
}

/** True when `permission` is granted directly, via "<resource>.*", or via "*". */
export function hasPermission(
  { granted, bypass = false, wildcards = true }: PermissionContext,
  permission: Permission,
): boolean {
  if (bypass || granted.has(permission)) return true;
  if (!wildcards) return false;
  if (granted.has(WILDCARD_ALL)) return true;
  const resource = permission.slice(0, permission.indexOf('.'));
  return granted.has(`${resource}.*`);
}

export function hasAnyPermission(
  context: PermissionContext,
  permissions: readonly Permission[],
): boolean {
  return permissions.some((permission) => hasPermission(context, permission));
}

export function hasAllPermissions(
  context: PermissionContext,
  permissions: readonly Permission[],
): boolean {
  return permissions.every((permission) => hasPermission(context, permission));
}

/** Evaluates a declarative check; an empty check always passes. */
export function checkPermission(context: PermissionContext, check: PermissionCheck): boolean {
  if (check.permission && !hasPermission(context, check.permission)) return false;
  if (check.anyOf && check.anyOf.length > 0 && !hasAnyPermission(context, check.anyOf))
    return false;
  if (check.allOf && !hasAllPermissions(context, check.allOf)) return false;
  return true;
}
