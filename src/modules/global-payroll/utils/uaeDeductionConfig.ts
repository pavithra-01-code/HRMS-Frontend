export const UAE_DEDUCTION_CODES = [
  'SALARY_ADVANCE',
  'LOAN_EMI',
  'FINE',
  'DAMAGE_RECOVERY',
  'LOP',
  'NOTICE_PERIOD_RECOVERY',
  'HEALTH_COPAY',
] as const;

export type UaeDeductionCode = (typeof UAE_DEDUCTION_CODES)[number];

export interface UaeDeductionConfig {
  country: string;
  calculationMethod: string;
  calculationBasis: 'Gross' | 'Basic' | 'DailyWage' | 'ApprovedTransaction';
  recoveryType: 'Full' | 'Instalment' | 'Percentage';
  percentageOrFixedAmount: number | null;
  maxDeductionAmount: number | null;
  maxMonthlyRecovery: number | null;
  employeeEligibility: string;
  mandatory: boolean;
  approvalRequired: boolean;
  // Component-specific settings
  maxAdvanceAmount?: number | null;
  instalmentCount?: number | null;
  monthlyRecoveryPolicy?: string;
  interestPolicy?: string;
  emiMethod?: string;
  outstandingBalanceControl?: boolean;
  maxMonthlyWagePercent?: number | null;
  disciplinaryReferenceRequired?: boolean;
  fiveDaysWageMonthlyLimit?: boolean;
  recoverySchedule?: string;
  courtApprovedException?: boolean;
  payrollDivisor?: number | null;
  unpaidDayProration?: string;
  noticeDays?: number | null;
  servedDays?: number | null;
  lastWageBasis?: string;
  insurancePlan?: string;
  copayPercentage?: number | null;
  claimLimit?: number | null;
  employeeSharePercent?: number | null;
}

export function isUaeDeductionComponent(code?: string | null): code is UaeDeductionCode {
  if (!code) return false;
  return (UAE_DEDUCTION_CODES as readonly string[]).includes(code.trim().toUpperCase());
}

export function defaultFormulaReferenceForDeduction(code: string): string {
  switch (code.trim().toUpperCase()) {
    case 'SALARY_ADVANCE':
      return 'UAE_SALARY_ADVANCE';
    case 'LOAN_EMI':
      return 'UAE_LOAN_EMI';
    case 'FINE':
      return 'UAE_FINE';
    case 'DAMAGE_RECOVERY':
      return 'UAE_DAMAGE_RECOVERY';
    case 'LOP':
      return 'UAE_LOP';
    case 'NOTICE_PERIOD_RECOVERY':
      return 'UAE_NOTICE_RECOVERY';
    case 'HEALTH_COPAY':
      return 'UAE_HEALTH_COPAY';
    default:
      return '';
  }
}

export function createDefaultUaeDeductionConfig(code: string): UaeDeductionConfig {
  const upper = code.trim().toUpperCase();
  const base: UaeDeductionConfig = {
    country: 'AE',
    calculationMethod: 'Formula',
    calculationBasis: 'ApprovedTransaction',
    recoveryType: 'Full',
    percentageOrFixedAmount: null,
    maxDeductionAmount: null,
    maxMonthlyRecovery: null,
    employeeEligibility: 'All eligible UAE employees with approved transaction',
    mandatory: false,
    approvalRequired: true,
  };

  switch (upper) {
    case 'SALARY_ADVANCE':
      return {
        ...base,
        recoveryType: 'Instalment',
        maxAdvanceAmount: null,
        instalmentCount: 5,
        monthlyRecoveryPolicy: 'CappedByOutstandingBalance',
      };
    case 'LOAN_EMI':
      return {
        ...base,
        recoveryType: 'Instalment',
        interestPolicy: 'ZeroInterest',
        emiMethod: 'EqualMonthlyInstalment',
        outstandingBalanceControl: true,
      };
    case 'FINE':
      return {
        ...base,
        calculationBasis: 'Gross',
        maxMonthlyWagePercent: 5,
        disciplinaryReferenceRequired: true,
      };
    case 'DAMAGE_RECOVERY':
      return {
        ...base,
        calculationBasis: 'DailyWage',
        recoveryType: 'Instalment',
        fiveDaysWageMonthlyLimit: true,
        recoverySchedule: 'MonthlyCapped',
        courtApprovedException: false,
      };
    case 'LOP':
      return {
        ...base,
        calculationBasis: 'Gross',
        payrollDivisor: 30,
        unpaidDayProration: 'CalendarDays',
        mandatory: true,
      };
    case 'NOTICE_PERIOD_RECOVERY':
      return {
        ...base,
        calculationBasis: 'DailyWage',
        payrollDivisor: 30,
        noticeDays: 30,
        servedDays: 0,
        lastWageBasis: 'MonthlyGross',
      };
    case 'HEALTH_COPAY':
      return {
        ...base,
        calculationBasis: 'ApprovedTransaction',
        recoveryType: 'Percentage',
        insurancePlan: 'StandardUAEPlan',
        copayPercentage: 20,
        claimLimit: 1000,
        employeeSharePercent: 20,
      };
    default:
      return base;
  }
}

function toNumOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function parseUaeDeductionConfigJson(
  code: string,
  eligibilityJson?: string | null,
): UaeDeductionConfig {
  const def = createDefaultUaeDeductionConfig(code);
  if (!eligibilityJson?.trim()) return def;
  try {
    const raw = JSON.parse(eligibilityJson) as Record<string, unknown>;
    return {
      ...def,
      country: typeof raw.country === 'string' && raw.country ? raw.country : def.country,
      calculationMethod:
        typeof raw.calculationMethod === 'string' && raw.calculationMethod
          ? raw.calculationMethod
          : def.calculationMethod,
      calculationBasis:
        raw.calculationBasis === 'Gross' ||
        raw.calculationBasis === 'Basic' ||
        raw.calculationBasis === 'DailyWage' ||
        raw.calculationBasis === 'ApprovedTransaction'
          ? raw.calculationBasis
          : def.calculationBasis,
      recoveryType:
        raw.recoveryType === 'Full' ||
        raw.recoveryType === 'Instalment' ||
        raw.recoveryType === 'Percentage'
          ? raw.recoveryType
          : def.recoveryType,
      percentageOrFixedAmount:
        'percentageOrFixedAmount' in raw
          ? toNumOrNull(raw.percentageOrFixedAmount)
          : def.percentageOrFixedAmount,
      maxDeductionAmount:
        'maxDeductionAmount' in raw ? toNumOrNull(raw.maxDeductionAmount) : def.maxDeductionAmount,
      maxMonthlyRecovery:
        'maxMonthlyRecovery' in raw ? toNumOrNull(raw.maxMonthlyRecovery) : def.maxMonthlyRecovery,
      employeeEligibility:
        typeof raw.employeeEligibility === 'string'
          ? raw.employeeEligibility
          : def.employeeEligibility,
      mandatory: typeof raw.mandatory === 'boolean' ? raw.mandatory : def.mandatory,
      approvalRequired:
        typeof raw.approvalRequired === 'boolean' ? raw.approvalRequired : def.approvalRequired,
      maxAdvanceAmount:
        'maxAdvanceAmount' in raw ? toNumOrNull(raw.maxAdvanceAmount) : def.maxAdvanceAmount,
      instalmentCount:
        'instalmentCount' in raw ? toNumOrNull(raw.instalmentCount) : def.instalmentCount,
      monthlyRecoveryPolicy:
        typeof raw.monthlyRecoveryPolicy === 'string'
          ? raw.monthlyRecoveryPolicy
          : def.monthlyRecoveryPolicy,
      interestPolicy:
        typeof raw.interestPolicy === 'string' ? raw.interestPolicy : def.interestPolicy,
      emiMethod: typeof raw.emiMethod === 'string' ? raw.emiMethod : def.emiMethod,
      outstandingBalanceControl:
        typeof raw.outstandingBalanceControl === 'boolean'
          ? raw.outstandingBalanceControl
          : def.outstandingBalanceControl,
      maxMonthlyWagePercent:
        'maxMonthlyWagePercent' in raw
          ? toNumOrNull(raw.maxMonthlyWagePercent)
          : def.maxMonthlyWagePercent,
      disciplinaryReferenceRequired:
        typeof raw.disciplinaryReferenceRequired === 'boolean'
          ? raw.disciplinaryReferenceRequired
          : def.disciplinaryReferenceRequired,
      fiveDaysWageMonthlyLimit:
        typeof raw.fiveDaysWageMonthlyLimit === 'boolean'
          ? raw.fiveDaysWageMonthlyLimit
          : def.fiveDaysWageMonthlyLimit,
      recoverySchedule:
        typeof raw.recoverySchedule === 'string' ? raw.recoverySchedule : def.recoverySchedule,
      courtApprovedException:
        typeof raw.courtApprovedException === 'boolean'
          ? raw.courtApprovedException
          : def.courtApprovedException,
      payrollDivisor:
        'payrollDivisor' in raw ? toNumOrNull(raw.payrollDivisor) : def.payrollDivisor,
      unpaidDayProration:
        typeof raw.unpaidDayProration === 'string'
          ? raw.unpaidDayProration
          : def.unpaidDayProration,
      noticeDays: 'noticeDays' in raw ? toNumOrNull(raw.noticeDays) : def.noticeDays,
      servedDays: 'servedDays' in raw ? toNumOrNull(raw.servedDays) : def.servedDays,
      lastWageBasis:
        typeof raw.lastWageBasis === 'string' ? raw.lastWageBasis : def.lastWageBasis,
      insurancePlan:
        typeof raw.insurancePlan === 'string' ? raw.insurancePlan : def.insurancePlan,
      copayPercentage:
        'copayPercentage' in raw ? toNumOrNull(raw.copayPercentage) : def.copayPercentage,
      claimLimit: 'claimLimit' in raw ? toNumOrNull(raw.claimLimit) : def.claimLimit,
      employeeSharePercent:
        'employeeSharePercent' in raw
          ? toNumOrNull(raw.employeeSharePercent)
          : def.employeeSharePercent,
    };
  } catch {
    return def;
  }
}

export function serializeUaeDeductionConfigJson(config: UaeDeductionConfig): string {
  return JSON.stringify({
    ...config,
    treatment: 'EmployeeDeduction',
  });
}
