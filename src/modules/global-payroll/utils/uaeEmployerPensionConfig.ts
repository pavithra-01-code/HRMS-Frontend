import type { FormulaAstNode } from '@/services/hrms/globalPayroll';

export type EmployerPensionCalcMethod = 'Percentage' | 'Fixed' | 'Formula';

export type EmployerPensionSalaryBase =
  | 'Salary.Basic'
  | 'Salary.ContributionAccountSalary'
  | 'Salary.Base';

export type EmployerPensionEmployeeCategory =
  | 'AllEmployees'
  | 'UaeNationals'
  | 'GccNationals'
  | 'Expatriates';

export interface UaeEmployerPensionConfig {
  linkedComponent: string;
  calculationMethod: EmployerPensionCalcMethod;
  contributionSalaryBasis: EmployerPensionSalaryBase;
  employerRate: number;
  fixedContribution: number;
  minContributionSalary: number | null;
  maxContributionSalary: number | null;
  employeeCategory: EmployerPensionEmployeeCategory;
  applicableLegalEntity: string;
  excludeGpssaCovered: boolean;
  includePartTimeEmployees: boolean;
  includeContractEmployees: boolean;
  preventDuplicateWithGpssaEmployer: boolean;
  employerOnly: true;
  reducesNetPay: false;
  verified: boolean;
  source: string;
  verificationDate: string | null;
}

export const EMPLOYER_PENSION_CALC_METHODS: Array<{
  value: EmployerPensionCalcMethod;
  label: string;
  description: string;
}> = [
  {
    value: 'Percentage',
    label: 'Percentage of Contribution Salary',
    description: 'Clamped contribution salary multiplied by configured employer rate %',
  },
  {
    value: 'Fixed',
    label: 'Fixed Employer Contribution',
    description: 'Configured fixed monthly employer contribution in AED',
  },
  {
    value: 'Formula',
    label: 'Formula-Based Calculation',
    description: 'Custom sandboxed AST expression managed in Advanced AST Mode',
  },
];

export const EMPLOYER_PENSION_SALARY_BASES: Array<{
  value: EmployerPensionSalaryBase;
  label: string;
}> = [
  { value: 'Salary.Basic', label: 'Basic Salary' },
  { value: 'Salary.ContributionAccountSalary', label: 'Defined Pensionable Salary' },
  { value: 'Salary.Base', label: 'Base Salary' },
];

export const EMPLOYER_PENSION_CATEGORIES: Array<{
  value: EmployerPensionEmployeeCategory;
  label: string;
}> = [
  { value: 'AllEmployees', label: 'All Employees' },
  { value: 'UaeNationals', label: 'UAE Nationals' },
  { value: 'GccNationals', label: 'GCC Nationals' },
  { value: 'Expatriates', label: 'Expatriates (Supplementary Scheme)' },
];

export function isUaeEmployerPensionRule(code?: string | null, ruleType?: string | null): boolean {
  const c = (code ?? '').trim().toUpperCase();
  const rt = (ruleType ?? '').trim().toUpperCase();
  return (
    rt === 'EMPLOYER_PENSION' ||
    c.includes('EMPLOYER-PENSION') ||
    c.includes('EMPLOYER_PENSION')
  );
}

export function defaultUaeEmployerPensionConfig(): UaeEmployerPensionConfig {
  return {
    linkedComponent: 'EMPLOYER_PENSION',
    calculationMethod: 'Percentage',
    contributionSalaryBasis: 'Salary.Basic',
    employerRate: 5,
    fixedContribution: 0,
    minContributionSalary: 3000,
    maxContributionSalary: 70000,
    employeeCategory: 'AllEmployees',
    applicableLegalEntity: 'AllLegalEntities',
    excludeGpssaCovered: true,
    includePartTimeEmployees: false,
    includeContractEmployees: false,
    preventDuplicateWithGpssaEmployer: true,
    employerOnly: true,
    reducesNetPay: false,
    verified: false,
    source: 'UAE Employer Pension Liability Configuration',
    verificationDate: null,
  };
}

export function parseUaeEmployerPensionConfig(ratesJson?: string | null): UaeEmployerPensionConfig {
  const base = defaultUaeEmployerPensionConfig();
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

    const optNum = (key: string, fallback: number | null): number | null => {
      if (!(key in raw)) return fallback;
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

    const method = str('calculationMethod', base.calculationMethod) as EmployerPensionCalcMethod;
    const salaryBase = str(
      'contributionSalaryBasis',
      base.contributionSalaryBasis,
    ) as EmployerPensionSalaryBase;
    const empCategory = str(
      'employeeCategory',
      base.employeeCategory,
    ) as EmployerPensionEmployeeCategory;

    const excludeGpssa =
      'excludeGpssaCovered' in raw
        ? bool('excludeGpssaCovered', base.excludeGpssaCovered)
        : bool('preventDuplicateWithGpssaEmployer', base.excludeGpssaCovered);

    return {
      ...base,
      linkedComponent: str('linkedComponent', base.linkedComponent),
      calculationMethod: EMPLOYER_PENSION_CALC_METHODS.some((m) => m.value === method)
        ? method
        : base.calculationMethod,
      contributionSalaryBasis: EMPLOYER_PENSION_SALARY_BASES.some((s) => s.value === salaryBase)
        ? salaryBase
        : base.contributionSalaryBasis,
      employerRate: Math.max(0, num('employerRate', base.employerRate)),
      fixedContribution: Math.max(0, num('fixedContribution', base.fixedContribution)),
      minContributionSalary: optNum('minContributionSalary', base.minContributionSalary),
      maxContributionSalary: optNum('maxContributionSalary', base.maxContributionSalary),
      employeeCategory: EMPLOYER_PENSION_CATEGORIES.some((c) => c.value === empCategory)
        ? empCategory
        : base.employeeCategory,
      applicableLegalEntity: str('applicableLegalEntity', base.applicableLegalEntity),
      excludeGpssaCovered: excludeGpssa,
      includePartTimeEmployees: bool('includePartTimeEmployees', base.includePartTimeEmployees),
      includeContractEmployees: bool('includeContractEmployees', base.includeContractEmployees),
      preventDuplicateWithGpssaEmployer: excludeGpssa,
      employerOnly: true,
      reducesNetPay: false,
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

export function serializeUaeEmployerPensionConfig(cfg: UaeEmployerPensionConfig): string {
  return JSON.stringify({
    linkedComponent: cfg.linkedComponent || 'EMPLOYER_PENSION',
    calculationMethod: cfg.calculationMethod,
    contributionSalaryBasis: cfg.contributionSalaryBasis,
    employerRate: cfg.employerRate,
    fixedContribution: cfg.fixedContribution,
    minContributionSalary: cfg.minContributionSalary,
    maxContributionSalary: cfg.maxContributionSalary,
    employeeCategory: cfg.employeeCategory,
    applicableLegalEntity: cfg.applicableLegalEntity,
    excludeGpssaCovered: cfg.excludeGpssaCovered,
    includePartTimeEmployees: cfg.includePartTimeEmployees,
    includeContractEmployees: cfg.includeContractEmployees,
    preventDuplicateWithGpssaEmployer: cfg.excludeGpssaCovered,
    employerOnly: true,
    reducesNetPay: false,
    verified: cfg.verified,
    source: cfg.source,
    verificationDate: cfg.verificationDate,
  });
}

/**
 * Builds a sandboxed AST node for UAE Employer Pension Liability using only
 * supported UAE catalog variables (Config.Pension.*, Employee.IsGpssaCovered, Salary.*).
 */
export function buildUaeEmployerPensionFormulaAst(cfg: UaeEmployerPensionConfig): FormulaAstNode {
  const salaryVar = cfg.contributionSalaryBasis || 'Salary.Basic';

  const coreAmount: FormulaAstNode =
    cfg.calculationMethod === 'Fixed'
      ? { kind: 'variable', name: 'Config.Pension.FixedContribution' }
      : {
          kind: 'conditional',
          condition: {
            kind: 'binary',
            operator: '>',
            left: { kind: 'variable', name: 'Config.Pension.WageCeiling' },
            right: { kind: 'literal', number: 0 },
          },
          then: {
            kind: 'binary',
            operator: '/',
            left: {
              kind: 'binary',
              operator: '*',
              left: {
                kind: 'function',
                name: 'Min',
                arguments: [
                  {
                    kind: 'function',
                    name: 'Max',
                    arguments: [
                      { kind: 'variable', name: salaryVar },
                      { kind: 'variable', name: 'Config.Pension.WageFloor' },
                    ],
                  },
                  { kind: 'variable', name: 'Config.Pension.WageCeiling' },
                ],
              },
              right: { kind: 'variable', name: 'Config.Pension.EmployerRate' },
            },
            right: { kind: 'literal', number: 100 },
          },
          else: {
            kind: 'binary',
            operator: '/',
            left: {
              kind: 'binary',
              operator: '*',
              left: {
                kind: 'function',
                name: 'Max',
                arguments: [
                  { kind: 'variable', name: salaryVar },
                  { kind: 'variable', name: 'Config.Pension.WageFloor' },
                ],
              },
              right: { kind: 'variable', name: 'Config.Pension.EmployerRate' },
            },
            right: { kind: 'literal', number: 100 },
          },
        };

  // Wrap with GPSSA duplicate-prevention guard
  return {
    kind: 'conditional',
    condition: {
      kind: 'binary',
      operator: '&&',
      left: {
        kind: 'binary',
        operator: '>',
        left: { kind: 'variable', name: 'Config.Pension.ExcludeGpssaCovered' },
        right: { kind: 'literal', number: 0 },
      },
      right: {
        kind: 'binary',
        operator: '>',
        left: { kind: 'variable', name: 'Employee.IsGpssaCovered' },
        right: { kind: 'literal', number: 0 },
      },
    },
    then: { kind: 'literal', number: 0 },
    else: coreAmount,
  };
}

export function canRepresentEmployerPensionAstInGuided(ast: FormulaAstNode | null): boolean {
  if (!ast) return true;
  const json = JSON.stringify(ast);
  return (
    json.includes('Config.Pension.EmployerRate') ||
    json.includes('Config.Pension.FixedContribution')
  );
}

export function validateUaeEmployerPensionConfig(
  cfg: UaeEmployerPensionConfig,
  effectiveFrom: string,
  effectiveTo: string,
): string[] {
  const errors: string[] = [];
  if (!effectiveFrom.trim()) {
    errors.push('Effective From date is required.');
  }
  if (effectiveFrom.trim() && effectiveTo.trim() && effectiveTo < effectiveFrom) {
    errors.push('Effective To date cannot be earlier than Effective From date.');
  }
  if (cfg.calculationMethod === 'Percentage') {
    if (!Number.isFinite(cfg.employerRate) || cfg.employerRate < 0 || cfg.employerRate > 100) {
      errors.push('Employer Contribution Rate must be between 0% and 100%.');
    }
  }
  if (cfg.calculationMethod === 'Fixed') {
    if (!Number.isFinite(cfg.fixedContribution) || cfg.fixedContribution < 0) {
      errors.push('Fixed Employer Contribution must be a non-negative amount.');
    }
  }
  if (
    cfg.minContributionSalary !== null &&
    cfg.maxContributionSalary !== null &&
    cfg.minContributionSalary > cfg.maxContributionSalary
  ) {
    errors.push('Minimum Contribution Salary cannot exceed Maximum Contribution Salary.');
  }
  return errors;
}

export function buildEmployerPensionPlainExplanation(cfg: UaeEmployerPensionConfig): string {
  const baseLabel =
    EMPLOYER_PENSION_SALARY_BASES.find((b) => b.value === cfg.contributionSalaryBasis)?.label ??
    cfg.contributionSalaryBasis;
  const limits =
    cfg.minContributionSalary || cfg.maxContributionSalary
      ? ` clamped between ${cfg.minContributionSalary ? `AED ${cfg.minContributionSalary.toLocaleString('en-US')}` : 'no minimum'} and ${cfg.maxContributionSalary ? `AED ${cfg.maxContributionSalary.toLocaleString('en-US')}` : 'no maximum'}`
      : '';
  const gpssaGuard = cfg.excludeGpssaCovered
    ? ' Employees already covered under GPSSA are excluded to prevent duplicate employer pension contributions.'
    : ' Coordination with GPSSA is disabled — verify no duplicate employer pension liability occurs.';

  if (cfg.calculationMethod === 'Fixed') {
    return `Fixed monthly employer pension liability of AED ${cfg.fixedContribution.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.${gpssaGuard} Classified as Employer Liability (Employee Net Pay impact: AED 0.00).`;
  }
  return `Employer pension liability calculated as ${cfg.employerRate}% of ${baseLabel}${limits}.${gpssaGuard} Classified as Employer Liability (Employee Net Pay impact: AED 0.00).`;
}
