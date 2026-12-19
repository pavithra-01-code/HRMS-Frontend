import type { AccentTone } from '@/components/common/tones';
import type { ID } from '@/types/common/common.types';

import type {
  LeaveAccrual,
  LeaveEmploymentScope,
  LeaveGender,
  WeeklyOffPattern,
} from '../constants/time.constants';

export interface LeaveType {
  id: ID;
  code: string;
  name: string;
  tone: AccentTone;
  /** Days a year; 0 means earned on events (comp-off) or unlimited (LOP). */
  annualQuota: number;
  accrual: LeaveAccrual;
  /** Days that roll into the next year. */
  carryForwardCap: number;
  encashable: boolean;
  gender: LeaveGender;
  employmentScope: LeaveEmploymentScope;
  paid: boolean;
  active: boolean;
}

export type LeaveTypePayload = Omit<LeaveType, 'id' | 'tone'>;

export interface AttendanceRules {
  graceMinutes: number;
  halfDayHours: number;
  fullDayHours: number;
  /** Every N late marks in a month cost half a day. */
  lateMarksPerHalfDay: number;
  overtimeEnabled: boolean;
  overtimeAfterHours: number;
  geofenceRequired: boolean;
  selfieRequired: boolean;
  regularisationsPerMonth: number;
  updatedAt: string;
  updatedBy: string;
}

export type AttendanceRulesPayload = Omit<AttendanceRules, 'updatedAt' | 'updatedBy'>;

export interface Shift {
  id: ID;
  code: string;
  name: string;
  /** HH:mm */
  start: string;
  /** HH:mm; earlier than `start` for shifts that cross midnight. */
  end: string;
  breakMinutes: number;
  nightAllowance: boolean;
  active: boolean;
  tone: AccentTone;
}

export type ShiftPayload = Omit<Shift, 'id' | 'tone'>;

export interface WeeklyOffPolicy {
  locationId: ID;
  locationName: string;
  state: string;
  pattern: WeeklyOffPattern;
  holidayCalendar: string;
  /** Restricted holidays a person may pick from the calendar. */
  optionalHolidays: number;
}

export interface WeeklyOffSettings {
  policies: WeeklyOffPolicy[];
  calendars: string[];
  updatedAt: string;
  updatedBy: string;
}

export interface WeeklyOffPayload {
  policies: Pick<
    WeeklyOffPolicy,
    'locationId' | 'pattern' | 'holidayCalendar' | 'optionalHolidays'
  >[];
}

export interface TimeMasters {
  leaveTypes: LeaveType[];
  attendance: AttendanceRules;
  shifts: Shift[];
  weeklyOff: WeeklyOffSettings;
}
