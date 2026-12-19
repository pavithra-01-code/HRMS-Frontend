import type { StatusTone } from '@/components/common/StatusBadge';
import type { AccentTone } from '@/components/common/tones';
import type { EmployeeRef, ID } from '@/types/common/common.types';

import type { ShiftCoverage } from '../constants/shifts.constants';

export interface ShiftDefinition {
  code: string;
  name: string;
  /** HH:mm */
  start: string;
  /** HH:mm */
  end: string;
  tone: AccentTone;
  /** People needed on this shift each covered day, across the organisation. */
  minStaff: number;
  coverage: ShiftCoverage;
}

export interface RosterRow {
  employee: EmployeeRef;
  designation: string;
  departmentId: ID;
  departmentName: string;
  /** Shift code by yyyy-MM-dd; `WEEKLY_OFF_CODE` for a day off. */
  days: Record<string, string>;
}

export interface Roster {
  /** Monday, yyyy-MM-dd */
  weekStart: string;
  days: string[];
  shifts: ShiftDefinition[];
  rows: RosterRow[];
  published: boolean;
  publishedAt?: string;
  publishedBy?: string;
}

export interface ShiftStatus {
  tone: StatusTone;
  label: string;
}

/** Everyone on one shift (or on their weekly off) on one day. */
export interface DayShiftGroup {
  /** A shift code, or `WEEKLY_OFF_CODE`. */
  code: string;
  name: string;
  /** Undefined for the weekly off. */
  shift?: ShiftDefinition;
  people: RosterRow[];
  status: ShiftStatus;
}

export interface AssignShiftPayload {
  shiftCode: string;
}

export interface WeekPayload {
  weekStart: string;
}
