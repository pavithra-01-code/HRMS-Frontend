/**
 * Backend JWT permissions use `Module.Action` (e.g. `Employee.View`).
 * Frontend checks use kebab/dot codes (e.g. `employee.view-all`).
 * Expand backend grants into the frontend catalog so role screens do not 403
 * when the API already authorized the user.
 */
import { PERMISSIONS } from './permissions';

const P = PERMISSIONS;

/** Each backend token may unlock one or more UI permission codes. */
const BACKEND_TO_FRONTEND: Record<string, readonly string[]> = {
  'Organization.View': [P.ORGANIZATION.VIEW],
  'Organization.Create': [P.ORGANIZATION.MANAGE],
  'Organization.Edit': [P.ORGANIZATION.MANAGE],
  'Organization.Delete': [P.ORGANIZATION.MANAGE],
  'Organization.Approve': [P.ORGANIZATION.MANAGE],
  'Organization.Export': [P.ORGANIZATION.VIEW],
  // Legacy HRMS packs (HR Admin JWT still ships organization.read / organization.write).
  'Organization.Read': [P.ORGANIZATION.VIEW],
  'Organization.Write': [P.ORGANIZATION.MANAGE],
  'organization.read': [P.ORGANIZATION.VIEW],
  'organization.write': [P.ORGANIZATION.MANAGE],

  'Security.View': [P.ACCESS.MANAGE_ROLES, P.ACCESS.MANAGE_USERS, P.AUDIT.VIEW],
  'Security.Create': [P.ACCESS.MANAGE_ROLES, P.ACCESS.MANAGE_USERS],
  'Security.Edit': [P.ACCESS.MANAGE_ROLES, P.ACCESS.MANAGE_USERS, P.ACCESS.MANAGE_FIELD_SECURITY],
  'Security.Delete': [P.ACCESS.MANAGE_ROLES, P.ACCESS.MANAGE_USERS],
  'Security.Approve': [P.ACCESS.MANAGE_ROLES],
  'Security.Export': [P.AUDIT.VIEW],

  'Employee.View': [P.EMPLOYEE.VIEW_ALL, P.EMPLOYEE.VIEW_DEPARTMENT, P.EMPLOYEE.VIEW_TEAM, P.DASHBOARD.VIEW, P.DASHBOARD.VIEW_ORGANISATION],
  'Employee.Create': [P.EMPLOYEE.CREATE, P.EMPLOYEE.IMPORT],
  'Employee.Edit': [P.EMPLOYEE.EDIT, P.EMPLOYEE.CONFIRM, P.EMPLOYEE.TRANSFER],
  'Employee.Delete': [P.EMPLOYEE.DELETE],
  'Employee.Approve': [P.APPROVAL.VIEW_ALL, P.APPROVAL.ACT],
  'Employee.Export': [P.EMPLOYEE.EXPORT],
  // Legacy HRMS packs (HR Admin JWT still ships employees.read / employees.write).
  'Employees.Read': [
    P.EMPLOYEE.VIEW_ALL,
    P.EMPLOYEE.VIEW_DEPARTMENT,
    P.EMPLOYEE.VIEW_TEAM,
    P.DASHBOARD.VIEW,
    P.DASHBOARD.VIEW_ORGANISATION,
  ],
  'Employees.Write': [
    P.EMPLOYEE.CREATE,
    P.EMPLOYEE.IMPORT,
    P.EMPLOYEE.EDIT,
    P.EMPLOYEE.CONFIRM,
    P.EMPLOYEE.TRANSFER,
    P.EMPLOYEE.DELETE,
  ],
  'Employees.Export': [P.EMPLOYEE.EXPORT],
  'employees.read': [
    P.EMPLOYEE.VIEW_ALL,
    P.EMPLOYEE.VIEW_DEPARTMENT,
    P.EMPLOYEE.VIEW_TEAM,
    P.DASHBOARD.VIEW,
    P.DASHBOARD.VIEW_ORGANISATION,
  ],
  'employees.write': [
    P.EMPLOYEE.CREATE,
    P.EMPLOYEE.IMPORT,
    P.EMPLOYEE.EDIT,
    P.EMPLOYEE.CONFIRM,
    P.EMPLOYEE.TRANSFER,
    P.EMPLOYEE.DELETE,
  ],
  'employees.export': [P.EMPLOYEE.EXPORT],

  'Attendance.View': [P.ATTENDANCE.VIEW_ALL, P.DASHBOARD.VIEW],
  'Attendance.Create': [P.ATTENDANCE.MANAGE],
  'Attendance.Edit': [P.ATTENDANCE.MANAGE, P.SHIFT.MANAGE, P.TIME_CONFIG.MANAGE],
  'Attendance.Delete': [P.ATTENDANCE.MANAGE],
  'Attendance.Approve': [P.APPROVAL.ACT, P.APPROVAL.VIEW_ALL],
  'Attendance.Export': [P.ATTENDANCE.VIEW_ALL],

  'Leave.View': [P.LEAVE.MANAGE_BALANCES, P.HOLIDAY.MANAGE, P.DASHBOARD.VIEW],
  'Leave.Create': [P.LEAVE.MANAGE_BALANCES],
  'Leave.Edit': [P.LEAVE.MANAGE_BALANCES, P.HOLIDAY.MANAGE, P.TIME_CONFIG.MANAGE],
  'Leave.Delete': [P.LEAVE.MANAGE_BALANCES],
  'Leave.Approve': [P.APPROVAL.ACT],
  'Leave.Export': [P.LEAVE.MANAGE_BALANCES],

  'Spl.ViewConfig': [P.SPL.VIEW_CONFIG],
  'Spl.ManagePolicy': [P.SPL.MANAGE_POLICY, P.SPL.VIEW_CONFIG],
  'Spl.ManageEligibility': [P.SPL.MANAGE_ELIGIBILITY, P.SPL.VIEW_CONFIG],
  'Spl.GrantEntitlement': [P.SPL.GRANT_ENTITLEMENT, P.SPL.VIEW_CONFIG],
  'Spl.Transfer': [P.SPL.TRANSFER],
  'Spl.ViewOwnHistory': [P.SPL.VIEW_OWN_HISTORY],
  'Spl.ViewOrgHistory': [P.SPL.VIEW_ORG_HISTORY],
  'Spl.ReverseTransfer': [P.SPL.REVERSE_TRANSFER],
  'Spl.ApproveTransfer': [P.SPL.APPROVE_TRANSFER],
  'Spl.ViewReports': [P.SPL.VIEW_REPORTS],

  'Payroll.View': [P.PAYROLL.VIEW, P.EMPLOYEE.VIEW_SALARY, P.GLOBAL_PAYROLL.VIEW],
  'Payroll.Create': [P.PAYROLL.PROCESS, P.PAYROLL.CONFIGURE, P.GLOBAL_PAYROLL.VIEW, P.GLOBAL_PAYROLL.CONFIGURE],
  'Payroll.Edit': [P.PAYROLL.PROCESS, P.PAYROLL.CONFIGURE, P.GLOBAL_PAYROLL.VIEW, P.GLOBAL_PAYROLL.CONFIGURE],
  'Payroll.Delete': [P.PAYROLL.PROCESS, P.GLOBAL_PAYROLL.CONFIGURE],
  'Payroll.Approve': [P.PAYROLL.PROCESS, P.GLOBAL_PAYROLL.VIEW],
  'Payroll.Export': [P.PAYROLL.VIEW, P.GLOBAL_PAYROLL.VIEW],
  // Legacy / Remote HRMS packs still ship payroll.* kebab codes.
  'payroll.read': [P.PAYROLL.VIEW, P.EMPLOYEE.VIEW_SALARY, P.GLOBAL_PAYROLL.VIEW],
  'payroll.write': [P.PAYROLL.PROCESS, P.PAYROLL.CONFIGURE, P.GLOBAL_PAYROLL.VIEW, P.GLOBAL_PAYROLL.CONFIGURE],
  'payroll.process': [P.PAYROLL.PROCESS, P.GLOBAL_PAYROLL.VIEW, P.GLOBAL_PAYROLL.CONFIGURE],
  'payroll.view_full': [P.PAYROLL.VIEW, P.GLOBAL_PAYROLL.VIEW],
  'payroll.access': [P.PAYROLL.VIEW, P.GLOBAL_PAYROLL.VIEW],
  'GlobalPayroll.View': [P.GLOBAL_PAYROLL.VIEW],
  'GlobalPayroll.Configure': [P.GLOBAL_PAYROLL.CONFIGURE],
  'GlobalPayroll.HrApprove': [P.GLOBAL_PAYROLL.HR_APPROVE],
  'GlobalPayroll.FinanceApprove': [P.GLOBAL_PAYROLL.FINANCE_APPROVE],
  'global-payroll.view': [P.GLOBAL_PAYROLL.VIEW],
  'global-payroll.configure': [P.GLOBAL_PAYROLL.CONFIGURE],
  'global-payroll.hr-approve': [P.GLOBAL_PAYROLL.HR_APPROVE],
  'global-payroll.finance-approve': [P.GLOBAL_PAYROLL.FINANCE_APPROVE],

  'Onboarding.View': [P.ONBOARDING.MANAGE, P.GLOBAL_ONBOARDING.VIEW],
  'Onboarding.Create': [P.ONBOARDING.MANAGE, P.GLOBAL_ONBOARDING.VIEW],
  'Onboarding.Edit': [P.ONBOARDING.MANAGE, P.GLOBAL_ONBOARDING.VIEW],
  'Onboarding.Delete': [P.ONBOARDING.MANAGE, P.GLOBAL_ONBOARDING.VIEW],
  'Onboarding.Approve': [P.ONBOARDING.MANAGE, P.GLOBAL_ONBOARDING.VIEW],
  'Onboarding.Export': [P.ONBOARDING.MANAGE, P.GLOBAL_ONBOARDING.VIEW],
  'GlobalOnboarding.View': [P.GLOBAL_ONBOARDING.VIEW],
  'GlobalOnboarding.Configure': [P.GLOBAL_ONBOARDING.CONFIGURE],
  'global-onboarding.view': [P.GLOBAL_ONBOARDING.VIEW],
  'global-onboarding.configure': [P.GLOBAL_ONBOARDING.CONFIGURE],

  'Offboarding.View': [P.OFFBOARDING.MANAGE],
  'Offboarding.Create': [P.OFFBOARDING.MANAGE],
  'Offboarding.Edit': [P.OFFBOARDING.MANAGE],
  'Offboarding.Delete': [P.OFFBOARDING.MANAGE],
  'Offboarding.Approve': [P.OFFBOARDING.MANAGE],
  'Offboarding.ManageAssets': [P.OFFBOARDING.MANAGE],
  'Offboarding.ManageFeedback': [P.OFFBOARDING.MANAGE],
  'Offboarding.GenerateLetter': [P.OFFBOARDING.MANAGE],
  'Offboarding.ApproveLetter': [P.OFFBOARDING.MANAGE],
  'Offboarding.ManageSettlement': [P.OFFBOARDING.MANAGE],
  'Offboarding.RecordPayment': [P.OFFBOARDING.MANAGE],
  'Offboarding.ViewDeactivationReadiness': [P.OFFBOARDING.MANAGE],
  'Offboarding.DeactivateAccount': [P.OFFBOARDING.MANAGE],
  'Offboarding.Complete': [P.OFFBOARDING.MANAGE],
  'Offboarding.ApproveException': [P.OFFBOARDING.MANAGE],
  'Offboarding.Export': [P.OFFBOARDING.MANAGE],

  'Recruitment.View': [P.RECRUITMENT.MANAGE],
  'Recruitment.Create': [P.RECRUITMENT.MANAGE, P.RECRUITMENT.MANAGE_OFFERS],
  'Recruitment.Edit': [P.RECRUITMENT.MANAGE, P.RECRUITMENT.MANAGE_OFFERS],
  'Recruitment.Delete': [P.RECRUITMENT.MANAGE],
  'Recruitment.Approve': [P.RECRUITMENT.MANAGE_OFFERS],
  'Recruitment.Export': [P.RECRUITMENT.MANAGE],

  'Performance.View': [P.PERFORMANCE.MANAGE_CYCLES],
  'Performance.Create': [P.PERFORMANCE.MANAGE_CYCLES],
  'Performance.Edit': [P.PERFORMANCE.MANAGE_CYCLES],
  'Performance.Delete': [P.PERFORMANCE.MANAGE_CYCLES],
  'Performance.Approve': [P.PERFORMANCE.MANAGE_CYCLES],
  'Performance.Export': [P.PERFORMANCE.MANAGE_CYCLES],

  'Training.View': [P.LEARNING.MANAGE],
  'Training.Create': [P.LEARNING.MANAGE],
  'Training.Edit': [P.LEARNING.MANAGE],
  'Training.Delete': [P.LEARNING.MANAGE],
  'Training.Approve': [P.LEARNING.MANAGE],
  'Training.Export': [P.LEARNING.MANAGE],

  'HelpDesk.View': [P.HELPDESK.RESOLVE],
  'HelpDesk.Create': [P.HELPDESK.RESOLVE],
  'HelpDesk.Edit': [P.HELPDESK.RESOLVE],
  'HelpDesk.Delete': [P.HELPDESK.RESOLVE],
  'HelpDesk.Approve': [P.HELPDESK.RESOLVE],
  'HelpDesk.Export': [P.HELPDESK.RESOLVE],

  'Survey.View': [P.ENGAGEMENT.MANAGE_SURVEYS],
  'Survey.Create': [P.ENGAGEMENT.MANAGE_SURVEYS],
  'Survey.Edit': [P.ENGAGEMENT.MANAGE_SURVEYS],
  'Survey.Delete': [P.ENGAGEMENT.MANAGE_SURVEYS],
  'Survey.Approve': [P.ENGAGEMENT.MANAGE_SURVEYS],
  'Survey.Export': [P.ENGAGEMENT.MANAGE_SURVEYS],

  'Asset.View': [P.DOCUMENT.MANAGE],
  'Asset.Create': [P.DOCUMENT.MANAGE],
  'Asset.Edit': [P.DOCUMENT.MANAGE],
  'Asset.Delete': [P.DOCUMENT.MANAGE],
  'Asset.Approve': [P.DOCUMENT.MANAGE],
  'Asset.Export': [P.DOCUMENT.MANAGE],

  'Workflow.View': [P.CUSTOMIZATION.MANAGE_WORKFLOWS],
  'Workflow.Create': [P.CUSTOMIZATION.MANAGE_WORKFLOWS],
  'Workflow.Edit': [P.CUSTOMIZATION.MANAGE_WORKFLOWS],
  'Workflow.Delete': [P.CUSTOMIZATION.MANAGE_WORKFLOWS],
  'Workflow.Approve': [P.CUSTOMIZATION.MANAGE_WORKFLOWS],
  'Workflow.Export': [P.CUSTOMIZATION.MANAGE_WORKFLOWS],

  'Report.View': [P.REPORT.VIEW, P.ANALYTICS.VIEW_ALL],
  'Report.Create': [P.REPORT.BUILD],
  'Report.Edit': [P.REPORT.BUILD],
  'Report.Delete': [P.REPORT.BUILD],
  'Report.Approve': [P.REPORT.VIEW],
  'Report.Export': [P.REPORT.VIEW],

  'Settings.View': [P.SYSTEM.VIEW],
  'Settings.Create': [P.SYSTEM.MANAGE, P.COMMUNICATIONS.MANAGE_ANNOUNCEMENTS, P.COMMUNICATIONS.MANAGE_POLICIES],
  'Settings.Edit': [P.SYSTEM.MANAGE, P.COMMUNICATIONS.MANAGE_ANNOUNCEMENTS, P.COMMUNICATIONS.MANAGE_POLICIES],
  'Settings.Delete': [P.SYSTEM.MANAGE],
  'Settings.Approve': [P.SYSTEM.MANAGE],
  'Settings.Export': [P.SYSTEM.VIEW],

  'Expense.View': [P.PAYROLL.VIEW],
  'Expense.Create': [P.PAYROLL.PROCESS],
  'Expense.Edit': [P.PAYROLL.PROCESS],
  'Expense.Delete': [P.PAYROLL.PROCESS],
  'Expense.Approve': [P.PAYROLL.PROCESS],
  'Expense.Export': [P.PAYROLL.VIEW],
};

/** Expand raw API permission strings into the frontend catalog set. */
export function expandBackendPermissions(permissions: readonly string[]): Set<string> {
  const granted = new Set<string>();
  for (const raw of permissions) {
    if (!raw) continue;
    granted.add(raw);
    const lower = raw.toLowerCase();
    granted.add(lower);
    const aliases = BACKEND_TO_FRONTEND[raw] ?? BACKEND_TO_FRONTEND[toPascalDot(raw)];
    aliases?.forEach((code) => granted.add(code));
  }
  return granted;
}

function toPascalDot(value: string): string {
  return value
    .split('.')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('.');
}
