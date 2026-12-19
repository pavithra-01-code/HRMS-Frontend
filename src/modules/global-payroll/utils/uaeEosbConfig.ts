import type { FormulaAstNode } from '@/services/hrms/globalPayroll';

export type EosbCalculationMethod =
  | 'UAE_LABOUR_LAW_STANDARD'
  | 'MONTHLY_ACCRUAL'
  | 'TERMINATION_SETTLEMENT'
  | 'ALTERNATIVE_SAVINGS_SCHEME';

export type EosbServiceBasis =
  | 'CompletedYears'
  | 'EligibleServiceYears'
  | 'ProRataService';

export type EosbSalaryBaseVariable = 'Salary.Basic' | 'Salary.Gross' | 'Salary.Base';

export interface UaeEosbServiceTier {
  id: string;
  fromYears: number;
  toYears: number | null;
  daysPerYear: number;
  description: string;
}

export interface UaeEosbConfig {
  linkedComponent: string;
  scheme: string;
  calculationMethod: EosbCalculationMethod;
  calculationMode: 'MonthlyAccrual' | 'TerminationSettlement';
  serviceBasis: EosbServiceBasis;
  eligibleSalaryBase: EosbSalaryBaseVariable;
  minEligibleServiceYears: number;
  serviceThresholdYears: number;
  firstFiveYearsDaysPerYear: number;
  additionalYearsDaysPerYear: number;
  serviceTiers: UaeEosbServiceTier[];
  dayDivisor: number;
  proratePartialYear: boolean;
  maxCapMonths: number;
  maxCapAmount: number | null;
  excludeUnpaidAbsence: boolean;
  employerOnly: true;
  reducesNetPay: false;
  supportsAlternativeSavingsScheme: boolean;
  verified: boolean;
  source: string;
  verificationDate: string | null;
}

export function createDefaultEosbTiers(
  threshold = 5,
  firstDays = 21,
  subsequentDays = 30,
): UaeEosbServiceTier[] {
  return [
    {
      id: 'tier-1',
      fromYears: 0,
      toYears: threshold,
      daysPerYear: firstDays,
      description: `First ${threshold} Years`,
    },
    {
      id: 'tier-2',
      fromYears: threshold,
      toYears: null,
      daysPerYear: subsequentDays,
      description: `Above ${threshold} Years`,
    },
  ];
}

export function computeServiceDurationFromDates(
  joiningDate?: string,
  terminationDate?: string,
): { years: number; months: number; days: number; totalYears: number } | null {
  if (!joiningDate || !terminationDate) return null;
  const start = new Date(joiningDate);
  const end = new Date(terminationDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return null;
  const totalDays = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  const years = Math.floor(totalDays / 365);
  const remAfterYears = totalDays % 365;
  const months = Math.floor(remAfterYears / 30);
  const days = remAfterYears % 30;
  return {
    years,
    months,
    days,
    totalYears: Math.round((totalDays / 365) * 10000) / 10000,
  };
}

export const EOSB_CALCULATION_METHOD_OPTIONS: Array<{
  value: EosbCalculationMethod;
  label: string;
  description: string;
}> = [
  {
    value: 'UAE_LABOUR_LAW_STANDARD',
    label: 'UAE Labour Law (Standard)',
    description: 'Tiered service-based gratuity per Federal Decree-Law No. 33 of 2021 (Article 51)',
  },
  {
    value: 'TERMINATION_SETTLEMENT',
    label: 'End-of-Service Settlement',
    description: 'Full service gratuity evaluated at separation / final settlement',
  },
  {
    value: 'MONTHLY_ACCRUAL',
    label: 'Monthly Employer Accrual',
    description: 'Monthly employer provision tracked separately from employee net pay',
  },
  {
    value: 'ALTERNATIVE_SAVINGS_SCHEME',
    label: 'Alternative Savings Scheme',
    description: 'Voluntary alternative EOSB savings arrangement (where enrolled)',
  },
];

export const EOSB_SERVICE_BASIS_OPTIONS: Array<{
  value: EosbServiceBasis;
  label: string;
}> = [
  { value: 'CompletedYears', label: 'Completed Years' },
  { value: 'EligibleServiceYears', label: 'Eligible Service Years' },
  { value: 'ProRataService', label: 'Pro-rata Service' },
];

export const EOSB_SALARY_BASE_OPTIONS: Array<{
  value: EosbSalaryBaseVariable;
  label: string;
}> = [
  { value: 'Salary.Basic', label: 'Basic Salary' },
  { value: 'Salary.Base', label: 'Base Salary' },
  { value: 'Salary.Gross', label: 'Gross Salary (only if explicitly required)' },
];

export function defaultUaeEosbConfig(): UaeEosbConfig {
  return {
    linkedComponent: 'EOSB_GRATUITY',
    scheme: 'STANDARD_GRATUITY',
    calculationMethod: 'UAE_LABOUR_LAW_STANDARD',
    calculationMode: 'MonthlyAccrual',
    serviceBasis: 'CompletedYears',
    eligibleSalaryBase: 'Salary.Basic',
    minEligibleServiceYears: 1,
    serviceThresholdYears: 5,
    firstFiveYearsDaysPerYear: 21,
    additionalYearsDaysPerYear: 30,
    serviceTiers: createDefaultEosbTiers(5, 21, 30),
    dayDivisor: 30,
    proratePartialYear: true,
    maxCapMonths: 24,
    maxCapAmount: null,
    excludeUnpaidAbsence: true,
    employerOnly: true,
    reducesNetPay: false,
    supportsAlternativeSavingsScheme: true,
    verified: false,
    source: 'UAE Federal Decree-Law No. 33 of 2021 (Article 51)',
    verificationDate: null,
  };
}

export function isUaeEosbRule(code?: string | null, ruleType?: string | null): boolean {
  const c = (code ?? '').trim().toUpperCase();
  const rt = (ruleType ?? '').trim().toUpperCase();
  return rt === 'EOSB_GRATUITY' || c.includes('EOSB') || c.includes('GRATUITY');
}

export function parseUaeEosbConfig(ratesJson?: string | null): UaeEosbConfig {
  const base = defaultUaeEosbConfig();
  if (!ratesJson) return base;
  try {
    const raw = JSON.parse(ratesJson) as Record<string, unknown>;
    if (!raw || typeof raw !== 'object') return base;

    const num = (key: string, fallback: number): number => {
      const v = raw[key];
      if (typeof v === 'number' && Number.isFinite(v)) return v;
      if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v);
      return fallback;
    };

    const optNum = (key: string): number | null => {
      const v = raw[key];
      if (v === null || v === undefined || v === '') return null;
      const n = Number(v);
      return Number.isFinite(n) && n > 0 ? n : null;
    };

    const bool = (key: string, fallback: boolean): boolean =>
      typeof raw[key] === 'boolean' ? (raw[key] as boolean) : fallback;

    const str = (key: string, fallback: string): string =>
      typeof raw[key] === 'string' && (raw[key] as string).trim()
        ? (raw[key] as string).trim()
        : fallback;

    const method = str('calculationMethod', base.calculationMethod) as EosbCalculationMethod;
    const basis = str('serviceBasis', base.serviceBasis) as EosbServiceBasis;
    const salaryBase = str('eligibleSalaryBase', base.eligibleSalaryBase) as EosbSalaryBaseVariable;

    return {
      ...base,
      linkedComponent: str('linkedComponent', base.linkedComponent),
      scheme: str('scheme', base.scheme),
      calculationMethod: EOSB_CALCULATION_METHOD_OPTIONS.some((o) => o.value === method)
        ? method
        : base.calculationMethod,
      calculationMode:
        str('calculationMode', base.calculationMode) === 'TerminationSettlement'
          ? 'TerminationSettlement'
          : 'MonthlyAccrual',
      serviceBasis: EOSB_SERVICE_BASIS_OPTIONS.some((o) => o.value === basis)
        ? basis
        : base.serviceBasis,
      eligibleSalaryBase: EOSB_SALARY_BASE_OPTIONS.some((o) => o.value === salaryBase)
        ? salaryBase
        : base.eligibleSalaryBase,
      minEligibleServiceYears: Math.max(0, num('minEligibleServiceYears', base.minEligibleServiceYears)),
      serviceThresholdYears: Math.max(1, num('serviceThresholdYears', base.serviceThresholdYears)),
      firstFiveYearsDaysPerYear: Math.max(0, num('firstFiveYearsDaysPerYear', base.firstFiveYearsDaysPerYear)),
      additionalYearsDaysPerYear: Math.max(0, num('additionalYearsDaysPerYear', base.additionalYearsDaysPerYear)),
      serviceTiers: Array.isArray(raw.serviceTiers) && raw.serviceTiers.length > 0
        ? (raw.serviceTiers as Array<Record<string, unknown>>).map((t, idx) => ({
            id: typeof t.id === 'string' && t.id ? t.id : `tier-${idx + 1}`,
            fromYears: Math.max(0, Number(t.fromYears) || 0),
            toYears: t.toYears === null || t.toYears === undefined || t.toYears === '' ? null : Number(t.toYears),
            daysPerYear: Math.max(0, Number(t.daysPerYear) || 0),
            description: typeof t.description === 'string' ? t.description : `Tier ${idx + 1}`,
          }))
        : createDefaultEosbTiers(
            Math.max(1, num('serviceThresholdYears', base.serviceThresholdYears)),
            Math.max(0, num('firstFiveYearsDaysPerYear', base.firstFiveYearsDaysPerYear)),
            Math.max(0, num('additionalYearsDaysPerYear', base.additionalYearsDaysPerYear)),
          ),
      dayDivisor: Math.max(1, num('dayDivisor', base.dayDivisor)),
      proratePartialYear: bool('proratePartialYear', base.proratePartialYear),
      maxCapMonths: Math.max(0, num('maxCapMonths', base.maxCapMonths)),
      maxCapAmount: optNum('maxCapAmount'),
      excludeUnpaidAbsence: bool('excludeUnpaidAbsence', base.excludeUnpaidAbsence),
      employerOnly: true,
      reducesNetPay: false,
      supportsAlternativeSavingsScheme: bool(
        'supportsAlternativeSavingsScheme',
        base.supportsAlternativeSavingsScheme,
      ),
      verified: bool('verified', base.verified),
      source: str('source', base.source),
      verificationDate:
        typeof raw.verificationDate === 'string' && raw.verificationDate.trim()
          ? raw.verificationDate.trim()
          : null,
    };
  } catch {
    return base;
  }
}

export function serializeUaeEosbConfig(cfg: UaeEosbConfig): {
  ratesJson: string;
  slabsJson: string;
} {
  const payload = {
    linkedComponent: cfg.linkedComponent || 'EOSB_GRATUITY',
    scheme: cfg.scheme || 'STANDARD_GRATUITY',
    calculationMethod: cfg.calculationMethod,
    calculationMode: cfg.calculationMode,
    serviceBasis: cfg.serviceBasis,
    eligibleSalaryBase: cfg.eligibleSalaryBase,
    minEligibleServiceYears: cfg.minEligibleServiceYears,
    serviceThresholdYears: cfg.serviceThresholdYears,
    firstFiveYearsDaysPerYear: cfg.firstFiveYearsDaysPerYear,
    additionalYearsDaysPerYear: cfg.additionalYearsDaysPerYear,
    serviceTiers: cfg.serviceTiers,
    dayDivisor: cfg.dayDivisor,
    proratePartialYear: cfg.proratePartialYear,
    maxCapMonths: cfg.maxCapMonths,
    maxCapAmount: cfg.maxCapAmount,
    excludeUnpaidAbsence: cfg.excludeUnpaidAbsence,
    employerOnly: true,
    reducesNetPay: false,
    supportsAlternativeSavingsScheme: cfg.supportsAlternativeSavingsScheme,
    verified: cfg.verified,
    source: cfg.source,
    verificationDate: cfg.verificationDate,
  };

  const slabs = [
    { fromYear: 0, toYear: cfg.minEligibleServiceYears, daysPerYear: 0 },
    {
      fromYear: cfg.minEligibleServiceYears,
      toYear: cfg.serviceThresholdYears,
      daysPerYear: cfg.firstFiveYearsDaysPerYear,
    },
    {
      fromYear: cfg.serviceThresholdYears,
      toYear: null,
      daysPerYear: cfg.additionalYearsDaysPerYear,
    },
  ];

  return {
    ratesJson: JSON.stringify(payload),
    slabsJson: JSON.stringify(slabs),
  };
}

/**
 * Builds a sandboxed AST node for UAE EOSB Gratuity using only existing supported
 * AST nodes and UAE catalog variables (Config.EOSB.*, Salary.*, Employee.EligibleServiceYears).
 */
export function buildUaeEosbFormulaAst(cfg: UaeEosbConfig): FormulaAstNode {
  const salaryVar = cfg.eligibleSalaryBase || 'Salary.Basic';

  const uncappedAmount: FormulaAstNode = {
    kind: 'binary',
    operator: '*',
    left: {
      kind: 'binary',
      operator: '/',
      left: { kind: 'variable', name: salaryVar },
      right: { kind: 'variable', name: 'Config.EOSB.DayDivisor' },
    },
    right: {
      kind: 'binary',
      operator: '+',
      left: {
        kind: 'binary',
        operator: '*',
        left: { kind: 'variable', name: 'Config.EOSB.FirstPeriodDaysPerYear' },
        right: {
          kind: 'function',
          name: 'Min',
          arguments: [
            { kind: 'variable', name: 'Employee.EligibleServiceYears' },
            { kind: 'variable', name: 'Config.EOSB.ServiceThresholdYears' },
          ],
        },
      },
      right: {
        kind: 'binary',
        operator: '*',
        left: { kind: 'variable', name: 'Config.EOSB.SubsequentPeriodDaysPerYear' },
        right: {
          kind: 'function',
          name: 'Max',
          arguments: [
            {
              kind: 'binary',
              operator: '-',
              left: { kind: 'variable', name: 'Employee.EligibleServiceYears' },
              right: { kind: 'variable', name: 'Config.EOSB.ServiceThresholdYears' },
            },
            { kind: 'literal', number: 0 },
          ],
        },
      },
    },
  };

  const monthsCapNode: FormulaAstNode = {
    kind: 'binary',
    operator: '*',
    left: { kind: 'variable', name: salaryVar },
    right: { kind: 'variable', name: 'Config.EOSB.MaxCapMonths' },
  };

  // Apply months cap if > 0, and also apply optional fixed AED cap if > 0
  const cappedByMonths: FormulaAstNode = {
    kind: 'conditional',
    condition: {
      kind: 'binary',
      operator: '>',
      left: { kind: 'variable', name: 'Config.EOSB.MaxCapMonths' },
      right: { kind: 'literal', number: 0 },
    },
    then: {
      kind: 'function',
      name: 'Min',
      arguments: [uncappedAmount, monthsCapNode],
    },
    else: uncappedAmount,
  };

  const cappedFinal: FormulaAstNode = {
    kind: 'conditional',
    condition: {
      kind: 'binary',
      operator: '>',
      left: { kind: 'variable', name: 'Config.EOSB.MaxCapAmount' },
      right: { kind: 'literal', number: 0 },
    },
    then: {
      kind: 'function',
      name: 'Min',
      arguments: [cappedByMonths, { kind: 'variable', name: 'Config.EOSB.MaxCapAmount' }],
    },
    else: cappedByMonths,
  };

  return {
    kind: 'conditional',
    condition: {
      kind: 'binary',
      operator: '<',
      left: { kind: 'variable', name: 'Employee.EligibleServiceYears' },
      right: { kind: 'variable', name: 'Config.EOSB.MinEligibleServiceYears' },
    },
    then: { kind: 'literal', number: 0 },
    else: cappedFinal,
  };
}

/**
 * Checks whether an AST matches a guided EOSB gratuity structure (either config-driven
 * or the seeded standard UAE_EOSB AST). Returns false for custom ASTs so we warn
 * before switching from Advanced AST Mode back to Guided Mode.
 */
export function canRepresentEosbAstInGuided(ast: FormulaAstNode | null): boolean {
  if (!ast) return true;
  if (ast.kind !== 'conditional') return false;
  const cond = ast.condition;
  if (
    !cond ||
    cond.kind !== 'binary' ||
    cond.operator !== '<' ||
    cond.left?.kind !== 'variable' ||
    (cond.left.name !== 'Employee.EligibleServiceYears' &&
      cond.left.name !== 'Input.EligibleServiceYears')
  ) {
    return false;
  }
  if (ast.then?.kind !== 'literal' || (ast.then.number ?? 0) !== 0) return false;
  const json = JSON.stringify(ast);
  return (
    (json.includes('Config.EOSB.FirstPeriodDaysPerYear') || json.includes('"number":21')) &&
    (json.includes('Config.EOSB.SubsequentPeriodDaysPerYear') || json.includes('"number":30'))
  );
}

/**
 * Dynamic human-readable Rule Summary based purely on the live configuration.
 */
export function buildEosbRuleSummary(cfg: UaeEosbConfig): string {
  const baseLabel =
    EOSB_SALARY_BASE_OPTIONS.find((o) => o.value === cfg.eligibleSalaryBase)?.label ??
    'Basic Salary';
  const basisLabel =
    EOSB_SERVICE_BASIS_OPTIONS.find((o) => o.value === cfg.serviceBasis)?.label ??
    cfg.serviceBasis;
  const prorationText = cfg.proratePartialYear
    ? `with pro-rata applied for partial years (${basisLabel})`
    : `using completed years only without partial-year proration (${basisLabel})`;

  const capParts: string[] = [];
  if (cfg.maxCapMonths > 0) capParts.push(`${cfg.maxCapMonths} months of ${baseLabel}`);
  if (cfg.maxCapAmount && cfg.maxCapAmount > 0)
    capParts.push(`AED ${cfg.maxCapAmount.toLocaleString('en-US')}`);
  const capText =
    capParts.length > 0 ? ` Capped at ${capParts.join(' / ')}.` : ' No maximum cap configured.';

  return `Gratuity is calculated on ${baseLabel} (daily divisor: ${cfg.dayDivisor}): ${cfg.firstFiveYearsDaysPerYear} days per year for the first ${cfg.serviceThresholdYears} years and ${cfg.additionalYearsDaysPerYear} days per year thereafter, ${prorationText}. Minimum eligible service: ${cfg.minEligibleServiceYears} year(s).${capText} Classified as an employer liability — never deducted from employee Net Pay.`;
}

/**
 * Maps backend validation errors into clear, field-actionable messages while
 * preserving technical details.
 */
export function formatEosbValidationMessage(raw: string): {
  title: string;
  detail: string;
  fieldHint?: string;
} {
  const lower = raw.toLowerCase();
  if (lower.includes('circular')) {
    return {
      title: 'This formula creates a circular dependency with another calculation.',
      detail: raw,
      fieldHint: 'Formula Builder',
    };
  }
  if (lower.includes('unknown variable') || lower.includes('not allowed') || lower.includes('unsupported variable')) {
    return {
      title: 'The selected variable is not supported by the current UAE formula catalog.',
      detail: raw,
      fieldHint: 'Eligible Salary Base / Formula Builder',
    };
  }
  if (lower.includes('service')) {
    return {
      title: 'The eligible service value is not valid for the configured calculation method.',
      detail: raw,
      fieldHint: 'Service Period / Service Basis',
    };
  }
  if (lower.includes('missing') || lower.includes('required')) {
    return {
      title: 'Required gratuity configuration is missing.',
      detail: raw,
      fieldHint: 'Gratuity Configuration',
    };
  }
  return {
    title: 'The formula structure is invalid. Review the highlighted calculation fields.',
    detail: raw,
    fieldHint: 'Formula Builder',
  };
}
