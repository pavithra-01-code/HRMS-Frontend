import type { EmployeeRef, ID } from '@/types/common/common.types';

import type {
  ClearanceDepartment,
  ClearanceStatus,
  ExitType,
  SettlementAction,
  SettlementStatus,
} from '../constants/offboarding.constants';

export interface Clearance {
  department: ClearanceDepartment;
  status: ClearanceStatus;
  clearedBy?: string;
  clearedAt?: string;
  note?: string;
}

export interface SettlementLine {
  key: string;
  label: string;
  kind: 'EARNING' | 'DEDUCTION';
  amount: number;
}

export interface Settlement {
  status: SettlementStatus;
  lines: SettlementLine[];
  approvedBy?: string;
  paidOn?: string;
}

export interface ExitEmployee extends EmployeeRef {
  designation: string;
  departmentName: string;
  dateOfJoining: string;
}

export interface ExitCase {
  id: ID;
  employee: ExitEmployee;
  exitType: ExitType;
  reason: string;
  resignedOn: string;
  lastWorkingDay: string;
  /** Notice the policy requires, in days. */
  noticeDays: number;
  clearances: Clearance[];
  settlement: Settlement;
  rehireEligible: boolean;
}

export interface ExitList {
  exits: ExitCase[];
}

export interface InitiateExitPayload {
  employeeId: ID;
  exitType: ExitType;
  reason: string;
  resignedOn: string;
  lastWorkingDay: string;
}

export interface ClearanceUpdatePayload {
  cleared: boolean;
}

export interface SettlementActionPayload {
  action: SettlementAction;
}
