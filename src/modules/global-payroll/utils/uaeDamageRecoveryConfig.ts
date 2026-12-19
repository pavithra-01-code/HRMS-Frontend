import type { FormulaAstNode } from '@/services/hrms/globalPayroll';

export type DamageRecoveryCalcMethod =
  | 'DailyWageLimit'
  | 'Fixed'
  | 'DirectInput'
  | 'Percentage'
  | 'Installment'
  | 'Formula';

export type DamageRecoveryWageBase =
  | 'Salary.Basic'
  | 'Salary.Gross'
  | 'Salary.SelectedComponents';

export type DamageRecoveryDeductionBasis =
  | 'SingleOccurrence'
  | 'RecurringInstallments'
  | 'ApprovedWorkflowInput';

export type DamageRecoveryPeriod = 'OneTime' | 'Monthly' | 'CustomPeriod';

export type DamageRecoveryRounding = 'NoRounding' | 'HalfUp' | 'Down' | 'Up';

export interface UaeDamageRecoveryConfig {
  calculationMethod: DamageRecoveryCalcMethod;
  wageBase: DamageRecoveryWageBase;
  selectedWageComponents: string[];
  payrollDivisor: number;
  maximumRecoveryDays: number;
  applyMaxWageLimit: boolean;
  applyMonthlyCap: boolean;
  monthlyRecoveryCap: number;
  deductionBasis: DamageRecoveryDeductionBasis;
  defaultRecoveryAmount: number;
  percentageRate: number;
  maxDeductionPerPeriod: number;
  recoveryPeriod: DamageRecoveryPeriod;
  rounding: DamageRecoveryRounding;
  applicableLegalEntity: string;
  employeeCategory: string;
  salaryStructureScope: string;
  employmentStatusScope: string;
  allowPartialRecovery: boolean;
  requiresApproval: boolean;
  preventDuplicateIncident: boolean;
}

export const DAMAGE_RECOVERY_WAGE_BASE_OPTIONS: Array<{
  value: DamageRecoveryWageBase;
  label: string;
  description: string;
}> = [
  {
    value: 'Salary.Basic',
    label: 'Basic Salary',
    description: 'Uses Salary.Basic as the daily wage denominator base',
  },
  {
    value: 'Salary.Gross',
    label: 'Gross Salary',
    description: 'Uses Salary.Gross as the daily wage denominator base',
  },
  {
    value: 'Salary.SelectedComponents',
    label: 'Selected Salary Components',
    description: 'Uses sum of selected salary components (Salary.SelectedComponents)',
  },
];

export const DAMAGE_RECOVERY_WAGE_COMPONENTS: Array<{ code: string; label: string }> = [
  { code: 'BASIC', label: 'Basic Salary' },
  { code: 'HOUSING', label: 'Housing Allowance' },
  { code: 'TRANSPORT', label: 'Transport Allowance' },
  { code: 'COL', label: 'Cost of Living Allowance' },
  { code: 'OTHER_FIXED', label: 'Other Fixed Allowances' },
];

export const DAMAGE_RECOVERY_CALC_METHODS: Array<{
  value: DamageRecoveryCalcMethod;
  label: string;
  description: string;
}> = [
  {
    value: 'DailyWageLimit',
    label: 'Daily Wage × Maximum Recovery Days (Recommended)',
    description: 'Caps approved recovery at (Selected Wage Base / Payroll Divisor) × Maximum Recovery Days',
  },
  {
    value: 'Installment',
    label: 'Installment-Based Recovery',
    description: 'Caps monthly recovery by both outstanding balance and period limit',
  },
  {
    value: 'DirectInput',
    label: 'Direct Input (Approved Recovery)',
    description: 'Uses Input.ApprovedDamageRecovery from an approved workflow transaction',
  },
  {
    value: 'Fixed',
    label: 'Fixed Amount',
    description: 'Deduct a fixed approved recovery amount subject to configured limit',
  },
  {
    value: 'Percentage',
    label: 'Percentage of Basic Salary',
    description: 'Percentage of Salary.Basic capped by configured period limit',
  },
  {
    value: 'Formula',
    label: 'Formula-Based (Advanced AST)',
    description: 'Custom sandboxed AST expression managed in Advanced AST Mode',
  },
];

export const DAMAGE_RECOVERY_BASIS_OPTIONS: Array<{
  value: DamageRecoveryDeductionBasis;
  label: string;
}> = [
  { value: 'SingleOccurrence', label: 'Single Occurrence (Lump Sum)' },
  { value: 'RecurringInstallments', label: 'Recurring Installments' },
  { value: 'ApprovedWorkflowInput', label: 'Approved Workflow Input' },
];

export const DAMAGE_RECOVERY_PERIOD_OPTIONS: Array<{
  value: DamageRecoveryPeriod;
  label: string;
}> = [
  { value: 'OneTime', label: 'One Time' },
  { value: 'Monthly', label: 'Monthly' },
  { value: 'CustomPeriod', label: 'Custom Period' },
];

export const DAMAGE_RECOVERY_ROUNDING_OPTIONS: Array<{
  value: DamageRecoveryRounding;
  label: string;
  backendValue: string;
}> = [
  { value: 'NoRounding', label: 'No Rounding', backendValue: 'HalfUp' },
  { value: 'HalfUp', label: 'Nearest (Half Up)', backendValue: 'HalfUp' },
  { value: 'Down', label: 'Round Down', backendValue: 'Down' },
  { value: 'Up', label: 'Round Up', backendValue: 'Up' },
];

export function defaultUaeDamageRecoveryConfig(): UaeDamageRecoveryConfig {
  return {
    calculationMethod: 'DailyWageLimit',
    wageBase: 'Salary.Basic',
    selectedWageComponents: ['BASIC', 'HOUSING'],
    payrollDivisor: 30,
    maximumRecoveryDays: 5,
    applyMaxWageLimit: true,
    applyMonthlyCap: false,
    monthlyRecoveryCap: 0,
    deductionBasis: 'ApprovedWorkflowInput',
    defaultRecoveryAmount: 0,
    percentageRate: 5,
    maxDeductionPerPeriod: 5000,
    recoveryPeriod: 'Monthly',
    rounding: 'HalfUp',
    applicableLegalEntity: 'AllLegalEntities',
    employeeCategory: 'AllEmployees',
    salaryStructureScope: 'AllStructures',
    employmentStatusScope: 'Active',
    allowPartialRecovery: true,
    requiresApproval: true,
    preventDuplicateIncident: true,
  };
}

const META_PREFIX = '/*DR_CFG:';
const META_SUFFIX = '*/';

export function parseDamageRecoveryConfigFromNotes(
  notes?: string | null,
): UaeDamageRecoveryConfig {
  const base = defaultUaeDamageRecoveryConfig();
  if (!notes) return base;
  const start = notes.indexOf(META_PREFIX);
  const end = start >= 0 ? notes.indexOf(META_SUFFIX, start + META_PREFIX.length) : -1;
  if (start < 0 || end < 0) return base;
  try {
    const raw = JSON.parse(notes.slice(start + META_PREFIX.length, end)) as Partial<UaeDamageRecoveryConfig>;
    return {
      ...base,
      ...raw,
      wageBase:
        raw.wageBase === 'Salary.Gross' || raw.wageBase === 'Salary.SelectedComponents'
          ? raw.wageBase
          : 'Salary.Basic',
      selectedWageComponents:
        Array.isArray(raw.selectedWageComponents) && raw.selectedWageComponents.length > 0
          ? raw.selectedWageComponents.filter((c): c is string => typeof c === 'string')
          : base.selectedWageComponents,
      payrollDivisor: Math.max(1, Number(raw.payrollDivisor ?? base.payrollDivisor) || 30),
      maximumRecoveryDays: Math.max(0.5, Number(raw.maximumRecoveryDays ?? base.maximumRecoveryDays) || 5),
      applyMaxWageLimit:
        typeof raw.applyMaxWageLimit === 'boolean' ? raw.applyMaxWageLimit : base.applyMaxWageLimit,
      applyMonthlyCap:
        typeof raw.applyMonthlyCap === 'boolean' ? raw.applyMonthlyCap : base.applyMonthlyCap,
      monthlyRecoveryCap: Math.max(0, Number(raw.monthlyRecoveryCap ?? base.monthlyRecoveryCap) || 0),
      defaultRecoveryAmount: Math.max(0, Number(raw.defaultRecoveryAmount ?? base.defaultRecoveryAmount) || 0),
      percentageRate: Math.max(0, Number(raw.percentageRate ?? base.percentageRate) || 0),
      maxDeductionPerPeriod: Math.max(0, Number(raw.maxDeductionPerPeriod ?? base.maxDeductionPerPeriod) || 0),
      allowPartialRecovery:
        typeof raw.allowPartialRecovery === 'boolean'
          ? raw.allowPartialRecovery
          : base.allowPartialRecovery,
      requiresApproval:
        typeof raw.requiresApproval === 'boolean' ? raw.requiresApproval : base.requiresApproval,
      preventDuplicateIncident:
        typeof raw.preventDuplicateIncident === 'boolean'
          ? raw.preventDuplicateIncident
          : base.preventDuplicateIncident,
    };
  } catch {
    return base;
  }
}

export function serializeDamageRecoveryNotes(cfg: UaeDamageRecoveryConfig): string {
  const summary = buildDamageRecoveryPlainExplanation(cfg);
  return `${summary} ${META_PREFIX}${JSON.stringify(cfg)}${META_SUFFIX}`;
}

export function isDamageRecoveryComponent(code?: string | null, formulaCode?: string | null): boolean {
  const c = (code ?? '').trim().toUpperCase();
  const fc = (formulaCode ?? '').trim().toUpperCase();
  return c.includes('DAMAGE_RECOVERY') || fc.includes('DAMAGE_RECOVERY');
}

export function buildDamageRecoveryFormulaPreviewLines(cfg: UaeDamageRecoveryConfig): string[] {
  const wageVar = cfg.wageBase || 'Salary.Basic';
  const lines = [
    `DailyWage = ${wageVar} / Config.PayrollDivisor`,
    `MaximumRecovery = DailyWage * Config.MaximumRecoveryDays`,
  ];
  if (!cfg.applyMaxWageLimit) {
    lines.push(
      cfg.applyMonthlyCap
        ? 'FinalRecovery = Min(Input.ApprovedDamageRecovery, Config.MonthlyDamageLimit)'
        : 'FinalRecovery = Input.ApprovedDamageRecovery',
    );
  } else if (cfg.applyMonthlyCap) {
    lines.push(
      'FinalRecovery = Min(Min(Input.ApprovedDamageRecovery, MaximumRecovery), Config.MonthlyDamageLimit)',
    );
  } else {
    lines.push('FinalRecovery = Min(Input.ApprovedDamageRecovery, MaximumRecovery)');
  }
  return lines;
}

/**
 * Builds a sandboxed AST node for UAE Damage Recovery using only supported
 * UAE catalog variables.
 */
export function buildUaeDamageRecoveryFormulaAst(cfg: UaeDamageRecoveryConfig): FormulaAstNode {
  const approvalAndDupGuard: FormulaAstNode = {
    kind: 'binary',
    operator: '&&',
    left: {
      kind: 'binary',
      operator: '>',
      left: { kind: 'variable', name: 'Input.DamageRecoveryApproved' },
      right: { kind: 'literal', number: 0 },
    },
    right: {
      kind: 'binary',
      operator: '<=',
      left: { kind: 'variable', name: 'Input.DamageDuplicateRecoveryFlag' },
      right: { kind: 'literal', number: 0 },
    },
  };

  let coreNode: FormulaAstNode;

  if (cfg.calculationMethod === 'DailyWageLimit') {
    const wageBaseVar = cfg.wageBase || 'Salary.Basic';
    const dailyWageNode: FormulaAstNode = {
      kind: 'binary',
      operator: '/',
      left: { kind: 'variable', name: wageBaseVar },
      right: { kind: 'variable', name: 'Config.PayrollDivisor' },
    };
    const maxRecoveryNode: FormulaAstNode = {
      kind: 'binary',
      operator: '*',
      left: dailyWageNode,
      right: { kind: 'variable', name: 'Config.MaximumRecoveryDays' },
    };
    const afterWageCap: FormulaAstNode = cfg.applyMaxWageLimit
      ? {
          kind: 'function',
          name: 'Min',
          arguments: [{ kind: 'variable', name: 'Input.ApprovedDamageRecovery' }, maxRecoveryNode],
        }
      : { kind: 'variable', name: 'Input.ApprovedDamageRecovery' };

    coreNode = cfg.applyMonthlyCap
      ? {
          kind: 'conditional',
          condition: {
            kind: 'binary',
            operator: '>',
            left: { kind: 'variable', name: 'Config.MonthlyDamageLimit' },
            right: { kind: 'literal', number: 0 },
          },
          then: {
            kind: 'function',
            name: 'Min',
            arguments: [afterWageCap, { kind: 'variable', name: 'Config.MonthlyDamageLimit' }],
          },
          else: afterWageCap,
        }
      : afterWageCap;
  } else if (cfg.calculationMethod === 'Fixed') {
    const fixedAmt: FormulaAstNode =
      cfg.defaultRecoveryAmount > 0
        ? { kind: 'literal', number: cfg.defaultRecoveryAmount }
        : { kind: 'variable', name: 'Input.ApprovedDamageRecovery' };
    coreNode = {
      kind: 'conditional',
      condition: {
        kind: 'binary',
        operator: '>',
        left: { kind: 'variable', name: 'Config.MonthlyDamageLimit' },
        right: { kind: 'literal', number: 0 },
      },
      then: {
        kind: 'function',
        name: 'Min',
        arguments: [fixedAmt, { kind: 'variable', name: 'Config.MonthlyDamageLimit' }],
      },
      else: fixedAmt,
    };
  } else if (cfg.calculationMethod === 'Percentage') {
    const pctAmt: FormulaAstNode = {
      kind: 'binary',
      operator: '/',
      left: {
        kind: 'binary',
        operator: '*',
        left: { kind: 'variable', name: 'Salary.Basic' },
        right: { kind: 'literal', number: cfg.percentageRate },
      },
      right: { kind: 'literal', number: 100 },
    };
    coreNode = {
      kind: 'conditional',
      condition: {
        kind: 'binary',
        operator: '>',
        left: { kind: 'variable', name: 'Config.MonthlyDamageLimit' },
        right: { kind: 'literal', number: 0 },
      },
      then: {
        kind: 'function',
        name: 'Min',
        arguments: [pctAmt, { kind: 'variable', name: 'Config.MonthlyDamageLimit' }],
      },
      else: pctAmt,
    };
  } else if (cfg.calculationMethod === 'Installment') {
    const cappedByBalance: FormulaAstNode = {
      kind: 'function',
      name: 'Min',
      arguments: [
        { kind: 'variable', name: 'Input.ApprovedDamageRecovery' },
        { kind: 'variable', name: 'Input.DamageOutstandingBalance' },
      ],
    };
    coreNode = {
      kind: 'conditional',
      condition: {
        kind: 'binary',
        operator: '>',
        left: { kind: 'variable', name: 'Config.MonthlyDamageLimit' },
        right: { kind: 'literal', number: 0 },
      },
      then: {
        kind: 'function',
        name: 'Min',
        arguments: [cappedByBalance, { kind: 'variable', name: 'Config.MonthlyDamageLimit' }],
      },
      else: cappedByBalance,
    };
  } else {
    // DirectInput
    coreNode = {
      kind: 'conditional',
      condition: {
        kind: 'binary',
        operator: '>',
        left: { kind: 'variable', name: 'Config.MonthlyDamageLimit' },
        right: { kind: 'literal', number: 0 },
      },
      then: {
        kind: 'function',
        name: 'Min',
        arguments: [
          { kind: 'variable', name: 'Input.ApprovedDamageRecovery' },
          { kind: 'variable', name: 'Config.MonthlyDamageLimit' },
        ],
      },
      else: { kind: 'variable', name: 'Input.ApprovedDamageRecovery' },
    };
  }

  if (!cfg.requiresApproval) {
    return {
      kind: 'conditional',
      condition: {
        kind: 'binary',
        operator: '<=',
        left: { kind: 'variable', name: 'Input.DamageDuplicateRecoveryFlag' },
        right: { kind: 'literal', number: 0 },
      },
      then: coreNode,
      else: { kind: 'literal', number: 0 },
    };
  }

  return {
    kind: 'conditional',
    condition: approvalAndDupGuard,
    then: coreNode,
    else: { kind: 'literal', number: 0 },
  };
}

export function canRepresentDamageRecoveryAstInGuided(ast: FormulaAstNode | null): boolean {
  if (!ast) return true;
  const json = JSON.stringify(ast);
  return (
    json.includes('Input.ApprovedDamageRecovery') ||
    json.includes('Config.MonthlyDamageLimit') ||
    json.includes('Input.DamageOutstandingBalance') ||
    json.includes('Config.MaximumRecoveryDays')
  );
}

export function validateUaeDamageRecoveryConfig(
  cfg: UaeDamageRecoveryConfig,
  effectiveFrom: string,
  effectiveTo: string,
): string[] {
  const errors: string[] = [];
  if (!effectiveFrom.trim()) errors.push('Effective From date is required.');
  if (effectiveFrom.trim() && effectiveTo.trim() && effectiveTo < effectiveFrom) {
    errors.push('Effective To date cannot be earlier than Effective From date.');
  }
  if (cfg.payrollDivisor <= 0) errors.push('Payroll Divisor must be greater than 0.');
  if (cfg.maximumRecoveryDays <= 0) errors.push('Maximum Recovery Days must be greater than 0.');
  if (cfg.wageBase === 'Salary.SelectedComponents' && cfg.selectedWageComponents.length === 0) {
    errors.push('Select at least one salary component when using Selected Salary Components.');
  }
  if (cfg.applyMonthlyCap && cfg.monthlyRecoveryCap <= 0) {
    errors.push('Monthly Recovery Cap must be greater than 0 when enabled.');
  }
  if (cfg.defaultRecoveryAmount < 0) errors.push('Default recovery amount cannot be negative.');
  if (cfg.maxDeductionPerPeriod < 0) errors.push('Maximum deduction per period cannot be negative.');
  if (cfg.calculationMethod === 'Percentage' && (cfg.percentageRate < 0 || cfg.percentageRate > 100)) {
    errors.push('Percentage rate must be between 0% and 100%.');
  }
  return errors;
}

export function buildDamageRecoveryPlainExplanation(cfg: UaeDamageRecoveryConfig): string {
  const approvalText = cfg.requiresApproval
    ? 'Applies only to formally approved transactions and prevents duplicate incident recovery.'
    : 'Prevents duplicate incident recovery.';

  if (cfg.calculationMethod === 'DailyWageLimit') {
    const baseLabel =
      cfg.wageBase === 'Salary.Gross'
        ? 'Gross Salary'
        : cfg.wageBase === 'Salary.SelectedComponents'
          ? `Selected Components (${cfg.selectedWageComponents.join(' + ')})`
          : 'Basic Salary';
    const limitPart = cfg.applyMaxWageLimit
      ? `Daily Wage (${baseLabel} ÷ ${cfg.payrollDivisor}) × ${cfg.maximumRecoveryDays} maximum recovery days`
      : 'full approved damage amount (wage-day cap disabled)';
    const capPart =
      cfg.applyMonthlyCap && cfg.monthlyRecoveryCap > 0
        ? ` and capped at AED ${cfg.monthlyRecoveryCap.toLocaleString('en-US', { minimumFractionDigits: 2 })} per month`
        : '';
    return `Recover Min(Approved Damage Amount, ${limitPart})${capPart}. ${approvalText} Employee Deduction — reduces Net Pay.`;
  }

  const limitText =
    cfg.maxDeductionPerPeriod > 0
      ? `subject to a maximum deduction of AED ${cfg.maxDeductionPerPeriod.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} per payroll period`
      : 'with no fixed period ceiling configured';

  if (cfg.calculationMethod === 'Fixed') {
    return `Recover a fixed damage amount (${cfg.defaultRecoveryAmount > 0 ? `AED ${cfg.defaultRecoveryAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : 'approved input amount'}), ${limitText}. ${approvalText} Employee Deduction — reduces Net Pay.`;
  }
  if (cfg.calculationMethod === 'Installment') {
    return `Recover the approved damage amount, ${limitText} and never exceeding the remaining approved recovery balance. ${approvalText} Employee Deduction — reduces Net Pay.`;
  }
  if (cfg.calculationMethod === 'Percentage') {
    return `Recover ${cfg.percentageRate}% of Basic Salary, ${limitText}. ${approvalText} Employee Deduction — reduces Net Pay.`;
  }
  return `Recover the approved damage amount supplied via workflow input, ${limitText}. ${approvalText} Employee Deduction — reduces Net Pay.`;
}
