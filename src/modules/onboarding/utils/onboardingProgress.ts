import { differenceInCalendarDays } from 'date-fns';

import type { OnboardingStage } from '../constants/onboarding.constants';
import type { Joiner, OnboardingTask } from '../types/onboarding.types';

export interface JoinerProgress {
  stage: OnboardingStage;
  done: number;
  total: number;
  percent: number;
  overdue: number;
  /** Positive before the joining date, zero on the day, negative after. */
  daysToJoin: number;
}

export const isOverdue = (task: OnboardingTask, today: Date) =>
  !task.done && differenceInCalendarDays(new Date(task.dueOn), today) < 0;

export function joinerProgress(joiner: Joiner, today = new Date()): JoinerProgress {
  const total = joiner.tasks.length;
  const done = joiner.tasks.filter((task) => task.done).length;
  const daysToJoin = differenceInCalendarDays(new Date(joiner.joiningDate), today);
  const stage: OnboardingStage =
    total > 0 && done === total ? 'COMPLETED' : daysToJoin > 0 ? 'UPCOMING' : 'IN_PROGRESS';
  return {
    stage,
    done,
    total,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
    overdue: joiner.tasks.filter((task) => isOverdue(task, today)).length,
    daysToJoin,
  };
}

export function joiningLabel(daysToJoin: number): string {
  if (daysToJoin === 0) return 'Joins today';
  if (daysToJoin === 1) return 'Joins tomorrow';
  if (daysToJoin > 0) return `Joins in ${daysToJoin} days`;
  if (daysToJoin === -1) return 'Joined yesterday';
  return `Joined ${-daysToJoin} days ago`;
}
