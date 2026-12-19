import { describe, expect, it } from 'vitest';

import type { CycleParticipant } from '../types/performance.types';

import {
  averageScore,
  isDoneIn,
  nextPhase,
  phaseCompletion,
  progressByDepartment,
  ratingDistribution,
} from './cycleProgress';

function participant(overrides: Partial<CycleParticipant> = {}): CycleParticipant {
  return {
    employee: { id: 'e1', code: 'EMP-1', fullName: 'Test' },
    designation: 'Engineer',
    departmentId: 'dep-eng',
    departmentName: 'Engineering',
    manager: { id: 'm1', code: 'EMP-2', fullName: 'Lead' },
    goals: 4,
    selfReview: 'SUBMITTED',
    managerReview: 'NOT_STARTED',
    ...overrides,
  };
}

describe('cycle progress', () => {
  it('judges each phase by what it asks for', () => {
    expect(isDoneIn('GOAL_SETTING', participant({ goals: 2 }))).toBe(false);
    expect(isDoneIn('SELF_REVIEW', participant())).toBe(true);
    expect(isDoneIn('MANAGER_REVIEW', participant())).toBe(false);
    expect(isDoneIn('CALIBRATION', participant({ calibratedRating: 'MEETS' }))).toBe(true);
    expect(nextPhase('CALIBRATION')).toBe('CLOSED');
    expect(nextPhase('CLOSED')).toBeUndefined();
  });

  it('counts completion overall and by department', () => {
    const people = [
      participant(),
      participant({ managerReview: 'SUBMITTED' }),
      participant({ departmentId: 'dep-sal', departmentName: 'Sales' }),
    ];
    expect(phaseCompletion('MANAGER_REVIEW', people)).toEqual({ done: 1, pending: 2, percent: 33 });
    expect(progressByDepartment('MANAGER_REVIEW', people).map((row) => row.departmentName)).toEqual(
      ['Sales', 'Engineering'],
    );
  });

  it('uses the calibrated rating over the proposed one', () => {
    const people = [
      participant({ rating: 'OUTSTANDING', calibratedRating: 'EXCEEDS' }),
      participant({ rating: 'MEETS' }),
      participant(),
    ];
    const shares = ratingDistribution(people);
    expect(shares.find((share) => share.rating === 'EXCEEDS')?.actual).toBe(50);
    expect(shares.find((share) => share.rating === 'OUTSTANDING')?.count).toBe(0);
    expect(averageScore(people)).toBe(3.5);
    expect(averageScore([participant()])).toBeUndefined();
  });
});
