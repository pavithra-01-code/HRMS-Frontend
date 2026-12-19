import type { StatusTone } from '@/components/common/StatusBadge';
import type { Option } from '@/types/common/common.types';
import type { WorkflowConfig } from '@/types/client/client.types';

export const APPROVER_TYPES = [
  'REPORTING_MANAGER',
  'DEPARTMENT_HEAD',
  'HR_ADMIN',
  'SPECIFIC_ROLE',
  'FINANCE',
] as const;
export type ApproverType = (typeof APPROVER_TYPES)[number];

export const APPROVER_TYPE_LABELS: Record<ApproverType, string> = {
  REPORTING_MANAGER: 'Reporting manager',
  DEPARTMENT_HEAD: 'Department head',
  HR_ADMIN: 'HR admin',
  SPECIFIC_ROLE: 'Specific role',
  FINANCE: 'Finance',
};

export const APPROVER_TYPE_OPTIONS: Option[] = APPROVER_TYPES.map((type) => ({
  value: type,
  label: APPROVER_TYPE_LABELS[type],
}));

/** Escalations go to a team, not a named role. */
export const ESCALATION_TARGETS = [
  'REPORTING_MANAGER',
  'DEPARTMENT_HEAD',
  'HR_ADMIN',
  'FINANCE',
] as const satisfies readonly ApproverType[];

export const ESCALATION_TARGET_OPTIONS: Option[] = ESCALATION_TARGETS.map((type) => ({
  value: type,
  label: APPROVER_TYPE_LABELS[type],
}));

export const APPROVER_ROLES = [
  'CFO',
  'CHRO',
  'BUSINESS_HEAD',
  'PAYROLL_MANAGER',
  'TA_LEAD',
  'IT_ASSET_MANAGER',
] as const;
export type ApproverRole = (typeof APPROVER_ROLES)[number];

export const APPROVER_ROLE_LABELS: Record<ApproverRole, string> = {
  CFO: 'Chief Financial Officer',
  CHRO: 'Chief People Officer',
  BUSINESS_HEAD: 'Business unit head',
  PAYROLL_MANAGER: 'Payroll manager',
  TA_LEAD: 'Talent acquisition lead',
  IT_ASSET_MANAGER: 'IT asset manager',
};

export const APPROVER_ROLE_OPTIONS: Option[] = APPROVER_ROLES.map((role) => ({
  value: role,
  label: APPROVER_ROLE_LABELS[role],
}));

export const CONDITION_UNITS = ['CURRENCY', 'DAYS', 'HOURS', 'COUNT', 'PERCENT'] as const;
export type ConditionUnit = (typeof CONDITION_UNITS)[number];

export const CONDITION_FIELDS = [
  'AMOUNT',
  'LEAVE_DAYS',
  'OVERTIME_HOURS',
  'REQUESTS_THIS_MONTH',
  'NOTICE_SHORTFALL_DAYS',
  'ANNUAL_CTC',
  'PAYROLL_VARIANCE',
] as const;
export type ConditionField = (typeof CONDITION_FIELDS)[number];

export const CONDITION_FIELD_META: Record<ConditionField, { label: string; unit: ConditionUnit }> =
  {
    AMOUNT: { label: 'Amount', unit: 'CURRENCY' },
    LEAVE_DAYS: { label: 'Leave days', unit: 'DAYS' },
    OVERTIME_HOURS: { label: 'Overtime hours', unit: 'HOURS' },
    REQUESTS_THIS_MONTH: { label: 'Requests this month', unit: 'COUNT' },
    NOTICE_SHORTFALL_DAYS: { label: 'Notice shortfall', unit: 'DAYS' },
    ANNUAL_CTC: { label: 'Annual CTC', unit: 'CURRENCY' },
    PAYROLL_VARIANCE: { label: 'Variance vs last month', unit: 'PERCENT' },
  };

export const CONDITION_OPERATORS = ['GT', 'GTE', 'LT', 'EQ'] as const;
export type ConditionOperator = (typeof CONDITION_OPERATORS)[number];

export const CONDITION_OPERATOR_SYMBOLS: Record<ConditionOperator, string> = {
  GT: '>',
  GTE: '≥',
  LT: '<',
  EQ: '=',
};

export const CONDITION_OPERATOR_OPTIONS: Option[] = CONDITION_OPERATORS.map((operator) => ({
  value: operator,
  label: CONDITION_OPERATOR_SYMBOLS[operator],
}));

export const WORKFLOW_TRIGGERS = [
  'LEAVE_REQUEST',
  'EXPENSE_CLAIM',
  'ATTENDANCE_REGULARIZATION',
  'OVERTIME_REQUEST',
  'RESIGNATION',
  'OFFER',
  'ASSET_REQUEST',
  'PAYROLL_RUN',
] as const;
export type WorkflowTrigger = (typeof WORKFLOW_TRIGGERS)[number];

export const WORKFLOW_TRIGGER_META: Record<
  WorkflowTrigger,
  { label: string; conditionFields: readonly ConditionField[] }
> = {
  LEAVE_REQUEST: { label: 'Leave request submitted', conditionFields: ['LEAVE_DAYS'] },
  EXPENSE_CLAIM: { label: 'Expense claim submitted', conditionFields: ['AMOUNT'] },
  ATTENDANCE_REGULARIZATION: {
    label: 'Regularisation requested',
    conditionFields: ['REQUESTS_THIS_MONTH'],
  },
  OVERTIME_REQUEST: { label: 'Overtime logged', conditionFields: ['OVERTIME_HOURS', 'AMOUNT'] },
  RESIGNATION: { label: 'Resignation submitted', conditionFields: ['NOTICE_SHORTFALL_DAYS'] },
  OFFER: { label: 'Offer drafted', conditionFields: ['ANNUAL_CTC'] },
  ASSET_REQUEST: { label: 'Asset requested', conditionFields: ['AMOUNT'] },
  PAYROLL_RUN: { label: 'Payroll run computed', conditionFields: ['PAYROLL_VARIANCE', 'AMOUNT'] },
};

export const WORKFLOW_STATUSES = ['ACTIVE', 'DRAFT'] as const;
export type WorkflowStatus = (typeof WORKFLOW_STATUSES)[number];

export const WORKFLOW_STATUS_META: Record<WorkflowStatus, { label: string; tone: StatusTone }> = {
  ACTIVE: { label: 'Active', tone: 'success' },
  DRAFT: { label: 'Draft', tone: 'warning' },
};

export type WorkflowConfigKey = keyof WorkflowConfig;
type ConfigApprover = WorkflowConfig['leaveApproval']['levels'][number];

export const CONFIG_APPROVER_LABELS: Record<ConfigApprover, string> = {
  TEAM_LEAD: 'Team lead',
  MANAGER: 'Manager',
  HR_ADMIN: 'HR admin',
};

/** How the client configuration's approval levels map onto builder approvers. */
export const CONFIG_APPROVER_STEP: Record<ConfigApprover, ApproverType> = {
  TEAM_LEAD: 'REPORTING_MANAGER',
  MANAGER: 'DEPARTMENT_HEAD',
  HR_ADMIN: 'HR_ADMIN',
};

export const WORKFLOW_LIMITS = { maxSteps: 8, maxSlaHours: 720 } as const;
