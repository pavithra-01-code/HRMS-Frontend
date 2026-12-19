import type { FormulaAstNode } from '@/services/hrms/globalPayroll';

export type EsiRoundingOption = 'HalfUp' | 'Ceil' | 'Floor' | 'None';

export type IndiaEsiGuidedState = {
  wageThreshold: number;
  employeeRate: number;
  employerRate: number;
  wageComponents: string[]; // Canonical component codes e.g. ['BASIC', 'HRA', 'SPECIAL']
  continueContributionPeriod: boolean;
  period1: string;
  period2: string;
  rounding: EsiRoundingOption;
  precision: number;
};

export const INDIA_ESI_REFERENCE_DEFAULTS = {
  wageThreshold: 21000,
  employeeRate: 0.75,
  employerRate: 3.25,
  wageComponents: ['BASIC', 'HRA', 'SPECIAL'],
  period1: 'Apr–Sep',
  period2: 'Oct–Mar',
} as const;

export const INDIA_ESI_DISCLAIMER =
  'Reference statutory defaults (Threshold ₹21,000, EE 0.75%, ER 3.25%). Verify applicable ESIC contribution-period rules before publishing.';

export type IndiaEsiEmployeeCategory = {
  code: string;
  label: string;
  defaultApplicable: boolean;
  ruleSummary: string;
};

export const INDIA_ESI_EMPLOYEE_CATEGORIES: readonly IndiaEsiEmployeeCategory[] = [
  {
    code: 'PERMANENT',
    label: 'Permanent / Regular',
    defaultApplicable: true,
    ruleSummary: 'Eligible if ESI wage base ≤ threshold or covered under active contribution-period continuation.',
  },
  {
    code: 'PROBATION',
    label: 'Probation Employee',
    defaultApplicable: true,
    ruleSummary: 'Covered from date of joining when ESI wage base is within threshold; never auto-exempt.',
  },
  {
    code: 'CONTRACT',
    label: 'Contract / Fixed-Term',
    defaultApplicable: true,
    ruleSummary: 'Subject to ESIC coverage based on ESI wage base during active employment period.',
  },
  {
    code: 'PART_TIME',
    label: 'Part-Time Employee',
    defaultApplicable: true,
    ruleSummary: 'Evaluated on monthly ESI wage base against threshold; never exempt solely by employment type.',
  },
  {
    code: 'INTERN',
    label: 'Intern / Trainee',
    defaultApplicable: true,
    ruleSummary: 'Evaluated per configured statutory rule and wage base; never silently exempt by label.',
  },
] as const;

export const DEFAULT_ESI_CATALOG_COMPONENTS = [
  { code: 'BASIC', name: 'Basic Salary', category: 'Earnings' },
  { code: 'HRA', name: 'House Rent Allowance (HRA)', category: 'Earnings' },
  { code: 'SPECIAL', name: 'Special Allowance', category: 'Earnings' },
  { code: 'OTHER_EARN', name: 'Other Earnings', category: 'Earnings' },
  { code: 'BONUS', name: 'Bonus', category: 'Earnings' },
  { code: 'VARIABLE_PAY', name: 'Variable Pay', category: 'Earnings' },
  { code: 'OVERTIME', name: 'Overtime', category: 'Earnings' },
] as const;

export function normalizeEsiComponentCode(raw: string): string {
  const s = (raw || '').trim();
  if (s.toUpperCase().startsWith('COMPONENT.')) return s.slice('COMPONENT.'.length).toUpperCase();
  if (s.toUpperCase() === 'SALARY.BASIC' || s.toUpperCase() === 'BASIC_SALARY') return 'BASIC';
  if (s.toUpperCase() === 'SALARY.HRA') return 'HRA';
  if (s.toUpperCase() === 'SALARY.SPECIALALLOWANCE') return 'SPECIAL';
  return s.toUpperCase();
}

export function toEsiVariableName(componentCode: string): string {
  const norm = normalizeEsiComponentCode(componentCode);
  return norm === 'BASIC' ? 'Salary.Basic' : `Component.${norm}`;
}

export function isIndiaEsiComponent(
  countryCode?: string | null,
  componentCode?: string | null,
  formulaCode?: string | null,
  statutoryRuleCode?: string | null,
): boolean {
  if ((countryCode ?? '').trim().toUpperCase() !== 'IN') return false;
  const check = (val?: string | null) => {
    const u = (val ?? '').trim().toUpperCase();
    return u === 'ESI' || u === 'EMP_ESI' || u.startsWith('ESI-') || u.startsWith('ESI_');
  };
  return check(componentCode) || check(formulaCode) || check(statutoryRuleCode);
}

export function createDefaultIndiaEsiState(): IndiaEsiGuidedState {
  return {
    wageThreshold: INDIA_ESI_REFERENCE_DEFAULTS.wageThreshold,
    employeeRate: INDIA_ESI_REFERENCE_DEFAULTS.employeeRate,
    employerRate: INDIA_ESI_REFERENCE_DEFAULTS.employerRate,
    wageComponents: [...INDIA_ESI_REFERENCE_DEFAULTS.wageComponents],
    continueContributionPeriod: true,
    period1: INDIA_ESI_REFERENCE_DEFAULTS.period1,
    period2: INDIA_ESI_REFERENCE_DEFAULTS.period2,
    rounding: 'HalfUp',
    precision: 2,
  };
}

export function parseIndiaEsiConfig(
  wageCeiling?: number | null,
  employeeRate?: number | null,
  employerRate?: number | null,
  ratesJson?: string | null,
): IndiaEsiGuidedState {
  const base = createDefaultIndiaEsiState();
  if (typeof wageCeiling === 'number' && Number.isFinite(wageCeiling) && wageCeiling >= 0) {
    base.wageThreshold = wageCeiling;
  }
  if (typeof employeeRate === 'number' && Number.isFinite(employeeRate) && employeeRate >= 0) {
    base.employeeRate = employeeRate;
  }
  if (typeof employerRate === 'number' && Number.isFinite(employerRate) && employerRate >= 0) {
    base.employerRate = employerRate;
  }
  if (ratesJson && ratesJson.trim()) {
    try {
      const parsed = JSON.parse(ratesJson) as Record<string, unknown>;
      if (Array.isArray(parsed.wageComponents) && parsed.wageComponents.length > 0) {
        const seen = new Set<string>();
        const list: string[] = [];
        for (const item of parsed.wageComponents) {
          if (typeof item !== 'string' || !item.trim()) continue;
          const norm = normalizeEsiComponentCode(item);
          if (!seen.has(norm)) {
            seen.add(norm);
            list.push(norm);
          }
        }
        if (list.length > 0) base.wageComponents = list;
      }
      if (typeof parsed.continueContributionPeriod === 'boolean') {
        base.continueContributionPeriod = parsed.continueContributionPeriod;
      }
      if (typeof parsed.contributionPeriod1 === 'string' && parsed.contributionPeriod1.trim()) {
        base.period1 = parsed.contributionPeriod1.trim();
      }
      if (typeof parsed.contributionPeriod2 === 'string' && parsed.contributionPeriod2.trim()) {
        base.period2 = parsed.contributionPeriod2.trim();
      }
      if (
        parsed.rounding === 'HalfUp' ||
        parsed.rounding === 'Ceil' ||
        parsed.rounding === 'Floor' ||
        parsed.rounding === 'None'
      ) {
        base.rounding = parsed.rounding;
      }
      if (typeof parsed.precision === 'number' && parsed.precision >= 0 && parsed.precision <= 4) {
        base.precision = Math.floor(parsed.precision);
      }
    } catch {
      // keep defaults if legacy string
    }
  }
  return base;
}

export function serializeIndiaEsiRatesJson(state: IndiaEsiGuidedState): string {
  return JSON.stringify({
    wageThreshold: state.wageThreshold,
    employeeRate: state.employeeRate,
    employerRate: state.employerRate,
    wageComponents: state.wageComponents.map(normalizeEsiComponentCode),
    continueContributionPeriod: state.continueContributionPeriod,
    contributionPeriod1: state.period1,
    contributionPeriod2: state.period2,
    rounding: state.rounding,
    precision: state.precision,
  });
}

export function validateIndiaEsiConfig(
  state: IndiaEsiGuidedState,
  effectiveFrom?: string,
  effectiveTo?: string,
): string[] {
  const errors: string[] = [];
  if (!Number.isFinite(state.wageThreshold) || state.wageThreshold <= 0) {
    errors.push('ESI Eligibility Threshold must be greater than 0.');
  }
  if (!Number.isFinite(state.employeeRate) || state.employeeRate < 0 || state.employeeRate > 100) {
    errors.push('Employee ESI Rate must be between 0% and 100%.');
  }
  if (!Number.isFinite(state.employerRate) || state.employerRate < 0 || state.employerRate > 100) {
    errors.push('Employer ESI Rate must be between 0% and 100%.');
  }
  if (!state.wageComponents || state.wageComponents.length === 0) {
    errors.push('Select at least one salary component for the ESI Wage Base.');
  } else {
    const seen = new Set<string>();
    for (const c of state.wageComponents) {
      const norm = normalizeEsiComponentCode(c);
      if (seen.has(norm)) {
        errors.push(`Duplicate ESI wage component mapping: ${norm}.`);
      }
      seen.add(norm);
    }
  }
  if (effectiveFrom && effectiveTo && effectiveTo < effectiveFrom) {
    errors.push('Effective To date cannot be earlier than Effective From date.');
  }
  return errors;
}

export function buildIndiaEsiAst(state: IndiaEsiGuidedState): FormulaAstNode {
  const comps =
    state.wageComponents.length > 0
      ? state.wageComponents
      : [...INDIA_ESI_REFERENCE_DEFAULTS.wageComponents];

  const buildWageSum = (): FormulaAstNode => {
    let expr: FormulaAstNode = { kind: 'variable', name: toEsiVariableName(comps[0]) };
    for (let i = 1; i < comps.length; i++) {
      expr = {
        kind: 'binary',
        operator: '+',
        left: expr,
        right: { kind: 'variable', name: toEsiVariableName(comps[i]) },
      };
    }
    return expr;
  };

  return {
    kind: 'conditional',
    condition: {
      kind: 'binary',
      operator: '||',
      left: {
        kind: 'binary',
        operator: '<=',
        left: buildWageSum(),
        right: { kind: 'variable', name: 'Config.ESI.WageCeiling' },
      },
      right: {
        kind: 'binary',
        operator: '>=',
        left: { kind: 'variable', name: 'Config.ESI.ContinueCoverage' },
        right: { kind: 'literal', number: 1 },
      },
    },
    then: {
      kind: 'binary',
      operator: '/',
      left: {
        kind: 'binary',
        operator: '*',
        left: buildWageSum(),
        right: { kind: 'variable', name: 'Config.ESI.EmployeeRate' },
      },
      right: { kind: 'literal', number: 100 },
    },
    else: { kind: 'literal', number: 0 },
  };
}

export function buildIndiaEsiReadableFormula(state: IndiaEsiGuidedState): string {
  const comps = state.wageComponents.join(' + ') || 'BASIC';
  const thresh = state.wageThreshold.toLocaleString('en-IN');
  const contNote = state.continueContributionPeriod
    ? ' OR Continuing Contribution Period'
    : '';
  return `ESI Wage = ${comps} | Eligible if ESI Wage ≤ ₹${thresh}${contNote} | Employee ESI = ESI Wage × ${state.employeeRate}% | Employer ESI = ESI Wage × ${state.employerRate}% (separate employer cost)`;
}

export function resolveEsiContributionPeriod(
  month: number,
  period1 = 'Apr–Sep',
  period2 = 'Oct–Mar',
): string {
  const m = Math.max(1, Math.min(12, Math.floor(month || 4)));
  return m >= 4 && m <= 9 ? period1 : period2;
}

function applyRounding(value: number, method: EsiRoundingOption, precision: number): number {
  const factor = Math.pow(10, Math.max(0, Math.min(4, precision)));
  if (method === 'Ceil') return Math.ceil((value - Number.EPSILON) * factor) / factor;
  if (method === 'Floor') return Math.floor((value + Number.EPSILON) * factor) / factor;
  if (method === 'None') return value;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export type IndiaEsiPreviewResult = {
  totalGrossSalary: number;
  esiWageBase: number;
  eligibilityThreshold: number;
  contributionPeriod: string;
  eligibilityStatus: string;
  eligibilityReason: string;
  isEligible: boolean;
  employeeRatePercent: number;
  employeeEsi: number;
  employerRatePercent: number;
  employerEsi: number;
  totalEsiContribution: number;
  componentBreakdown: Array<{
    componentCode: string;
    componentLabel: string;
    amount: number;
    includedInEsi: boolean;
  }>;
};

export function computeIndiaEsiBreakdown(
  state: IndiaEsiGuidedState,
  params: {
    componentAmounts: Record<string, number>;
    payrollMonth: number;
    coveredInCurrentPeriod: boolean;
    employeeCategory?: string;
  },
): IndiaEsiPreviewResult {
  const includedSet = new Set(state.wageComponents.map(normalizeEsiComponentCode));
  const labelMap = new Map<string, string>(
    DEFAULT_ESI_CATALOG_COMPONENTS.map((c) => [c.code, c.name]),
  );

  let totalGross = 0;
  let esiWage = 0;
  const breakdown: IndiaEsiPreviewResult['componentBreakdown'] = [];
  const seen = new Set<string>();

  for (const [rawCode, rawAmt] of Object.entries(params.componentAmounts)) {
    const code = normalizeEsiComponentCode(rawCode);
    if (seen.has(code)) continue;
    seen.add(code);
    const amount = Math.max(0, Number(rawAmt) || 0);
    const included = includedSet.has(code);
    totalGross += amount;
    if (included) esiWage += amount;
    breakdown.push({
      componentCode: code,
      componentLabel: labelMap.get(code) ?? code,
      amount,
      includedInEsi: included,
    });
  }

  const period = resolveEsiContributionPeriod(params.payrollMonth, state.period1, state.period2);
  const catTag = params.employeeCategory ? `[${params.employeeCategory}] ` : '';

  let isEligible = false;
  let eligibilityStatus = 'Not Eligible';
  let eligibilityReason = '';

  if (esiWage <= 0 && !params.coveredInCurrentPeriod) {
    eligibilityStatus = 'Pending Eligibility Determination';
    eligibilityReason = `${catTag}ESI wage base is ₹0.00; eligibility pending salary components for ${period}.`;
  } else if (esiWage <= state.wageThreshold) {
    isEligible = true;
    eligibilityStatus = 'Eligible';
    eligibilityReason = `${catTag}ESI wage base ₹${esiWage.toLocaleString('en-IN')} is within ₹${state.wageThreshold.toLocaleString('en-IN')} threshold for ${period}.`;
  } else if (state.continueContributionPeriod && params.coveredInCurrentPeriod) {
    isEligible = true;
    eligibilityStatus = 'Continuing Coverage';
    eligibilityReason = `${catTag}ESI wage base ₹${esiWage.toLocaleString('en-IN')} exceeds ₹${state.wageThreshold.toLocaleString('en-IN')}, continuing coverage through ${period}.`;
  } else {
    isEligible = false;
    eligibilityStatus = 'Not Eligible';
    eligibilityReason = `${catTag}ESI wage base ₹${esiWage.toLocaleString('en-IN')} exceeds ₹${state.wageThreshold.toLocaleString('en-IN')} threshold for ${period}.`;
  }

  const employeeEsi = isEligible
    ? applyRounding((esiWage * state.employeeRate) / 100, state.rounding, state.precision)
    : 0;
  const employerEsi = isEligible
    ? applyRounding((esiWage * state.employerRate) / 100, state.rounding, state.precision)
    : 0;
  const totalEsi = applyRounding(employeeEsi + employerEsi, state.rounding, state.precision);

  return {
    totalGrossSalary: totalGross,
    esiWageBase: esiWage,
    eligibilityThreshold: state.wageThreshold,
    contributionPeriod: period,
    eligibilityStatus,
    eligibilityReason,
    isEligible,
    employeeRatePercent: state.employeeRate,
    employeeEsi,
    employerRatePercent: state.employerRate,
    employerEsi,
    totalEsiContribution: totalEsi,
    componentBreakdown: breakdown,
  };
}
