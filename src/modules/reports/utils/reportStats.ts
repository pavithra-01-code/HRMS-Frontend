import { differenceInCalendarDays, parseISO } from 'date-fns';

import { DUE_SOON_DAYS, type FilingState, type FilingView } from '../constants/reports.constants';
import type { Filing, HeadcountMonth } from '../types/reports.types';

const MONTHS_PER_YEAR = 12;

export const daysUntil = (filing: Filing, today: Date) =>
  differenceInCalendarDays(parseISO(filing.dueDate), today);

export function filingState(filing: Filing, today = new Date()): FilingState {
  if (filing.filedOn) return 'FILED';
  const days = daysUntil(filing, today);
  if (days < 0) return 'OVERDUE';
  return days <= DUE_SOON_DAYS ? 'DUE_SOON' : 'UPCOMING';
}

export function inFilingView(filing: Filing, view: FilingView): boolean {
  if (view === 'ALL') return true;
  return view === 'FILED' ? Boolean(filing.filedOn) : !filing.filedOn;
}

/** Open filings by due date, then filed ones newest first. */
export const byFilingUrgency = (a: Filing, b: Filing) => {
  if (Boolean(a.filedOn) !== Boolean(b.filedOn)) return a.filedOn ? 1 : -1;
  return a.filedOn ? b.dueDate.localeCompare(a.dueDate) : a.dueDate.localeCompare(b.dueDate);
};

/** Leavers over the period against the average headcount, scaled to a year (%). */
export function annualisedAttrition(trend: readonly HeadcountMonth[]): number {
  if (!trend.length) return 0;
  const leavers = trend.reduce((total, month) => total + month.leavers, 0);
  const average = trend.reduce((total, month) => total + month.headcount, 0) / trend.length;
  if (!average) return 0;
  const rate = (leavers / average) * (MONTHS_PER_YEAR / trend.length) * 100;
  return Math.round(rate * 10) / 10;
}

/** Net change in headcount from the start of the trend to its end. */
export function netChange(trend: readonly HeadcountMonth[]): number {
  const first = trend[0];
  const last = trend.at(-1);
  if (!first || !last) return 0;
  return last.headcount - (first.headcount - first.joiners + first.leavers);
}
