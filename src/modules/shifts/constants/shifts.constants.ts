import { Briefcase, CalendarOff, Clock, Sunrise, Sunset, type LucideIcon } from 'lucide-react';

export const SHIFT_ENDPOINTS = {
  roster: '/shifts/roster',
  assignment: (employeeId: string, date: string) => `/shifts/roster/${employeeId}/${date}`,
  publish: '/shifts/roster/publish',
  copyPrevious: '/shifts/roster/copy-previous',
} as const;

export const SHIFT_ROUTES = { planner: '/shifts/planner' } as const;

/** Roster code for a day off; every other code is a shift from the API. */
export const WEEKLY_OFF_CODE = 'OFF';

export const DAYS_PER_WEEK = 7;

/** Days a shift must be staffed: office shifts on weekdays, support rotas every day. */
export const SHIFT_COVERAGE = ['WEEKDAYS', 'EVERY_DAY'] as const;
export type ShiftCoverage = (typeof SHIFT_COVERAGE)[number];

/** Icons for the shift codes the API returns; any other code gets `DEFAULT_SHIFT_ICON`. */
export const SHIFT_ICONS: Readonly<Record<string, LucideIcon>> = {
  GEN: Briefcase,
  MOR: Sunrise,
  EVE: Sunset,
};
export const DEFAULT_SHIFT_ICON = Clock;
export const WEEKLY_OFF_ICON = CalendarOff;

/** People listed under the selected shift at first, and added per "Show more". */
export const SHIFT_PEOPLE_BATCH = 8;

/** Height of one hour on the day timeline, in pixels. */
export const TIMELINE_HOUR_PX = 40;
