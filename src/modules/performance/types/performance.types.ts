import type { EmployeeRef, ID } from '@/types/common/common.types';

import type {
  CyclePhase,
  CycleType,
  OpenPhase,
  Rating,
  ReviewStatus,
} from '../constants/performance.constants';

export interface CycleParticipant {
  employee: EmployeeRef;
  designation: string;
  departmentId: ID;
  departmentName: string;
  manager: EmployeeRef;
  goals: number;
  selfReview: ReviewStatus;
  managerReview: ReviewStatus;
  /** Proposed by the manager with their review. */
  rating?: Rating;
  /** Set in calibration; wins over the proposed rating. */
  calibratedRating?: Rating;
}

export interface ReviewCycle {
  id: ID;
  name: string;
  type: CycleType;
  periodStart: string;
  periodEnd: string;
  phase: CyclePhase;
  /** Last day of each open phase. */
  deadlines: Record<OpenPhase, string>;
  createdAt: string;
  closedAt?: string;
  participants: CycleParticipant[];
}

export interface NewCyclePayload {
  name: string;
  type: CycleType;
  periodStart: string;
  periodEnd: string;
}

export interface RemindPayload {
  /** Everyone pending in the current phase when omitted. */
  employeeIds?: ID[];
}

export interface RemindResult {
  reminded: number;
}

export interface RatingPayload {
  rating: Rating;
}
