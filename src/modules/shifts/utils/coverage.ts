import { isWeekend } from 'date-fns';

import { WEEKLY_OFF_CODE } from '../constants/shifts.constants';
import type { RosterRow, ShiftDefinition } from '../types/shifts.types';

/** People per shift code per day. */
export type Coverage = Record<string, Record<string, number>>;

export function coverageOf(rows: readonly RosterRow[], days: readonly string[]): Coverage {
  const coverage: Coverage = {};
  for (const row of rows) {
    for (const day of days) {
      const code = row.days[day] ?? WEEKLY_OFF_CODE;
      coverage[code] ??= {};
      coverage[code][day] = (coverage[code][day] ?? 0) + 1;
    }
  }
  return coverage;
}

export function requiresCover(shift: ShiftDefinition, day: string): boolean {
  return shift.coverage === 'EVERY_DAY' || !isWeekend(new Date(`${day}T00:00:00`));
}

export interface CoverageGap {
  shift: ShiftDefinition;
  day: string;
  staffed: number;
}

/** Shift-days staffed below the shift's minimum. */
export function coverageGaps(
  shifts: readonly ShiftDefinition[],
  coverage: Coverage,
  days: readonly string[],
): CoverageGap[] {
  return shifts.flatMap((shift) =>
    days
      .filter((day) => requiresCover(shift, day))
      .map((day) => ({ shift, day, staffed: coverage[shift.code]?.[day] ?? 0 }))
      .filter((gap) => gap.staffed < shift.minStaff),
  );
}

/** Assigned shifts in the week, days off excluded. */
export function assignedShiftCount(rows: readonly RosterRow[]): number {
  return rows.reduce(
    (sum, row) => sum + Object.values(row.days).filter((code) => code !== WEEKLY_OFF_CODE).length,
    0,
  );
}
