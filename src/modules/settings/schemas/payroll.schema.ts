import { z } from 'zod';

import { VALIDATION_LIMITS } from '@/constants/validation.constants';
import { zEnum, zRequiredText } from '@/utils/validation/zodHelpers';

import {
  BANK_FILE_FORMATS,
  CALCULATION_TYPES,
  COMPONENT_TYPES,
  GRADE_CODES,
  LWF_FREQUENCIES,
  PAY_DAY_RULES,
  PAYROLL_LIMITS,
  PAYSLIP_PASSWORDS,
  PF_MODES,
  TAX_REGIMES,
} from '../constants/payroll.constants';

const zNumber = (label: string, min: number, max: number) =>
  z
    .number({ error: `${label} is required` })
    .min(min, `${label} must be at least ${min}`)
    .max(max, `${label} must be at most ${max}`);

const zPercent = (label: string) => zNumber(label, 0, PAYROLL_LIMITS.percentMax);
const zRupees = (label: string, max: number = PAYROLL_LIMITS.ctcMax) =>
  zNumber(label, 0, max).int('Use whole rupees');
const zDay = (label: string) => zNumber(label, 1, PAYROLL_LIMITS.dayOfMonthMax).int('Pick a day');

export const salaryComponentSchema = z
  .object({
    name: zRequiredText('Name', VALIDATION_LIMITS.nameMaxLength),
    code: zRequiredText('Code', 12).regex(/^[A-Z][A-Z0-9_]{1,11}$/, 'Use capitals, digits or _'),
    type: zEnum(COMPONENT_TYPES, 'Type'),
    calculation: zEnum(CALCULATION_TYPES, 'Calculation'),
    value: zNumber('Value', 0, PAYROLL_LIMITS.fixedMax),
    formula: z.string().trim().max(PAYROLL_LIMITS.formulaMax).optional(),
    taxable: z.boolean(),
    pfApplicable: z.boolean(),
    onPayslip: z.boolean(),
    active: z.boolean(),
  })
  .superRefine((values, context) => {
    const percent =
      values.calculation === 'PERCENT_OF_CTC' || values.calculation === 'PERCENT_OF_BASIC';
    if (percent && values.value > PAYROLL_LIMITS.percentMax) {
      context.addIssue({ code: 'custom', path: ['value'], message: 'A percentage is at most 100' });
    }
    if (values.calculation === 'FORMULA' && !values.formula) {
      context.addIssue({
        code: 'custom',
        path: ['formula'],
        message: 'Describe how it is calculated',
      });
    }
    if (values.type !== 'EARNING' && values.pfApplicable) {
      context.addIssue({
        code: 'custom',
        path: ['pfApplicable'],
        message: 'Only earnings count towards PF wages',
      });
    }
  });

export type SalaryComponentInput = z.input<typeof salaryComponentSchema>;
export type SalaryComponentValues = z.output<typeof salaryComponentSchema>;

export const salaryStructureSchema = z
  .object({
    name: zRequiredText('Structure name', VALIDATION_LIMITS.nameMaxLength),
    gradeFrom: zEnum(GRADE_CODES, 'From grade'),
    gradeTo: zEnum(GRADE_CODES, 'To grade'),
    basicPercentOfCtc: zNumber('Basic', 30, 60),
    hraPercentOfBasic: zNumber('HRA', 0, 50),
    pfMode: zEnum(PF_MODES, 'PF on'),
  })
  .superRefine((values, context) => {
    if (GRADE_CODES.indexOf(values.gradeTo) < GRADE_CODES.indexOf(values.gradeFrom)) {
      context.addIssue({
        code: 'custom',
        path: ['gradeTo'],
        message: 'Must be the same as or above the starting grade',
      });
    }
  });

export type SalaryStructureInput = z.input<typeof salaryStructureSchema>;
export type SalaryStructureValues = z.output<typeof salaryStructureSchema>;

export const statutorySchema = z
  .object({
    pf: z.object({
      enabled: z.boolean(),
      employeeRate: zPercent('Employee rate'),
      employerRate: zPercent('Employer rate'),
      wageCeiling: zRupees('Wage ceiling'),
      vpfAllowed: z.boolean(),
      adminChargesRate: zNumber('Admin charges', 0, 5),
    }),
    esi: z.object({
      enabled: z.boolean(),
      employeeRate: zNumber('Employee rate', 0, 10),
      employerRate: zNumber('Employer rate', 0, 10),
      wageCeiling: zRupees('Wage ceiling'),
    }),
    pt: z.object({ enabled: z.boolean() }),
    lwf: z.object({
      enabled: z.boolean(),
      employeeContribution: zRupees('Employee contribution', 1000),
      employerContribution: zRupees('Employer contribution', 1000),
      frequency: zEnum(LWF_FREQUENCIES, 'Frequency'),
    }),
    tds: z.object({
      defaultRegime: zEnum(TAX_REGIMES, 'Default regime'),
      allowRegimeChange: z.boolean(),
      standardDeduction: zRupees('Standard deduction', 500_000),
    }),
    gratuity: z.object({
      enabled: z.boolean(),
      eligibilityYears: zNumber('Eligibility', 1, 10).int('Use whole years'),
      ceiling: zRupees('Ceiling'),
      includeInCtc: z.boolean(),
    }),
  })
  .superRefine((values, context) => {
    if (values.pf.enabled && values.pf.employerRate < values.pf.employeeRate / 2) {
      context.addIssue({
        code: 'custom',
        path: ['pf', 'employerRate'],
        message: 'Employer PF is usually at least half the employee rate',
      });
    }
  });

export type StatutoryInput = z.input<typeof statutorySchema>;
export type StatutoryValues = z.output<typeof statutorySchema>;

export const payScheduleSchema = z
  .object({
    payDayRule: zEnum(PAY_DAY_RULES, 'Pay day'),
    payDay: zDay('Pay day'),
    attendanceCutoffDay: zDay('Attendance cut-off'),
    lockAfterApproval: z.boolean(),
    lockInputsAtCutoff: z.boolean(),
    payslipPassword: zEnum(PAYSLIP_PASSWORDS, 'Payslip password'),
    bankFileFormat: zEnum(BANK_FILE_FORMATS, 'Bank file format'),
  })
  .superRefine((values, context) => {
    if (values.payDayRule === 'FIXED_DAY' && values.attendanceCutoffDay >= values.payDay) {
      context.addIssue({
        code: 'custom',
        path: ['attendanceCutoffDay'],
        message: 'Cut-off must come before the pay day',
      });
    }
  });

export type PayScheduleInput = z.input<typeof payScheduleSchema>;
export type PayScheduleValues = z.output<typeof payScheduleSchema>;
