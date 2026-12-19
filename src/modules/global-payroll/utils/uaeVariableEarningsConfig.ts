import type { FormulaAstNode } from '@/services/hrms/globalPayroll';

import {
  createCapFloorTemplate,
  createDirectInputTemplate,
  createFixedAmountTemplate,
  createPercentageTemplate,
  previewAst,
} from './formulaAst';

export const UAE_VARIABLE_EARNING_CODES = ['SALES_INCENTIVE', 'VARIABLE_PAY'] as const;
export type UaeVariableEarningCode = (typeof UAE_VARIABLE_EARNING_CODES)[number];

export type VariableEarningCalcType =
  | 'Commission'
  | 'DirectInput'
  | 'Fixed'
  | 'Percentage'
  | 'CapFloor'
  | 'Conditional'
  | 'FormulaBased';

export type VariablePayoutFrequency = 'Monthly' | 'PerPayrollPeriod' | 'OneTime';

export const VARIABLE_PAYOUT_FREQUENCIES: { value: VariablePayoutFrequency; label: string }[] = [
  { value: 'Monthly', label: 'Monthly' },
  { value: 'PerPayrollPeriod', label: 'Per Payroll Period' },
  { value: 'OneTime', label: 'One-Time Payout' },
];

export const VARIABLE_SALARY_BASES = [
  { value: 'Salary.Basic', label: 'Basic Salary (Salary.Basic)' },
  { value: 'Salary.MonthlyGross', label: 'Monthly Gross (Salary.MonthlyGross)' },
  { value: 'Salary.Base', label: 'Contractual Base (Salary.Base)' },
  { value: 'Salary.Gross', label: 'Gross Earnings (Salary.Gross)' },
] as const;

export interface UaeVariableEarningGuidedState {
  calcType: VariableEarningCalcType;
  payoutFrequency: VariablePayoutFrequency;
  requiresApproval: boolean;
  preventDuplicateTransaction: boolean;
  // Sales Incentive commission fields
  commissionRate: number;
  applyThreshold: boolean;
  minSalesThreshold: number;
  applyMaxCap: boolean;
  maxIncentiveCap: number;
  // Cap / Floor fields
  floorAmount: number;
  capAmount: number;
  // Fixed / Percentage / DirectInput
  fixedAmount: number;
  baseVariable: string;
  percentage: number;
  directInputVar: string;
  // Conditional fields
  condVariable: string;
  condOperator: '>' | '>=' | '<' | '<=' | '==' | '!=';
  condValue: number;
  condThenType: 'Commission' | 'Fixed' | 'Percentage';
  condThenAmount: number;
  condThenPercent: number;
  condElseAmount: number;
}

export function isUaeVariableEarningComponent(
  componentCode?: string | null,
  formulaCode?: string | null,
): boolean {
  const c = (componentCode ?? '').trim().toUpperCase();
  const f = (formulaCode ?? '').trim().toUpperCase();
  return (
    c === 'SALES_INCENTIVE' ||
    c === 'VARIABLE_PAY' ||
    f === 'UAE_SALES_INCENTIVE' ||
    f === 'UAE_VARIABLE_PAY'
  );
}

export function isSalesIncentiveComponent(
  componentCode?: string | null,
  formulaCode?: string | null,
): boolean {
  const c = (componentCode ?? '').trim().toUpperCase();
  const f = (formulaCode ?? '').trim().toUpperCase();
  return c === 'SALES_INCENTIVE' || f === 'UAE_SALES_INCENTIVE';
}

export function defaultFormulaCodeForVariableEarning(componentCode: string): string {
  const upper = componentCode.trim().toUpperCase();
  if (upper === 'SALES_INCENTIVE') return 'UAE_SALES_INCENTIVE';
  if (upper === 'VARIABLE_PAY') return 'UAE_VARIABLE_PAY';
  return `UAE_${upper}`;
}

export function allowedCalcTypesForVariableEarning(
  componentCode: string,
): VariableEarningCalcType[] {
  if (isSalesIncentiveComponent(componentCode)) {
    return ['Commission', 'Fixed', 'Conditional', 'CapFloor', 'FormulaBased'];
  }
  // VARIABLE_PAY: DirectInput is the recommended default
  return ['DirectInput', 'Fixed', 'Percentage', 'CapFloor', 'Conditional', 'FormulaBased'];
}

export function createDefaultVariableEarningState(
  componentCode: string,
): UaeVariableEarningGuidedState {
  const isSales = isSalesIncentiveComponent(componentCode);
  return {
    calcType: isSales ? 'Commission' : 'DirectInput',
    payoutFrequency: 'PerPayrollPeriod',
    requiresApproval: true,
    preventDuplicateTransaction: true,
    commissionRate: 5,
    applyThreshold: false,
    minSalesThreshold: 50000,
    applyMaxCap: false,
    maxIncentiveCap: 10000,
    floorAmount: 0,
    capAmount: 10000,
    fixedAmount: 0,
    baseVariable: 'Salary.Basic',
    percentage: 10,
    directInputVar: isSales ? 'Input.ApprovedSalesAmount' : 'Input.ApprovedVariablePay',
    condVariable: isSales ? 'Input.ApprovedSalesAmount' : 'Salary.MonthlyGross',
    condOperator: '>=',
    condValue: 50000,
    condThenType: isSales ? 'Commission' : 'Fixed',
    condThenAmount: 5000,
    condThenPercent: 10,
    condElseAmount: 0,
  };
}

function buildSalesCommissionCoreAst(): FormulaAstNode {
  return {
    kind: 'binary',
    operator: '/',
    left: {
      kind: 'binary',
      operator: '*',
      left: { kind: 'variable', name: 'Input.ApprovedSalesAmount' },
      right: { kind: 'variable', name: 'Config.CommissionRate' },
    },
    right: { kind: 'literal', number: 100 },
  };
}

export function buildVariableEarningAst(
  componentCode: string,
  state: UaeVariableEarningGuidedState,
): FormulaAstNode {
  const isSales = isSalesIncentiveComponent(componentCode);

  switch (state.calcType) {
    case 'Commission': {
      let expr: FormulaAstNode = buildSalesCommissionCoreAst();
      if (state.applyMaxCap && state.maxIncentiveCap > 0) {
        expr = {
          kind: 'function',
          name: 'Min',
          arguments: [expr, { kind: 'literal', number: state.maxIncentiveCap }],
        };
      }
      if (state.applyThreshold && state.minSalesThreshold > 0) {
        expr = {
          kind: 'conditional',
          condition: {
            kind: 'binary',
            operator: '>=',
            left: { kind: 'variable', name: 'Input.ApprovedSalesAmount' },
            right: { kind: 'literal', number: state.minSalesThreshold },
          },
          then: expr,
          else: { kind: 'literal', number: 0 },
        };
      }
      return expr;
    }
    case 'DirectInput':
      return createDirectInputTemplate(
        state.directInputVar || (isSales ? 'Input.ApprovedSalesAmount' : 'Input.ApprovedVariablePay'),
      );
    case 'Fixed':
      return createFixedAmountTemplate(Math.max(0, state.fixedAmount));
    case 'Percentage':
      return createPercentageTemplate(
        state.baseVariable || 'Salary.Basic',
        Math.max(0, state.percentage) / 100,
      );
    case 'CapFloor': {
      const targetVar = isSales ? 'Input.ApprovedSalesAmount' : state.directInputVar || 'Input.ApprovedVariablePay';
      if (isSales) {
        // Clamp commission output between floorAmount and capAmount
        const core = buildSalesCommissionCoreAst();
        const floored: FormulaAstNode =
          state.floorAmount > 0
            ? { kind: 'function', name: 'Max', arguments: [core, { kind: 'literal', number: state.floorAmount }] }
            : core;
        return state.capAmount > 0
          ? { kind: 'function', name: 'Min', arguments: [floored, { kind: 'literal', number: state.capAmount }] }
          : floored;
      }
      return createCapFloorTemplate(
        targetVar,
        Math.max(0, state.floorAmount),
        Math.max(state.floorAmount, state.capAmount),
      );
    }
    case 'Conditional': {
      const thenNode: FormulaAstNode =
        state.condThenType === 'Commission'
          ? buildSalesCommissionCoreAst()
          : state.condThenType === 'Percentage'
            ? createPercentageTemplate(state.baseVariable || 'Salary.Basic', Math.max(0, state.condThenPercent) / 100)
            : createFixedAmountTemplate(Math.max(0, state.condThenAmount));
      return {
        kind: 'conditional',
        condition: {
          kind: 'binary',
          operator: state.condOperator,
          left: { kind: 'variable', name: state.condVariable || 'Input.ApprovedSalesAmount' },
          right: { kind: 'literal', number: state.condValue },
        },
        then: thenNode,
        else: createFixedAmountTemplate(Math.max(0, state.condElseAmount)),
      };
    }
    default:
      return isSales
        ? buildSalesCommissionCoreAst()
        : createDirectInputTemplate('Input.ApprovedVariablePay');
  }
}

function isCommissionCore(node: FormulaAstNode): boolean {
  return (
    node.kind === 'binary' &&
    node.operator === '/' &&
    node.right.kind === 'literal' &&
    node.right.number === 100 &&
    node.left.kind === 'binary' &&
    node.left.operator === '*' &&
    node.left.left.kind === 'variable' &&
    node.left.left.name === 'Input.ApprovedSalesAmount' &&
    node.left.right.kind === 'variable' &&
    node.left.right.name === 'Config.CommissionRate'
  );
}

export function hydrateVariableEarningFromAst(
  componentCode: string,
  ast: FormulaAstNode | null,
): { state: UaeVariableEarningGuidedState; representable: boolean } {
  const def = createDefaultVariableEarningState(componentCode);
  if (!ast) return { state: def, representable: true };

  // Standard UAE_SALES_INCENTIVE: (Input.ApprovedSalesAmount * Config.CommissionRate) / 100
  if (isCommissionCore(ast)) {
    return {
      state: { ...def, calcType: 'Commission', applyThreshold: false, applyMaxCap: false },
      representable: true,
    };
  }

  // Capped commission: Min(commissionCore, cap)
  if (
    ast.kind === 'function' &&
    ast.name.toLowerCase() === 'min' &&
    ast.arguments.length === 2 &&
    isCommissionCore(ast.arguments[0]!) &&
    ast.arguments[1]!.kind === 'literal'
  ) {
    return {
      state: {
        ...def,
        calcType: 'Commission',
        applyMaxCap: true,
        maxIncentiveCap: ast.arguments[1]!.number ?? def.maxIncentiveCap,
      },
      representable: true,
    };
  }

  // Standard UAE_VARIABLE_PAY: Input.ApprovedVariablePay
  if (ast.kind === 'variable') {
    return {
      state: { ...def, calcType: 'DirectInput', directInputVar: ast.name },
      representable: true,
    };
  }

  // Fixed amount
  if (ast.kind === 'literal' && typeof ast.number === 'number') {
    return {
      state: { ...def, calcType: 'Fixed', fixedAmount: ast.number },
      representable: true,
    };
  }

  // Percentage: Var * factor
  if (
    ast.kind === 'binary' &&
    ast.operator === '*' &&
    ast.left.kind === 'variable' &&
    ast.right.kind === 'literal'
  ) {
    return {
      state: {
        ...def,
        calcType: 'Percentage',
        baseVariable: ast.left.name,
        percentage: Number(((ast.right.number ?? 0) * 100).toFixed(4)),
      },
      representable: true,
    };
  }

  // Threshold-gated commission: IF ApprovedSalesAmount >= T THEN commissionCore / Min(...) ELSE 0
  if (
    ast.kind === 'conditional' &&
    ast.condition.kind === 'binary' &&
    ast.condition.left.kind === 'variable' &&
    ast.condition.right.kind === 'literal'
  ) {
    const condVar = ast.condition.left.name;
    const condVal = ast.condition.right.number ?? 0;
    if (condVar === 'Input.ApprovedSalesAmount' && ast.condition.operator === '>=') {
      if (isCommissionCore(ast.then)) {
        return {
          state: {
            ...def,
            calcType: 'Commission',
            applyThreshold: true,
            minSalesThreshold: condVal,
            applyMaxCap: false,
          },
          representable: true,
        };
      }
      if (
        ast.then.kind === 'function' &&
        ast.then.name.toLowerCase() === 'min' &&
        ast.then.arguments.length === 2 &&
        isCommissionCore(ast.then.arguments[0]!) &&
        ast.then.arguments[1]!.kind === 'literal'
      ) {
        return {
          state: {
            ...def,
            calcType: 'Commission',
            applyThreshold: true,
            minSalesThreshold: condVal,
            applyMaxCap: true,
            maxIncentiveCap: ast.then.arguments[1]!.number ?? def.maxIncentiveCap,
          },
          representable: true,
        };
      }
    }
  }

  return { state: { ...def, calcType: 'FormulaBased' }, representable: false };
}

export function canRepresentVariableEarningAstInGuided(
  componentCode: string,
  ast: FormulaAstNode | null,
): boolean {
  return hydrateVariableEarningFromAst(componentCode, ast).representable;
}

export function validateVariableEarningConfig(
  state: UaeVariableEarningGuidedState,
): string[] {
  const errors: string[] = [];
  if (state.calcType === 'Commission') {
    if (!Number.isFinite(state.commissionRate) || state.commissionRate < 0 || state.commissionRate > 100) {
      errors.push('Commission Rate must be between 0% and 100%.');
    }
    if (state.applyThreshold && state.minSalesThreshold < 0) {
      errors.push('Minimum eligible sales threshold cannot be negative.');
    }
    if (state.applyMaxCap && state.maxIncentiveCap <= 0) {
      errors.push('Maximum incentive cap must be greater than 0 when enabled.');
    }
  }
  if (state.calcType === 'Fixed' && state.fixedAmount < 0) {
    errors.push('Fixed incentive amount cannot be negative.');
  }
  if (
    state.calcType === 'Percentage' &&
    (!Number.isFinite(state.percentage) || state.percentage < 0 || state.percentage > 100)
  ) {
    errors.push('Percentage must be between 0% and 100%.');
  }
  if (state.calcType === 'CapFloor') {
    if (state.floorAmount < 0 || state.capAmount < 0) {
      errors.push('Floor and Cap amounts cannot be negative.');
    }
    if (state.capAmount > 0 && state.floorAmount > state.capAmount) {
      errors.push('Minimum floor amount cannot exceed maximum cap amount.');
    }
  }
  return errors;
}

export function buildVariableEarningReadableFormula(
  componentCode: string,
  componentName: string,
  state: UaeVariableEarningGuidedState,
  ast: FormulaAstNode,
  currencyCode = 'AED',
): string {
  switch (state.calcType) {
    case 'Commission': {
      let base = 'Approved Sales Amount × Commission Rate ÷ 100';
      if (state.applyMaxCap && state.maxIncentiveCap > 0) {
        base = `Min(${base}, ${currencyCode} ${state.maxIncentiveCap.toLocaleString('en-US')})`;
      }
      if (state.applyThreshold && state.minSalesThreshold > 0) {
        base = `IF Approved Sales >= ${currencyCode} ${state.minSalesThreshold.toLocaleString('en-US')} THEN ${base} ELSE 0`;
      }
      return base;
    }
    case 'DirectInput':
      return isSalesIncentiveComponent(componentCode)
        ? 'Approved Sales Amount (Direct Input)'
        : 'Approved Variable Pay Amount';
    case 'Fixed':
      return `${componentName} = ${currencyCode} ${state.fixedAmount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    case 'Percentage':
      return `${state.baseVariable} × ${state.percentage}%`;
    case 'CapFloor':
      return `Clamp(${isSalesIncentiveComponent(componentCode) ? 'Commission' : 'Approved Variable Pay'}, min ${currencyCode} ${state.floorAmount.toLocaleString('en-US')}, max ${currencyCode} ${state.capAmount.toLocaleString('en-US')})`;
    case 'Conditional':
      return `IF ${state.condVariable} ${state.condOperator} ${state.condValue.toLocaleString('en-US')} THEN ${state.condThenType === 'Commission' ? 'Commission' : state.condThenType === 'Percentage' ? `${state.condThenPercent}%` : `${currencyCode} ${state.condThenAmount}`} ELSE ${currencyCode} ${state.condElseAmount}`;
    default:
      return previewAst(ast) || 'Custom Formula';
  }
}

export function buildVariableEarningExplanation(
  componentCode: string,
  componentName: string,
  state: UaeVariableEarningGuidedState,
  currencyCode = 'AED',
): string {
  const approvalNote = state.requiresApproval
    ? ' Only formally approved transactions are included in payroll.'
    : '';
  const dupNote = state.preventDuplicateTransaction
    ? ' Duplicate payouts for the same source and payroll period are blocked.'
    : '';

  switch (state.calcType) {
    case 'Commission': {
      const thresh =
        state.applyThreshold && state.minSalesThreshold > 0
          ? ` once approved sales reach at least ${currencyCode} ${state.minSalesThreshold.toLocaleString('en-US')}`
          : '';
      const cap =
        state.applyMaxCap && state.maxIncentiveCap > 0
          ? `, capped at ${currencyCode} ${state.maxIncentiveCap.toLocaleString('en-US')} per period`
          : '';
      return `${componentName} is calculated as Approved Sales Amount × Commission Rate (%) ÷ 100${thresh}${cap}. Variable Earning — increases Gross Pay.${approvalNote}${dupNote}`;
    }
    case 'DirectInput':
      return `${componentName} pays the HR/Finance-approved variable earning amount for the payroll period. Variable Earning — increases Gross Pay.${approvalNote}${dupNote}`;
    case 'Fixed':
      return `${componentName} pays a fixed ${currencyCode} ${state.fixedAmount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} amount (${state.payoutFrequency}). Variable Earning — increases Gross Pay.${approvalNote}`;
    case 'Percentage':
      return `${componentName} is calculated as ${state.percentage}% of ${state.baseVariable}. Variable Earning — increases Gross Pay.${approvalNote}`;
    case 'CapFloor':
      return `${componentName} is bounded between a floor of ${currencyCode} ${state.floorAmount.toLocaleString('en-US')} and a cap of ${currencyCode} ${state.capAmount.toLocaleString('en-US')}. Variable Earning — increases Gross Pay.${approvalNote}`;
    case 'Conditional':
      return `${componentName} evaluates a conditional rule on ${state.condVariable} (${state.condOperator} ${state.condValue.toLocaleString('en-US')}). Variable Earning — increases Gross Pay.${approvalNote}`;
    default:
      return `${componentName} (${componentCode}) is evaluated using the configured Global Payroll AST.${approvalNote}`;
  }
}
