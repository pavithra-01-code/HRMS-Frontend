import type { AccentTone } from '@/components/common/tones';
import type { Option } from '@/types/common/common.types';

export const PAYROLL_TABS = ['COMPONENTS', 'STRUCTURES', 'STATUTORY', 'SCHEDULE'] as const;
export type PayrollTab = (typeof PAYROLL_TABS)[number];

export const PAYROLL_TAB_LABELS: Record<PayrollTab, string> = {
  COMPONENTS: 'Salary components',
  STRUCTURES: 'Salary structures',
  STATUTORY: 'Statutory',
  SCHEDULE: 'Pay schedule',
};

export const COMPONENT_TYPES = ['EARNING', 'DEDUCTION', 'EMPLOYER_CONTRIBUTION'] as const;
export type ComponentType = (typeof COMPONENT_TYPES)[number];

export const COMPONENT_TYPE_META: Record<ComponentType, { label: string; tone: AccentTone }> = {
  EARNING: { label: 'Earning', tone: 'success' },
  DEDUCTION: { label: 'Deduction', tone: 'danger' },
  EMPLOYER_CONTRIBUTION: { label: 'Employer contribution', tone: 'info' },
};

export const COMPONENT_TYPE_OPTIONS: Option[] = COMPONENT_TYPES.map((type) => ({
  value: type,
  label: COMPONENT_TYPE_META[type].label,
}));

export const CALCULATION_TYPES = [
  'FIXED',
  'PERCENT_OF_CTC',
  'PERCENT_OF_BASIC',
  'FORMULA',
] as const;
export type CalculationType = (typeof CALCULATION_TYPES)[number];

export const CALCULATION_LABELS: Record<CalculationType, string> = {
  FIXED: 'Fixed amount / month',
  PERCENT_OF_CTC: '% of CTC',
  PERCENT_OF_BASIC: '% of Basic',
  FORMULA: 'Formula',
};

export const CALCULATION_OPTIONS: Option[] = CALCULATION_TYPES.map((type) => ({
  value: type,
  label: CALCULATION_LABELS[type],
}));

export const PF_MODES = ['CAPPED', 'ACTUAL'] as const;
export type PfMode = (typeof PF_MODES)[number];

export const PF_MODE_LABELS: Record<PfMode, string> = {
  CAPPED: 'On wages up to the ceiling',
  ACTUAL: 'On actual Basic',
};

export const PF_MODE_OPTIONS: Option[] = PF_MODES.map((mode) => ({
  value: mode,
  label: PF_MODE_LABELS[mode],
}));

export const GRADE_CODES = ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8'] as const;
export type GradeCode = (typeof GRADE_CODES)[number];

export const GRADE_OPTIONS: Option[] = GRADE_CODES.map((grade) => ({ value: grade, label: grade }));

export const TAX_REGIMES = ['NEW', 'OLD'] as const;
export type TaxRegime = (typeof TAX_REGIMES)[number];

export const TAX_REGIME_LABELS: Record<TaxRegime, string> = {
  NEW: 'New regime (115BAC)',
  OLD: 'Old regime',
};

export const TAX_REGIME_OPTIONS: Option[] = TAX_REGIMES.map((regime) => ({
  value: regime,
  label: TAX_REGIME_LABELS[regime],
}));

export const LWF_FREQUENCIES = ['MONTHLY', 'HALF_YEARLY', 'YEARLY'] as const;
export type LwfFrequency = (typeof LWF_FREQUENCIES)[number];

export const LWF_FREQUENCY_OPTIONS: Option[] = [
  { value: 'MONTHLY', label: 'Monthly' },
  { value: 'HALF_YEARLY', label: 'Half-yearly (Jun & Dec)' },
  { value: 'YEARLY', label: 'Yearly (December)' },
];

export const PAY_DAY_RULES = ['LAST_WORKING_DAY', 'FIXED_DAY', 'FIRST_WORKING_DAY'] as const;
export type PayDayRule = (typeof PAY_DAY_RULES)[number];

export const PAY_DAY_LABELS: Record<PayDayRule, string> = {
  LAST_WORKING_DAY: 'Last working day of the month',
  FIXED_DAY: 'Fixed day of the month',
  FIRST_WORKING_DAY: 'First working day of next month',
};

export const PAY_DAY_OPTIONS: Option[] = PAY_DAY_RULES.map((rule) => ({
  value: rule,
  label: PAY_DAY_LABELS[rule],
}));

export const PAYSLIP_PASSWORDS = ['PAN', 'DOB', 'NAME_DOB', 'CODE_DOB', 'NONE'] as const;
export type PayslipPassword = (typeof PAYSLIP_PASSWORDS)[number];

export const PAYSLIP_PASSWORD_META: Record<PayslipPassword, { label: string; example: string }> = {
  PAN: { label: 'PAN in capitals', example: 'ABCPE1234F' },
  DOB: { label: 'Date of birth (DDMMYYYY)', example: '15031994' },
  NAME_DOB: { label: 'First 4 letters of name + DDMM', example: 'ADIT1503' },
  CODE_DOB: { label: 'Employee code + birth year', example: 'EMP10241994' },
  NONE: { label: 'No password', example: '—' },
};

export const PAYSLIP_PASSWORD_OPTIONS: Option[] = PAYSLIP_PASSWORDS.map((format) => ({
  value: format,
  label: PAYSLIP_PASSWORD_META[format].label,
}));

export const BANK_FILE_FORMATS = [
  'HDFC_ENET',
  'ICICI_CIB',
  'SBI_CMP',
  'AXIS_CORPORATE',
  'NEFT_GENERIC',
] as const;
export type BankFileFormat = (typeof BANK_FILE_FORMATS)[number];

export const BANK_FILE_LABELS: Record<BankFileFormat, string> = {
  HDFC_ENET: 'HDFC Bank · ENET bulk upload',
  ICICI_CIB: 'ICICI Bank · CIB bulk payments',
  SBI_CMP: 'SBI · CMP (yono Business)',
  AXIS_CORPORATE: 'Axis Bank · Corporate connect',
  NEFT_GENERIC: 'Generic NEFT / RTGS (CSV)',
};

export const BANK_FILE_OPTIONS: Option[] = BANK_FILE_FORMATS.map((format) => ({
  value: format,
  label: BANK_FILE_LABELS[format],
}));

/** States whose PT slabs ship with the product. */
export const PT_SLAB_STATES = ['Karnataka', 'Maharashtra'] as const;

export const MONTHS_PER_YEAR = 12;

export const PAYROLL_LIMITS = {
  percentMax: 100,
  fixedMax: 1_000_000,
  ctcMax: 50_000_000,
  dayOfMonthMax: 28,
  formulaMax: 200,
} as const;
