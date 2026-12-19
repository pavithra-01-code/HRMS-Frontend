import { describe, expect, it } from 'vitest';

import type { LearnerStatus } from '../constants/learning.constants';
import type { Course, CourseLearner } from '../types/learning.types';

import { catalogueTotals, courseStats, durationLabel, remindable } from './courseStats';

function learner(status: LearnerStatus): CourseLearner {
  return {
    employee: { id: status, code: 'EMP', fullName: 'Test' },
    departmentId: 'dep-eng',
    departmentName: 'Engineering',
    status,
    progress: status === 'COMPLETED' ? 100 : 0,
    assignedOn: '2026-01-01',
  };
}

function course(statuses: LearnerStatus[]): Course {
  return {
    id: 'c1',
    title: 'Course',
    description: '',
    category: 'TECHNICAL',
    format: 'SELF_PACED',
    durationMinutes: 60,
    mandatory: false,
    owner: 'L&D',
    createdAt: '2026-01-01',
    learners: statuses.map(learner),
  };
}

describe('course stats', () => {
  it('counts learners by status and the completion rate', () => {
    const stats = courseStats(course(['COMPLETED', 'COMPLETED', 'OVERDUE', 'IN_PROGRESS']));
    expect(stats).toEqual({
      assigned: 4,
      completed: 2,
      inProgress: 1,
      notStarted: 0,
      overdue: 1,
      completion: 50,
    });
    expect(courseStats(course([])).completion).toBe(0);
  });

  it('adds up the whole catalogue and finds who to remind', () => {
    const courses = [course(['COMPLETED']), course(['NOT_STARTED', 'OVERDUE'])];
    expect(catalogueTotals(courses).assigned).toBe(3);
    expect(remindable(courses[1] as Course)).toBe(2);
  });

  it('formats durations', () => {
    expect(durationLabel(45)).toBe('45m');
    expect(durationLabel(120)).toBe('2h');
    expect(durationLabel(90)).toBe('1h 30m');
  });
});
