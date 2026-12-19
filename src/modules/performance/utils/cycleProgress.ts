import {
  CYCLE_PHASES,
  MIN_GOALS,
  RATING_META,
  RATINGS,
  type CyclePhase,
  type Rating,
} from '../constants/performance.constants';
import type { CycleParticipant } from '../types/performance.types';

export const finalRating = (participant: CycleParticipant): Rating | undefined =>
  participant.calibratedRating ?? participant.rating;

/** Whether the participant has finished what the phase asks of them. */
export function isDoneIn(phase: CyclePhase, participant: CycleParticipant): boolean {
  switch (phase) {
    case 'GOAL_SETTING':
      return participant.goals >= MIN_GOALS;
    case 'SELF_REVIEW':
      return participant.selfReview === 'SUBMITTED';
    case 'MANAGER_REVIEW':
      return participant.managerReview === 'SUBMITTED';
    case 'CALIBRATION':
      return participant.calibratedRating !== undefined;
    case 'CLOSED':
      return true;
  }
}

export function phaseCompletion(phase: CyclePhase, participants: readonly CycleParticipant[]) {
  const done = participants.filter((participant) => isDoneIn(phase, participant)).length;
  return {
    done,
    pending: participants.length - done,
    percent: participants.length ? Math.round((done / participants.length) * 100) : 0,
  };
}

export function nextPhase(phase: CyclePhase): CyclePhase | undefined {
  return CYCLE_PHASES[CYCLE_PHASES.indexOf(phase) + 1];
}

export interface RatingShare {
  rating: Rating;
  count: number;
  /** Percent of rated participants. */
  actual: number;
  /** Target percent. */
  target: number;
}

export function ratingDistribution(participants: readonly CycleParticipant[]): RatingShare[] {
  const rated = participants.map(finalRating).filter((rating) => rating !== undefined);
  return RATINGS.map((rating) => {
    const count = rated.filter((item) => item === rating).length;
    return {
      rating,
      count,
      actual: rated.length ? Math.round((count / rated.length) * 100) : 0,
      target: Math.round(RATING_META[rating].target * 100),
    };
  });
}

/** Mean rating score of everyone rated, or undefined when nobody is. */
export function averageScore(participants: readonly CycleParticipant[]): number | undefined {
  const scores = participants
    .map(finalRating)
    .filter((rating) => rating !== undefined)
    .map((rating) => RATING_META[rating].score);
  if (!scores.length) return undefined;
  return scores.reduce((total, score) => total + score, 0) / scores.length;
}

export interface DepartmentProgress {
  departmentId: string;
  departmentName: string;
  done: number;
  total: number;
}

export function progressByDepartment(
  phase: CyclePhase,
  participants: readonly CycleParticipant[],
): DepartmentProgress[] {
  const groups = new Map<string, DepartmentProgress>();
  for (const participant of participants) {
    const group = groups.get(participant.departmentId) ?? {
      departmentId: participant.departmentId,
      departmentName: participant.departmentName,
      done: 0,
      total: 0,
    };
    group.total += 1;
    if (isDoneIn(phase, participant)) group.done += 1;
    groups.set(participant.departmentId, group);
  }
  return [...groups.values()].sort((a, b) => a.done / a.total - b.done / b.total);
}
