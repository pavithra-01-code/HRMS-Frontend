import {
  CalendarDays,
  Coffee,
  PartyPopper,
  Stethoscope,
  TreePalm,
  type LucideIcon,
} from 'lucide-react';

import type { ID, Option } from '@/types/common/common.types';

export const LEAVE_ENDPOINTS = {
  balances: '/leave/balances',
  adjust: (employeeId: ID) => `/leave/balances/${employeeId}/adjustments`,
  runAccrual: '/leave/accruals/run',
} as const;

export const LEAVE_ROUTES = { balances: '/leave/balances' } as const;

export const ACCRUAL_FREQUENCIES = ['MONTHLY', 'ANNUAL'] as const;
export type AccrualFrequency = (typeof ACCRUAL_FREQUENCIES)[number];

export const ACCRUAL_FREQUENCY_LABELS: Record<AccrualFrequency, string> = {
  MONTHLY: 'Credited monthly',
  ANNUAL: 'Credited every January',
};

/** Icon per leave policy code; other codes fall back to `DEFAULT_LEAVE_TYPE_ICON`. */
export const LEAVE_TYPE_ICONS: Readonly<Record<string, LucideIcon>> = {
  EL: TreePalm,
  CL: Coffee,
  SL: Stethoscope,
  OH: PartyPopper,
};
export const DEFAULT_LEAVE_TYPE_ICON: LucideIcon = CalendarDays;

export const ADJUSTMENT_KINDS = ['CREDIT', 'DEBIT'] as const;
export type AdjustmentKind = (typeof ADJUSTMENT_KINDS)[number];

export const ADJUSTMENT_KIND_OPTIONS: Option<AdjustmentKind>[] = [
  { value: 'CREDIT', label: 'Credit (add days)' },
  { value: 'DEBIT', label: 'Debit (remove days)' },
];

export const ADJUSTMENT_REASONS = [
  'Comp-off for weekend work',
  'Correction of a past accrual',
  'Carry-forward correction',
  'Leave without pay recovery',
  'Joining bonus leave',
] as const;

export const ADJUSTMENT_REASON_OPTIONS: Option[] = ADJUSTMENT_REASONS.map((reason) => ({
  value: reason,
  label: reason,
}));

/** Adjustments are in half days, up to this many at once. */
export const MAX_ADJUSTMENT_DAYS = 30;
export const ADJUSTMENT_STEP_DAYS = 0.5;

/** Paid leave below this many days is flagged. */
export const LOW_BALANCE_DAYS = 2;
