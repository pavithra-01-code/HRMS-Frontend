import type { AccentTone } from '@/components/common/tones';
import type { EmployeeRef, ID } from '@/types/common/common.types';

import type { AccrualFrequency, AdjustmentKind } from '../constants/leave.constants';

export interface LeavePolicy {
  code: string;
  name: string;
  tone: AccentTone;
  annualQuota: number;
  accrual: AccrualFrequency;
  /** Days that roll over into next year; 0 lapses everything. */
  carryForwardMax: number;
  encashable: boolean;
}

export interface LeaveBalance {
  code: string;
  /** Carried forward from last year. */
  opening: number;
  accrued: number;
  /** Net manual adjustments, positive or negative. */
  adjusted: number;
  used: number;
  /** Applied for and awaiting approval; held against the balance. */
  pending: number;
  available: number;
}

export interface BalanceAdjustment {
  id: ID;
  code: string;
  days: number;
  reason: string;
  by: string;
  at: string;
}

export interface EmployeeBalances {
  employee: EmployeeRef;
  designation: string;
  departmentId: ID;
  departmentName: string;
  balances: LeaveBalance[];
  adjustments: BalanceAdjustment[];
}

export interface AccrualRun {
  /** yyyy-MM */
  period: string;
  runAt: string;
  runBy: string;
  employees: number;
  daysCredited: number;
}

export interface LeaveBalanceOverview {
  policies: LeavePolicy[];
  employees: EmployeeBalances[];
  runs: AccrualRun[];
  /** yyyy-MM of the next monthly accrual; it can run from the first of that month. */
  nextPeriod: string;
}

export interface AdjustBalancePayload {
  code: string;
  kind: AdjustmentKind;
  days: number;
  reason: string;
}

export interface RunAccrualPayload {
  period: string;
}
