import { addDays, endOfMonth, format, startOfMonth, subDays, subMonths } from 'date-fns';

import type { OrgPerson } from '@/modules/organization/types/organization.types';
import {
  RATINGS,
  type CycleType,
  type Rating,
  type ReviewStatus,
} from '@/modules/performance/constants/performance.constants';
import type { CycleParticipant, ReviewCycle } from '@/modules/performance/types/performance.types';
import type { EmployeeRef } from '@/types/common/common.types';
import { toISODate } from '@/utils/date/parseDate';

import { createOrgPeople } from './organization';
import { between, createRandom } from './random';

/** Managers rate a little generously before calibration pulls it back to the curve. */
const PROPOSED_WEIGHTS: Record<Rating, number> = {
  OUTSTANDING: 0.14,
  EXCEEDS: 0.32,
  MEETS: 0.42,
  PARTIAL: 0.09,
  BELOW: 0.03,
};
const CALIBRATED_WEIGHTS: Record<Rating, number> = {
  OUTSTANDING: 0.1,
  EXCEEDS: 0.25,
  MEETS: 0.5,
  PARTIAL: 0.1,
  BELOW: 0.05,
};

const SELF_SUBMITTED_SHARE = 0.92;
const MANAGER_SUBMITTED_SHARE = 0.56;
const MANAGER_STARTED_SHARE = 0.25;
const DOWNGRADED_SHARE = 0.2;
const GOALS = { min: 3, max: 6 } as const;
const ACTIVE_PERIOD_MONTHS = 6;
const ANNUAL_PERIOD_MONTHS = 12;
/** People who joined within this many days of the period end sit the cycle out. */
const MIN_TENURE_DAYS = 90;

function weightedPick(random: () => number, weights: Record<Rating, number>): Rating {
  let roll = random();
  for (const rating of RATINGS) {
    roll -= weights[rating];
    if (roll <= 0) return rating;
  }
  return 'MEETS';
}

const toRef = ({ id, code, fullName, avatarUrl }: OrgPerson): EmployeeRef => ({
  id,
  code,
  fullName,
  avatarUrl,
});

/** Everyone with a manager who joined early enough to be reviewed for the period. */
export function eligibleParticipants(periodEnd: string): CycleParticipant[] {
  const people = createOrgPeople();
  const byId = new Map(people.map((person) => [person.id, person]));
  const cutoff = toISODate(subDays(new Date(`${periodEnd}T00:00:00`), MIN_TENURE_DAYS));
  return people.flatMap((person) => {
    const manager = person.managerId ? byId.get(person.managerId) : undefined;
    if (!manager || person.dateOfJoining > cutoff) return [];
    return [
      {
        employee: toRef(person),
        designation: person.designation,
        departmentId: person.departmentId,
        departmentName: person.departmentName,
        manager: toRef(manager),
        goals: 0,
        selfReview: 'NOT_STARTED' as ReviewStatus,
        managerReview: 'NOT_STARTED' as ReviewStatus,
      },
    ];
  });
}

function deadlinesFrom(start: Date, gaps: readonly [number, number, number, number]) {
  const goal = addDays(start, gaps[0]);
  const self = addDays(goal, gaps[1]);
  const manager = addDays(self, gaps[2]);
  const calibration = addDays(manager, gaps[3]);
  return {
    GOAL_SETTING: toISODate(goal),
    SELF_REVIEW: toISODate(self),
    MANAGER_REVIEW: toISODate(manager),
    CALIBRATION: toISODate(calibration),
  };
}

/** A closed annual cycle and a mid-year cycle in manager review. */
export function createReviewCycles(today = new Date()): ReviewCycle[] {
  const random = createRandom(Number(format(today, 'yyyyMM')));
  const activeEnd = endOfMonth(subMonths(today, 1));
  const activeStart = startOfMonth(subMonths(activeEnd, ACTIVE_PERIOD_MONTHS - 1));
  const annualStart = subMonths(activeStart, ANNUAL_PERIOD_MONTHS);
  const annualEnd = subDays(activeStart, 1);

  const annualDeadlines = deadlinesFrom(addDays(annualEnd, 1), [10, 14, 14, 10]);
  const annual: ReviewCycle = {
    id: 'cycle-annual',
    name: `Annual review ${format(annualStart, 'yyyy')}-${format(annualEnd, 'yy')}`,
    type: 'ANNUAL',
    periodStart: toISODate(annualStart),
    periodEnd: toISODate(annualEnd),
    phase: 'CLOSED',
    deadlines: annualDeadlines,
    createdAt: toISODate(subDays(annualStart, 7)),
    closedAt: toISODate(addDays(new Date(`${annualDeadlines.CALIBRATION}T00:00:00`), 2)),
    participants: eligibleParticipants(toISODate(annualEnd)).map((participant) => {
      const calibratedRating = weightedPick(random, CALIBRATED_WEIGHTS);
      // Some managers proposed one step higher than the calibrated outcome.
      const rating =
        random() < DOWNGRADED_SHARE
          ? (RATINGS[RATINGS.indexOf(calibratedRating) - 1] ?? calibratedRating)
          : calibratedRating;
      return {
        ...participant,
        goals: between(random, GOALS.min, GOALS.max),
        selfReview: 'SUBMITTED',
        managerReview: 'SUBMITTED',
        rating,
        calibratedRating,
      };
    }),
  };

  const activeType: CycleType = 'MID_YEAR';
  const active: ReviewCycle = {
    id: 'cycle-mid-year',
    name: `Mid-year review ${format(activeEnd, 'yyyy')}`,
    type: activeType,
    periodStart: toISODate(activeStart),
    periodEnd: toISODate(activeEnd),
    phase: 'MANAGER_REVIEW',
    deadlines: {
      GOAL_SETTING: toISODate(addDays(activeStart, 30)),
      SELF_REVIEW: toISODate(subDays(today, 6)),
      MANAGER_REVIEW: toISODate(addDays(today, 9)),
      CALIBRATION: toISODate(addDays(today, 23)),
    },
    createdAt: toISODate(subDays(activeStart, 7)),
    participants: eligibleParticipants(toISODate(activeEnd)).map((participant) => {
      const selfRoll = random();
      const selfReview: ReviewStatus =
        selfRoll < SELF_SUBMITTED_SHARE
          ? 'SUBMITTED'
          : selfRoll < 0.97
            ? 'IN_PROGRESS'
            : 'NOT_STARTED';
      const managerRoll = random();
      const managerReview: ReviewStatus =
        selfReview !== 'SUBMITTED'
          ? 'NOT_STARTED'
          : managerRoll < MANAGER_SUBMITTED_SHARE
            ? 'SUBMITTED'
            : managerRoll < MANAGER_SUBMITTED_SHARE + MANAGER_STARTED_SHARE
              ? 'IN_PROGRESS'
              : 'NOT_STARTED';
      return {
        ...participant,
        goals: between(random, GOALS.min, GOALS.max),
        selfReview,
        managerReview,
        rating: managerReview === 'SUBMITTED' ? weightedPick(random, PROPOSED_WEIGHTS) : undefined,
      };
    }),
  };

  return [active, annual];
}

/** Deadlines for a new cycle, spread over the ten weeks after launch. */
export function newCycleDeadlines(today = new Date()) {
  return deadlinesFrom(today, [14, 21, 21, 14]);
}
