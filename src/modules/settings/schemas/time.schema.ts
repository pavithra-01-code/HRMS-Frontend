import { z } from 'zod';

import { VALIDATION_LIMITS } from '@/constants/validation.constants';
import { zEnum, zRequiredText } from '@/utils/validation/zodHelpers';

import {
  ATTENDANCE_LIMITS,
  LEAVE_ACCRUALS,
  LEAVE_EMPLOYMENT_SCOPES,
  LEAVE_GENDERS,
  LEAVE_LIMITS,
  OPTIONAL_HOLIDAYS_MAX,
  SHIFT_LIMITS,
  WEEKLY_OFF_PATTERNS,
} from '../constants/time.constants';
import { isValidTime, netShiftMinutes } from '../utils/timeMasters';

const zWhole = (label: string, min: number, max: number) =>
  z
    .number({ error: `${label} is required` })
    .int('Use a whole number')
    .min(min, `${label} must be at least ${min}`)
    .max(max, `${label} must be at most ${max}`);

const zHours = (label: string, min: number, max: number) =>
  z
    .number({ error: `${label} is required` })
    .multipleOf(0.5, 'Use whole or half hours')
    .min(min, `${label} must be at least ${min}`)
    .max(max, `${label} must be at most ${max}`);

const zCode = (label: string, max: number) =>
  zRequiredText(label, max).regex(
    new RegExp(`^[A-Z][A-Z0-9]{1,${max - 1}}$`),
    `Use 2–${max} capital letters or digits`,
  );

export const leaveTypeSchema = z
  .object({
    code: zCode('Code', LEAVE_LIMITS.codeMax),
    name: zRequiredText('Name', VALIDATION_LIMITS.nameMaxLength),
    annualQuota: zWhole('Annual quota', 0, LEAVE_LIMITS.quotaMax),
    accrual: zEnum(LEAVE_ACCRUALS, 'Accrual'),
    carryForwardCap: zWhole('Carry-forward cap', 0, LEAVE_LIMITS.carryForwardMax),
    encashable: z.boolean(),
    gender: zEnum(LEAVE_GENDERS, 'Applies to'),
    employmentScope: zEnum(LEAVE_EMPLOYMENT_SCOPES, 'Employment type'),
    paid: z.boolean(),
    active: z.boolean(),
  })
  .superRefine((values, context) => {
    if (values.annualQuota === 0 && values.accrual !== 'NONE') {
      context.addIssue({
        code: 'custom',
        path: ['accrual'],
        message: 'Leave without a quota cannot accrue',
      });
    }
    if (!values.paid && values.encashable) {
      context.addIssue({
        code: 'custom',
        path: ['encashable'],
        message: 'Unpaid leave cannot be encashed',
      });
    }
  });

export type LeaveTypeFormInput = z.input<typeof leaveTypeSchema>;
export type LeaveTypeFormValues = z.output<typeof leaveTypeSchema>;

export const attendanceRulesSchema = z
  .object({
    graceMinutes: zWhole('Grace period', 0, ATTENDANCE_LIMITS.graceMax),
    halfDayHours: zHours('Half-day threshold', 1, ATTENDANCE_LIMITS.fullDayMax),
    fullDayHours: zHours('Full-day hours', 2, ATTENDANCE_LIMITS.fullDayMax),
    lateMarksPerHalfDay: zWhole('Late marks', 1, ATTENDANCE_LIMITS.lateMarksMax),
    overtimeEnabled: z.boolean(),
    overtimeAfterHours: zHours('Overtime after', 1, ATTENDANCE_LIMITS.overtimeMax),
    geofenceRequired: z.boolean(),
    selfieRequired: z.boolean(),
    regularisationsPerMonth: zWhole('Regularisations', 0, ATTENDANCE_LIMITS.regularisationMax),
  })
  .superRefine((values, context) => {
    if (values.halfDayHours >= values.fullDayHours) {
      context.addIssue({
        code: 'custom',
        path: ['halfDayHours'],
        message: 'Must be less than the full-day hours',
      });
    }
    if (values.overtimeEnabled && values.overtimeAfterHours < values.fullDayHours) {
      context.addIssue({
        code: 'custom',
        path: ['overtimeAfterHours'],
        message: 'Overtime starts at or after a full day',
      });
    }
  });

export type AttendanceRulesInput = z.input<typeof attendanceRulesSchema>;
export type AttendanceRulesValues = z.output<typeof attendanceRulesSchema>;

const zTime = (label: string) =>
  z
    .string({ error: `${label} is required` })
    .refine(isValidTime, `${label} must be a time like 09:30`);

export const shiftSchema = z
  .object({
    code: zCode('Code', 4),
    name: zRequiredText('Shift name', VALIDATION_LIMITS.nameMaxLength),
    start: zTime('Start'),
    end: zTime('End'),
    breakMinutes: zWhole('Break', 0, SHIFT_LIMITS.breakMax),
    nightAllowance: z.boolean(),
    active: z.boolean(),
  })
  .superRefine((values, context) => {
    if (values.start === values.end) {
      context.addIssue({ code: 'custom', path: ['end'], message: 'End must differ from start' });
      return;
    }
    if (
      netShiftMinutes(values.start, values.end, values.breakMinutes) < SHIFT_LIMITS.minNetMinutes
    ) {
      context.addIssue({
        code: 'custom',
        path: ['breakMinutes'],
        message: `Leaves less than ${SHIFT_LIMITS.minNetMinutes / 60} working hours`,
      });
    }
  });

export type ShiftFormInput = z.input<typeof shiftSchema>;
export type ShiftFormValues = z.output<typeof shiftSchema>;

export const weeklyOffSchema = z.object({
  policies: z.array(
    z.object({
      locationId: z.string(),
      pattern: zEnum(WEEKLY_OFF_PATTERNS, 'Weekly off'),
      holidayCalendar: zRequiredText('Holiday calendar'),
      optionalHolidays: zWhole('Optional holidays', 0, OPTIONAL_HOLIDAYS_MAX),
    }),
  ),
});

export type WeeklyOffInput = z.input<typeof weeklyOffSchema>;
export type WeeklyOffValues = z.output<typeof weeklyOffSchema>;
