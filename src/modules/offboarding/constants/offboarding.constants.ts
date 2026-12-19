import type { StatusTone } from '@/components/common/StatusBadge';
import type { ID, Option } from '@/types/common/common.types';

export const OFFBOARDING_ENDPOINTS = {
  exits: '/offboarding',
  clearance: (exitId: ID, department: ID) => `/offboarding/${exitId}/clearances/${department}`,
  settlement: (exitId: ID) => `/offboarding/${exitId}/settlement`,
} as const;

export const OFFBOARDING_ROUTES = { list: '/offboarding' } as const;

export const EXIT_TYPES = ['RESIGNATION', 'TERMINATION', 'RETIREMENT', 'END_OF_CONTRACT'] as const;
export type ExitType = (typeof EXIT_TYPES)[number];

export const EXIT_TYPE_META: Record<ExitType, { label: string; tone: StatusTone }> = {
  RESIGNATION: { label: 'Resignation', tone: 'info' },
  TERMINATION: { label: 'Termination', tone: 'danger' },
  RETIREMENT: { label: 'Retirement', tone: 'violet' },
  END_OF_CONTRACT: { label: 'End of contract', tone: 'neutral' },
};

export const EXIT_TYPE_OPTIONS: Option[] = EXIT_TYPES.map((type) => ({
  value: type,
  label: EXIT_TYPE_META[type].label,
}));

export const EXIT_REASONS = [
  'Better opportunity',
  'Higher studies',
  'Relocation',
  'Personal reasons',
  'Career change',
  'Performance',
  'Policy violation',
  'Superannuation',
  'Contract completed',
] as const;

export const EXIT_REASON_OPTIONS: Option[] = EXIT_REASONS.map((reason) => ({
  value: reason,
  label: reason,
}));

export const EXIT_STAGES = ['NOTICE', 'CLEARANCE', 'SETTLEMENT', 'RELIEVED'] as const;
export type ExitStage = (typeof EXIT_STAGES)[number];

export const EXIT_STAGE_META: Record<ExitStage, { label: string; tone: StatusTone }> = {
  NOTICE: { label: 'Serving notice', tone: 'info' },
  CLEARANCE: { label: 'Clearance', tone: 'warning' },
  SETTLEMENT: { label: 'F&F settlement', tone: 'violet' },
  RELIEVED: { label: 'Relieved', tone: 'success' },
};

export const EXIT_STAGE_OPTIONS: Option[] = EXIT_STAGES.map((stage) => ({
  value: stage,
  label: EXIT_STAGE_META[stage].label,
}));

/** The journey shown in the exit's stepper; the resignation itself is always the first step. */
export const EXIT_STEPS = [
  { key: 'RESIGNATION', label: 'Resignation' },
  { key: 'NOTICE', label: 'Notice period' },
  { key: 'CLEARANCE', label: 'Clearance' },
  { key: 'SETTLEMENT', label: 'F&F settlement' },
  { key: 'RELIEVED', label: 'Relieved' },
] as const;

export const CLEARANCE_DEPARTMENTS = ['MANAGER', 'IT', 'FINANCE', 'ADMIN', 'HR'] as const;
export type ClearanceDepartment = (typeof CLEARANCE_DEPARTMENTS)[number];

export const CLEARANCE_META: Record<ClearanceDepartment, { label: string; description: string }> = {
  MANAGER: { label: 'Reporting manager', description: 'Knowledge transfer and handover' },
  IT: { label: 'IT', description: 'Laptop returned, accounts and access revoked' },
  FINANCE: { label: 'Finance', description: 'Loans, advances and expense claims settled' },
  ADMIN: { label: 'Admin', description: 'ID card, access card and assets returned' },
  HR: { label: 'HR', description: 'Exit interview and documents' },
};

export const CLEARANCE_STATUSES = ['PENDING', 'CLEARED'] as const;
export type ClearanceStatus = (typeof CLEARANCE_STATUSES)[number];

export const SETTLEMENT_STATUSES = ['DRAFT', 'APPROVED', 'PAID'] as const;
export type SettlementStatus = (typeof SETTLEMENT_STATUSES)[number];

export const SETTLEMENT_STATUS_META: Record<SettlementStatus, { label: string; tone: StatusTone }> =
  {
    DRAFT: { label: 'Draft', tone: 'neutral' },
    APPROVED: { label: 'Approved', tone: 'info' },
    PAID: { label: 'Paid', tone: 'success' },
  };

export const SETTLEMENT_ACTIONS = ['APPROVE', 'PAY'] as const;
export type SettlementAction = (typeof SETTLEMENT_ACTIONS)[number];

export const SETTLEMENT_ACTION_META: Record<
  SettlementAction,
  { label: string; from: SettlementStatus; to: SettlementStatus }
> = {
  APPROVE: { label: 'Approve F&F', from: 'DRAFT', to: 'APPROVED' },
  PAY: { label: 'Mark as paid', from: 'APPROVED', to: 'PAID' },
};

/** Notice period required by policy when the server has no grade-specific rule. */
export const DEFAULT_NOTICE_DAYS = 60;
