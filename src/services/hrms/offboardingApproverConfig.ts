import { apiGet, apiPost, apiPut } from './client';

const root = '/api/v1/offboarding-approver-config';

export type ApproverSettings = {
  id: string;
  parallelApprovalEnabled: boolean;
  approvalMode: string;
  departmentHeadAssignmentMethod: string;
  reportingManagerMandatory: boolean;
  departmentHeadMandatory: boolean;
  hrApprovalMandatory: boolean;
  overallApprovalRule: string;
  rejectionRule: string;
  returnRule: string;
  duplicateApproverPolicy: string;
  enableApprovalReminders: boolean;
  firstReminderAfterHours: number;
  repeatReminderIntervalHours: number;
  maximumReminderCount: number;
  escalateToBackup: boolean;
  escalateToHrOrSuperAdmin: boolean;
  notifyInApp: boolean;
  notifyEmail: boolean;
  configurationVersion: number;
  modifiedDate?: string | null;
  modifiedByName?: string | null;
};

export type ApproverRoleCard = {
  role: string;
  title: string;
  approverSource: string;
  assignmentMode: string;
  description: string;
};

export type ApproverLookupItem = { id: string; name: string; code?: string | null };
export type ApproverEmployee = {
  id: string;
  employeeCode: string;
  name: string;
  designation?: string | null;
};

export type DeptHeadMapping = {
  id: string;
  departmentId: string;
  departmentName: string;
  primaryApproverId: string;
  primaryApproverName: string;
  primaryEmployeeCode: string;
  primaryDesignation?: string | null;
  backupApproverId?: string | null;
  backupApproverName?: string | null;
  backupEmployeeCode?: string | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
  status: string;
  remarks?: string | null;
};

export type HrApproverMapping = {
  id: string;
  coverageType: string;
  departmentId?: string | null;
  departmentName?: string | null;
  entityId?: string | null;
  entityName?: string | null;
  primaryApproverId: string;
  primaryApproverName: string;
  primaryEmployeeCode: string;
  primaryDesignation?: string | null;
  backupApproverId?: string | null;
  backupApproverName?: string | null;
  backupEmployeeCode?: string | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
  status: string;
  remarks?: string | null;
};

export type ApproverValidationIssue = {
  category: string;
  severity: string;
  code: string;
  message: string;
  departmentName?: string | null;
  departmentId?: string | null;
};

export type ApproverValidationSummary = {
  totalDepartments: number;
  fullyConfiguredDepartments: number;
  incompleteDepartments: number;
  configurationConflicts: number;
  eligibleApprovalMappings: number;
  issues: ApproverValidationIssue[];
};

export const offboardingApproverConfigApi = {
  settings: () => apiGet<ApproverSettings>(`${root}/settings`),
  saveSettings: (body: Partial<ApproverSettings>) => apiPut<ApproverSettings>(`${root}/settings`, body),
  roles: () => apiGet<ApproverRoleCard[]>(`${root}/roles`),
  lookups: () =>
    apiGet<{
      departments: ApproverLookupItem[];
      employees: ApproverEmployee[];
      companies: ApproverLookupItem[];
    }>(`${root}/lookups`),
  departmentHeads: (filters?: { search?: string; status?: string }) =>
    apiGet<DeptHeadMapping[]>(
      `${root}/department-heads${qs(filters)}`,
    ),
  createDepartmentHead: (body: unknown) => apiPost<DeptHeadMapping>(`${root}/department-heads`, body),
  updateDepartmentHead: (id: string, body: unknown) =>
    apiPut<DeptHeadMapping>(`${root}/department-heads/${id}`, body),
  deactivateDepartmentHead: (id: string, remarks?: string) =>
    apiPost<DeptHeadMapping>(`${root}/department-heads/${id}/deactivate`, { remarks }),
  hrApprovers: (filters?: { search?: string; status?: string }) =>
    apiGet<HrApproverMapping[]>(`${root}/hr-approvers${qs(filters)}`),
  createHrApprover: (body: unknown) => apiPost<HrApproverMapping>(`${root}/hr-approvers`, body),
  updateHrApprover: (id: string, body: unknown) => apiPut<HrApproverMapping>(`${root}/hr-approvers/${id}`, body),
  deactivateHrApprover: (id: string, remarks?: string) =>
    apiPost<HrApproverMapping>(`${root}/hr-approvers/${id}/deactivate`, { remarks }),
  validate: () => apiPost<ApproverValidationSummary>(`${root}/validate`, {}),
};

export const offboardingApproverConfigKeys = {
  all: ['offboarding-approver-config'] as const,
  settings: ['offboarding-approver-config', 'settings'] as const,
  roles: ['offboarding-approver-config', 'roles'] as const,
  lookups: ['offboarding-approver-config', 'lookups'] as const,
  departmentHeads: (filters: Record<string, string | undefined>) =>
    ['offboarding-approver-config', 'department-heads', filters] as const,
  hrApprovers: (filters: Record<string, string | undefined>) =>
    ['offboarding-approver-config', 'hr-approvers', filters] as const,
  validation: ['offboarding-approver-config', 'validation'] as const,
};

function qs(filters?: { search?: string; status?: string }) {
  const query = new URLSearchParams();
  if (filters?.search) query.set('search', filters.search);
  if (filters?.status) query.set('status', filters.status);
  const value = query.toString();
  return value ? `?${value}` : '';
}
