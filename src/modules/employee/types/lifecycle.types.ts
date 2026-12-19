import type { EmployeeRef, ID } from '@/types/common/common.types';

import type {
  MovementStatus,
  MovementType,
  ProbationDecision,
  ProbationReviewState,
} from '../constants/lifecycle.constants';
import type { EmployeeFormValues } from '../schemas/employee.schema';

export interface ImportRecord {
  id: ID;
  fileName: string;
  imported: number;
  skipped: number;
  importedBy: string;
  createdAt: string;
}

export interface ImportPayload {
  fileName: string;
  rows: EmployeeFormValues[];
  skipped: number;
}

export interface Probationer {
  employee: EmployeeRef & { designation: string; departmentId: ID; departmentName: string };
  manager: string;
  dateOfJoining: string;
  probationEndsOn: string;
  review: ProbationReviewState;
  /** Manager's rating out of 5, once reviewed. */
  rating?: number;
  extendedMonths?: number;
  extensionComment?: string;
}

export interface ProbationOverview {
  probationers: Probationer[];
  confirmedThisQuarter: number;
}

export interface ProbationDecisionPayload {
  employeeId: ID;
  fullName: string;
  decision: ProbationDecision;
  months?: number;
  comment?: string;
}

export interface PositionSnapshot {
  departmentName: string;
  designation: string;
}

export interface Movement {
  id: ID;
  employee: EmployeeRef;
  type: MovementType;
  from: PositionSnapshot;
  to: PositionSnapshot;
  effectiveDate: string;
  status: MovementStatus;
  /** Salary revision in percent; promotions usually carry one. */
  salaryChange?: number;
  initiatedBy: string;
}

export interface MovementPayload {
  employeeId: ID;
  type: MovementType;
  departmentId: ID;
  designation: string;
  effectiveDate: string;
  salaryChange?: number;
}
