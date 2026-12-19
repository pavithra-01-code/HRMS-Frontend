import { addDays, endOfMonth, isWeekend, startOfMonth, subDays } from 'date-fns';

import type { PayDayRule } from '../constants/payroll.constants';

/** The date salaries for `month` (0-based) are credited. Weekends roll back to Friday. */
export function payDateFor(rule: PayDayRule, payDay: number, year: number, month: number): Date {
  if (rule === 'FIRST_WORKING_DAY') {
    let date = startOfMonth(new Date(year, month + 1, 1));
    while (isWeekend(date)) date = addDays(date, 1);
    return date;
  }
  let date =
    rule === 'FIXED_DAY'
      ? new Date(
          year,
          month,
          Math.min(Math.max(1, payDay), endOfMonth(new Date(year, month, 1)).getDate()),
        )
      : endOfMonth(new Date(year, month, 1));
  while (isWeekend(date)) date = subDays(date, 1);
  return date;
}

/** Inputs (attendance, LOP, reimbursements) close on this day of `month`. */
export function cutoffDateFor(cutoffDay: number, year: number, month: number): Date {
  const last = endOfMonth(new Date(year, month, 1)).getDate();
  return new Date(year, month, Math.min(Math.max(1, cutoffDay), last));
}
