import type { EmployeeRef, ID } from '@/types/common/common.types';

import type {
  PayrollFlag,
  RunAction,
  RunStatus,
  StatutoryStatus,
} from '../constants/payroll.constants';

export interface PayComponent {
  key: string;
  label: string;
  amount: number;
}

export interface PayrollEntry {
  employee: EmployeeRef;
  designation: string;
  departmentId: ID;
  departmentName: string;
  payDays: number;
  lopDays: number;
  earnings: PayComponent[];
  deductions: PayComponent[];
  gross: number;
  totalDeductions: number;
  net: number;
  previousNet?: number;
  /** Employer PF and other employer costs on top of gross. */
  employerContributions: number;
  bankAccount: string;
  held: boolean;
  holdReason?: string;
  flags: PayrollFlag[];
}

export interface PayrollRun {
  id: ID;
  /** yyyy-MM */
  period: string;
  status: RunStatus;
  daysInMonth: number;
  inputsCloseOn: string;
  payDate: string;
  processedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  paidAt?: string;
  entries: PayrollEntry[];
}

export interface PayrollHistoryMonth {
  period: string;
  gross: number;
  net: number;
  headcount: number;
}

export interface StatutoryDue {
  key: string;
  label: string;
  authority: string;
  /** yyyy-MM the amount relates to. */
  period: string;
  amount: number;
  dueDate: string;
  status: StatutoryStatus;
  paidOn?: string;
}

export interface PayrollOverview {
  run: PayrollRun;
  history: PayrollHistoryMonth[];
  statutory: StatutoryDue[];
}

export interface RunActionPayload {
  action: RunAction;
}

export interface HoldSalaryPayload {
  hold: boolean;
  reason?: string;
}
