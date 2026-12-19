import type { StatusTone } from '@/components/common/StatusBadge';
import type { ID, Option } from '@/types/common/common.types';

export const PAYROLL_ENDPOINTS = {
  run: '/payroll/run',
  action: '/payroll/run/action',
  hold: (employeeId: ID) => `/payroll/run/employees/${employeeId}/hold`,
} as const;

export const PAYROLL_ROUTES = { run: '/payroll/run' } as const;

export const RUN_STATUSES = ['INPUTS', 'REVIEW', 'APPROVED', 'PAID'] as const;
export type RunStatus = (typeof RUN_STATUSES)[number];

export const RUN_STATUS_META: Record<RunStatus, { label: string; tone: StatusTone }> = {
  INPUTS: { label: 'Collecting inputs', tone: 'info' },
  REVIEW: { label: 'In review', tone: 'warning' },
  APPROVED: { label: 'Approved', tone: 'violet' },
  PAID: { label: 'Paid', tone: 'success' },
};

export const RUN_STEPS = [
  { key: 'INPUTS', label: 'Inputs', description: 'Attendance, leave & changes' },
  { key: 'REVIEW', label: 'Review', description: 'Variances and exceptions' },
  { key: 'APPROVED', label: 'Approval', description: 'Finance sign-off' },
  { key: 'PAID', label: 'Disbursement', description: 'Bank transfer & payslips' },
] as const;

export const RUN_ACTIONS = ['PROCESS', 'APPROVE', 'DISBURSE'] as const;
export type RunAction = (typeof RUN_ACTIONS)[number];

export const RUN_ACTION_META: Record<
  RunAction,
  { label: string; from: RunStatus; to: RunStatus; confirm: string }
> = {
  PROCESS: {
    label: 'Run payroll',
    from: 'INPUTS',
    to: 'REVIEW',
    confirm:
      'Locks attendance and leave for the month and calculates every payslip. Late changes go to next month as arrears.',
  },
  APPROVE: {
    label: 'Approve payroll',
    from: 'REVIEW',
    to: 'APPROVED',
    confirm: 'Signs off the register for payment. Held salaries stay out of the bank file.',
  },
  DISBURSE: {
    label: 'Release payments',
    from: 'APPROVED',
    to: 'PAID',
    confirm: 'Sends the bank file for transfer and publishes payslips to every employee paid.',
  },
};

/** Net pay changes beyond this share of last month are flagged for review. */
export const VARIANCE_THRESHOLD = 0.1;

export const PAYROLL_FLAGS = ['NEW_JOINER', 'LOP', 'VARIANCE', 'ON_HOLD'] as const;
export type PayrollFlag = (typeof PAYROLL_FLAGS)[number];

export const PAYROLL_FLAG_META: Record<
  PayrollFlag,
  { label: string; tone: StatusTone; hint: string }
> = {
  NEW_JOINER: { label: 'New joiner', tone: 'info', hint: 'Paid pro rata from the joining date' },
  LOP: { label: 'Loss of pay', tone: 'warning', hint: 'Unpaid days deducted' },
  VARIANCE: {
    label: 'Variance',
    tone: 'violet',
    hint: `Net pay moved over ${VARIANCE_THRESHOLD * 100}% from last month`,
  },
  ON_HOLD: { label: 'On hold', tone: 'danger', hint: 'Left out of the bank file' },
};

export const PAYROLL_FLAG_OPTIONS: Option[] = PAYROLL_FLAGS.map((flag) => ({
  value: flag,
  label: PAYROLL_FLAG_META[flag].label,
}));

export const HOLD_REASON_OPTIONS: Option[] = [
  'Exit clearance pending',
  'Bank details being verified',
  'Disciplinary review',
  'Requested by employee',
].map((reason) => ({ value: reason, label: reason }));

/** Months of payroll cost shown in the trend. */
export const HISTORY_MONTHS = 6;

/** The cost trend is plotted in lakhs so the axis stays readable. */
export const COST_CHART_UNIT = { divisor: 100_000, label: 'lakh' } as const;

export const STATUTORY_STATUSES = ['DUE', 'PAID'] as const;
export type StatutoryStatus = (typeof STATUTORY_STATUSES)[number];
