import type { EmployeeRef, ID } from '@/types/common/common.types';

import type { OnboardingPhase, TaskOwner } from '../constants/onboarding.constants';

export interface OnboardingTask {
  id: ID;
  title: string;
  phase: OnboardingPhase;
  owner: TaskOwner;
  dueOn: string;
  done: boolean;
  completedAt?: string;
  completedBy?: string;
}

export interface Joiner {
  id: ID;
  fullName: string;
  avatarUrl?: string;
  email: string;
  designation: string;
  departmentName: string;
  location: string;
  joiningDate: string;
  manager?: EmployeeRef;
  buddy?: EmployeeRef;
  tasks: OnboardingTask[];
}

export interface InductionAttendee {
  id: ID;
  fullName: string;
  avatarUrl?: string;
}

export interface InductionSession {
  id: ID;
  title: string;
  at: string;
  durationMinutes: number;
  host: string;
  venue: string;
  attendees: InductionAttendee[];
}

export interface OnboardingOverview {
  joiners: Joiner[];
  sessions: InductionSession[];
  /** Office locations a joiner can be placed in. */
  locations: string[];
}

export interface JoinerPayload {
  fullName: string;
  email: string;
  designation: string;
  departmentId: ID;
  location: string;
  joiningDate: string;
  managerId: ID;
  buddyId?: ID;
}

export interface TaskUpdatePayload {
  done: boolean;
}
