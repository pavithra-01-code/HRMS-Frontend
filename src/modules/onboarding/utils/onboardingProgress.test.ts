import { describe, expect, it } from 'vitest';

import type { Joiner, OnboardingTask } from '../types/onboarding.types';
import { joinerProgress, joiningLabel } from './onboardingProgress';

const today = new Date(2026, 9, 8);

const task = (id: string, dueOn: string, done: boolean): OnboardingTask => ({
  id,
  title: id,
  phase: 'DAY_ONE',
  owner: 'HR',
  dueOn,
  done,
});

const joiner = (joiningDate: string, tasks: OnboardingTask[]): Joiner => ({
  id: 'j1',
  fullName: 'Test Joiner',
  email: 'test@example.com',
  designation: 'Engineer',
  departmentName: 'Engineering',
  location: 'Pune',
  joiningDate,
  tasks,
});

describe('joinerProgress', () => {
  it('is pre-boarding before the joining date', () => {
    const progress = joinerProgress(joiner('2026-10-15', [task('a', '2026-10-10', false)]), today);
    expect(progress.stage).toBe('UPCOMING');
    expect(progress.daysToJoin).toBe(7);
  });

  it('is onboarding from the joining date until every task is done', () => {
    const tasks = [task('a', '2026-10-01', true), task('b', '2026-10-05', false)];
    const progress = joinerProgress(joiner('2026-10-01', tasks), today);
    expect(progress).toMatchObject({ stage: 'IN_PROGRESS', done: 1, total: 2, percent: 50 });
  });

  it('counts only open tasks past their due date as overdue', () => {
    const tasks = [
      task('late', '2026-10-07', false),
      task('due-today', '2026-10-08', false),
      task('done', '2026-10-01', true),
    ];
    expect(joinerProgress(joiner('2026-10-01', tasks), today).overdue).toBe(1);
  });

  it('is complete once every task is done, even before joining', () => {
    const progress = joinerProgress(joiner('2026-10-20', [task('a', '2026-10-10', true)]), today);
    expect(progress.stage).toBe('COMPLETED');
  });
});

describe('joiningLabel', () => {
  it('reads naturally around the joining date', () => {
    expect(joiningLabel(0)).toBe('Joins today');
    expect(joiningLabel(1)).toBe('Joins tomorrow');
    expect(joiningLabel(5)).toBe('Joins in 5 days');
    expect(joiningLabel(-1)).toBe('Joined yesterday');
    expect(joiningLabel(-12)).toBe('Joined 12 days ago');
  });
});
