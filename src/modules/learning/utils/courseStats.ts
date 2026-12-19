import type { LearnerStatus } from '../constants/learning.constants';
import type { Course, CourseLearner } from '../types/learning.types';

export interface CourseStats {
  assigned: number;
  completed: number;
  inProgress: number;
  notStarted: number;
  overdue: number;
  /** Percent of assigned learners who completed. */
  completion: number;
}

const countOf = (learners: readonly CourseLearner[], status: LearnerStatus) =>
  learners.filter((learner) => learner.status === status).length;

export function courseStats(course: Pick<Course, 'learners'>): CourseStats {
  const { learners } = course;
  const completed = countOf(learners, 'COMPLETED');
  return {
    assigned: learners.length,
    completed,
    inProgress: countOf(learners, 'IN_PROGRESS'),
    notStarted: countOf(learners, 'NOT_STARTED'),
    overdue: countOf(learners, 'OVERDUE'),
    completion: learners.length ? Math.round((completed / learners.length) * 100) : 0,
  };
}

export function catalogueTotals(courses: readonly Course[]): CourseStats {
  return courseStats({ learners: courses.flatMap((course) => course.learners) });
}

/** Learners still to finish a course: not started, in progress or overdue. */
export const remindable = (course: Course) =>
  course.learners.filter((learner) => learner.status !== 'COMPLETED').length;

export function durationLabel(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest}m`;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}
