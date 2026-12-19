import type { EmployeeRef, ID } from '@/types/common/common.types';

import type { CourseCategory, CourseFormat, LearnerStatus } from '../constants/learning.constants';

export interface CourseLearner {
  employee: EmployeeRef;
  departmentId: ID;
  departmentName: string;
  status: LearnerStatus;
  /** 0–100 */
  progress: number;
  assignedOn: string;
  dueDate?: string;
  completedOn?: string;
}

export interface Course {
  id: ID;
  title: string;
  description: string;
  category: CourseCategory;
  format: CourseFormat;
  durationMinutes: number;
  mandatory: boolean;
  owner: string;
  createdAt: string;
  learners: CourseLearner[];
}

export interface CompletionMonth {
  /** yyyy-MM */
  period: string;
  completions: number;
}

export interface LearningOverview {
  courses: Course[];
  trend: CompletionMonth[];
}

export interface NewCoursePayload {
  title: string;
  description: string;
  category: CourseCategory;
  format: CourseFormat;
  durationMinutes: number;
  mandatory: boolean;
}

export interface AssignCoursePayload {
  /** A department id, or everyone. */
  audience: string;
  dueDate: string;
}

export interface AssignResult {
  course: Course;
  assigned: number;
}

export interface LearningRemindResult {
  reminded: number;
}
