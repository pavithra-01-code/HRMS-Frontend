import type { FormulaAstNode, GlobalPayrollFormulaListItem } from '@/services/hrms/globalPayroll';

import {
  collectVariables,
  createDirectInputTemplate,
  createFixedAmountTemplate,
  createPercentageTemplate,
  previewAst,
} from './formulaAst';

export const UAE_FIXED_EARNING_CODES = ['BASIC', 'HOUSING', 'TRANSPORT', 'OTHER'] as const;
export type UaeFixedEarningCode = (typeof UAE_FIXED_EARNING_CODES)[number];

export type FixedEarningCalcType =
  | 'Percentage'
  | 'Fixed'
  | 'DirectInput'
  | 'Balance'
  | 'FormulaBased'
  | 'Conditional';

export interface FixedEarningSalaryBaseOption {
  value: string;
  label: string;
}

export const FIXED_EARNING_SALARY_BASES: FixedEarningSalaryBaseOption[] = [
  { value: 'Salary.MonthlyGross', label: 'Monthly Gross (Salary.MonthlyGross)' },
  { value: 'Salary.Base', label: 'Contractual Gross / Base (Salary.Base)' },
  { value: 'Salary.Basic', label: 'Basic Salary (Salary.Basic)' },
  { value: 'Salary.Gross', label: 'Gross Earnings (Salary.Gross)' },
];

export const BALANCE_SUBTRACTABLE_COMPONENTS = [
  { code: 'BASIC', varName: 'Component.BASIC', label: 'Basic Salary' },
  { code: 'HOUSING', varName: 'Component.HOUSING', label: 'Housing Allowance' },
  { code: 'TRANSPORT', varName: 'Component.TRANSPORT', label: 'Transport Allowance' },
] as const;

export const CONDITIONAL_OPERATORS = [
  { value: '>', label: 'Greater than (>)' },
  { value: '>=', label: 'Greater than or equal (>=)' },
  { value: '<', label: 'Less than (<)' },
  { value: '<=', label: 'Less than or equal (<=)' },
  { value: '==', label: 'Equals (==)' },
  { value: '!=', label: 'Not equals (!=)' },
] as const;

export interface UaeFixedEarningGuidedState {
  calcType: FixedEarningCalcType;
  baseVariable: string;
  percentage: number;
  fixedAmount: number;
  directInputVar: string;
  balanceBaseVar: string;
  balanceSubtractVars: string[];
  condVariable: string;
  condOperator: '>' | '>=' | '<' | '<=' | '==' | '!=';
  condValue: number;
  condThenType: 'Fixed' | 'Percentage';
  condThenAmount: number;
  condThenPercent: number;
  condThenBaseVar: string;
  condElseType: 'Fixed' | 'Percentage';
  condElseAmount: number;
  condElsePercent: number;
  condElseBaseVar: string;
}

export function isUaeFixedEarningComponent(
  componentCode?: string | null,
  formulaCode?: string | null,
): boolean {
  const c = (componentCode ?? '').trim().toUpperCase();
  const f = (formulaCode ?? '').trim().toUpperCase();
  if ((UAE_FIXED_EARNING_CODES as readonly string[]).includes(c)) return true;
  return (
    f === 'UAE_BASIC_PCT' ||
    f === 'UAE_HOUSING_PCT' ||
    f === 'TRANSPORT' ||
    f === 'UAE_OTHER_BALANCE'
  );
}

export function defaultFormulaCodeForFixedEarning(componentCode: string): string {
  switch (componentCode.trim().toUpperCase()) {
    case 'BASIC':
      return 'UAE_BASIC_PCT';
    case 'HOUSING':
      return 'UAE_HOUSING_PCT';
    case 'TRANSPORT':
      return 'TRANSPORT';
    case 'OTHER':
      return 'UAE_OTHER_BALANCE';
    default:
      return `UAE_${componentCode.trim().toUpperCase()}`;
  }
}

export function allowedCalcTypesForFixedEarning(componentCode: string): FixedEarningCalcType[] {
  const upper = componentCode.trim().toUpperCase();
  if (upper === 'OTHER') {
    return ['Balance', 'Fixed', 'Percentage', 'DirectInput', 'FormulaBased', 'Conditional'];
  }
  if (upper === 'TRANSPORT') {
    return ['Fixed', 'Percentage', 'DirectInput', 'FormulaBased', 'Conditional'];
  }
  // BASIC and HOUSING
  return ['Percentage', 'Fixed', 'DirectInput', 'FormulaBased', 'Conditional'];
}

export function allowedSalaryBasesForComponent(
  componentCode: string,
): FixedEarningSalaryBaseOption[] {
  const upper = componentCode.trim().toUpperCase();
  if (upper === 'BASIC') {
    // Prevent circular self-reference: BASIC cannot be a percentage of Salary.Basic
    return FIXED_EARNING_SALARY_BASES.filter((b) => b.value !== 'Salary.Basic');
  }
  return FIXED_EARNING_SALARY_BASES;
}

export function createDefaultFixedEarningState(componentCode: string): UaeFixedEarningGuidedState {
  const upper = componentCode.trim().toUpperCase();
  const base: UaeFixedEarningGuidedState = {
    calcType: 'Percentage',
    baseVariable: 'Salary.MonthlyGross',
    percentage: 50,
    fixedAmount: 0,
    directInputVar: 'Salary.Basic',
    balanceBaseVar: 'Salary.MonthlyGross',
    balanceSubtractVars: ['Component.BASIC', 'Component.HOUSING', 'Component.TRANSPORT'],
    condVariable: 'Salary.MonthlyGross',
    condOperator: '>',
    condValue: 50000,
    condThenType: 'Percentage',
    condThenAmount: 5000,
    condThenPercent: 25,
    condThenBaseVar: 'Salary.MonthlyGross',
    condElseType: 'Percentage',
    condElseAmount: 3000,
    condElsePercent: 20,
    condElseBaseVar: 'Salary.MonthlyGross',
  };

  if (upper === 'HOUSING') {
    return {
      ...base,
      calcType: 'Percentage',
      baseVariable: 'Salary.MonthlyGross',
      percentage: 25,
      directInputVar: 'Salary.MonthlyGross',
    };
  }
  if (upper === 'TRANSPORT') {
    return {
      ...base,
      calcType: 'DirectInput',
      baseVariable: 'Salary.Basic',
      percentage: 10,
      fixedAmount: 5000,
      directInputVar: 'Salary.TransportAllowance',
    };
  }
  if (upper === 'OTHER') {
    return {
      ...base,
      calcType: 'Balance',
      baseVariable: 'Salary.MonthlyGross',
      percentage: 15,
      fixedAmount: 0,
      directInputVar: 'Salary.MonthlyGross',
      balanceBaseVar: 'Salary.MonthlyGross',
      balanceSubtractVars: ['Component.BASIC', 'Component.HOUSING', 'Component.TRANSPORT'],
    };
  }
  return base;
}

/**
 * Builds a left-associative Balance AST matching UAE_OTHER_BALANCE:
 * (((Salary.MonthlyGross - Component.BASIC) - Component.HOUSING) - Component.TRANSPORT)
 */
export function buildFixedEarningBalanceAst(
  baseVar: string,
  subtractVars: string[],
): FormulaAstNode {
  const cleanVars = subtractVars.map((v) => v.trim()).filter(Boolean);
  let node: FormulaAstNode = { kind: 'variable', name: baseVar || 'Salary.MonthlyGross' };
  for (const v of cleanVars) {
    node = {
      kind: 'binary',
      operator: '-',
      left: node,
      right: { kind: 'variable', name: v },
    };
  }
  return node;
}

function buildConditionalBranchAst(
  branchType: 'Fixed' | 'Percentage',
  amount: number,
  percent: number,
  baseVar: string,
): FormulaAstNode {
  if (branchType === 'Percentage') {
    return createPercentageTemplate(baseVar || 'Salary.MonthlyGross', Math.max(0, percent) / 100);
  }
  return createFixedAmountTemplate(Math.max(0, amount));
}

export function buildFixedEarningAst(state: UaeFixedEarningGuidedState): FormulaAstNode {
  switch (state.calcType) {
    case 'Fixed':
      return createFixedAmountTemplate(Math.max(0, state.fixedAmount));
    case 'Percentage':
      return createPercentageTemplate(
        state.baseVariable || 'Salary.MonthlyGross',
        Math.max(0, state.percentage) / 100,
      );
    case 'DirectInput':
    case 'FormulaBased':
      return createDirectInputTemplate(state.directInputVar || 'Salary.MonthlyGross');
    case 'Balance':
      return buildFixedEarningBalanceAst(state.balanceBaseVar, state.balanceSubtractVars);
    case 'Conditional':
      return {
        kind: 'conditional',
        condition: {
          kind: 'binary',
          operator: state.condOperator,
          left: { kind: 'variable', name: state.condVariable || 'Salary.MonthlyGross' },
          right: { kind: 'literal', number: state.condValue },
        },
        then: buildConditionalBranchAst(
          state.condThenType,
          state.condThenAmount,
          state.condThenPercent,
          state.condThenBaseVar,
        ),
        else: buildConditionalBranchAst(
          state.condElseType,
          state.condElseAmount,
          state.condElsePercent,
          state.condElseBaseVar,
        ),
      };
  }
}

/**
 * Extracts chained subtraction (A - B - C) or (A - (B + C)) into Balance components.
 */
function extractBalanceParts(
  node: FormulaAstNode,
): { baseVar: string; subtractVars: string[] } | null {
  if (node.kind !== 'binary' || node.operator !== '-') return null;

  // Case 1: A - (B + C + ...)
  if (node.left.kind === 'variable') {
    const collectSum = (n: FormulaAstNode): string[] | null => {
      if (n.kind === 'variable') return [n.name];
      if (n.kind === 'binary' && n.operator === '+') {
        const l = collectSum(n.left);
        const r = collectSum(n.right);
        if (l && r) return [...l, ...r];
      }
      return null;
    };
    const rightParts = collectSum(node.right);
    if (rightParts && rightParts.length > 0) {
      return { baseVar: node.left.name, subtractVars: rightParts };
    }
  }

  // Case 2: (((A - B) - C) - D)
  const parts: string[] = [];
  let cursor: FormulaAstNode = node;
  while (cursor.kind === 'binary' && cursor.operator === '-' && cursor.right.kind === 'variable') {
    parts.unshift(cursor.right.name);
    cursor = cursor.left;
  }
  if (cursor.kind === 'variable' && parts.length > 0) {
    return { baseVar: cursor.name, subtractVars: parts };
  }
  return null;
}

function parseBranch(node: FormulaAstNode): {
  type: 'Fixed' | 'Percentage';
  amount: number;
  percent: number;
  baseVar: string;
} | null {
  if (node.kind === 'literal' && typeof node.number === 'number') {
    return { type: 'Fixed', amount: node.number, percent: 0, baseVar: 'Salary.MonthlyGross' };
  }
  if (
    node.kind === 'binary' &&
    node.operator === '*' &&
    node.left.kind === 'variable' &&
    node.right.kind === 'literal' &&
    typeof node.right.number === 'number'
  ) {
    return {
      type: 'Percentage',
      amount: 0,
      percent: Number((node.right.number * 100).toFixed(4)),
      baseVar: node.left.name,
    };
  }
  return null;
}

export function hydrateFixedEarningFromAst(
  componentCode: string,
  ast: FormulaAstNode | null,
): { state: UaeFixedEarningGuidedState; representable: boolean } {
  const def = createDefaultFixedEarningState(componentCode);
  if (!ast) return { state: def, representable: true };

  // Fixed literal
  if (ast.kind === 'literal' && typeof ast.number === 'number') {
    return {
      state: { ...def, calcType: 'Fixed', fixedAmount: ast.number },
      representable: true,
    };
  }

  // DirectInput variable
  if (ast.kind === 'variable') {
    return {
      state: { ...def, calcType: 'DirectInput', directInputVar: ast.name },
      representable: true,
    };
  }

  // Percentage: Var * factor  OR  (Var * pct) / 100
  if (ast.kind === 'binary' && ast.operator === '*') {
    if (ast.left.kind === 'variable' && ast.right.kind === 'literal') {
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
    if (ast.right.kind === 'variable' && ast.left.kind === 'literal') {
      return {
        state: {
          ...def,
          calcType: 'Percentage',
          baseVariable: ast.right.name,
          percentage: Number(((ast.left.number ?? 0) * 100).toFixed(4)),
        },
        representable: true,
      };
    }
  }

  // Balance: (((Base - Comp1) - Comp2) - Comp3) or Base - (Comp1 + Comp2)
  const bal = extractBalanceParts(ast);
  if (bal) {
    return {
      state: {
        ...def,
        calcType: 'Balance',
        balanceBaseVar: bal.baseVar,
        balanceSubtractVars: bal.subtractVars,
      },
      representable: true,
    };
  }

  // Conditional: IF Var op Num THEN branch ELSE branch
  if (
    ast.kind === 'conditional' &&
    ast.condition.kind === 'binary' &&
    ast.condition.left.kind === 'variable' &&
    ast.condition.right.kind === 'literal'
  ) {
    const validOps = ['>', '>=', '<', '<=', '==', '!='] as const;
    const op = ast.condition.operator as (typeof validOps)[number];
    const thenBranch = parseBranch(ast.then);
    const elseBranch = parseBranch(ast.else);
    if (validOps.includes(op) && thenBranch && elseBranch) {
      return {
        state: {
          ...def,
          calcType: 'Conditional',
          condVariable: ast.condition.left.name,
          condOperator: op,
          condValue: ast.condition.right.number ?? 0,
          condThenType: thenBranch.type,
          condThenAmount: thenBranch.amount,
          condThenPercent: thenBranch.percent,
          condThenBaseVar: thenBranch.baseVar,
          condElseType: elseBranch.type,
          condElseAmount: elseBranch.amount,
          condElsePercent: elseBranch.percent,
          condElseBaseVar: elseBranch.baseVar,
        },
        representable: true,
      };
    }
  }

  return { state: { ...def, calcType: 'FormulaBased' }, representable: false };
}

export function canRepresentFixedEarningAstInGuided(
  componentCode: string,
  ast: FormulaAstNode | null,
): boolean {
  return hydrateFixedEarningFromAst(componentCode, ast).representable;
}

function friendlyVarLabel(varName: string): string {
  switch (varName) {
    case 'Salary.MonthlyGross':
      return 'Monthly Gross';
    case 'Salary.Base':
      return 'Contractual Gross';
    case 'Salary.Basic':
      return 'Basic Salary';
    case 'Salary.Gross':
      return 'Gross Earnings';
    case 'Salary.TransportAllowance':
      return 'Employee Transport Allowance';
    case 'Component.BASIC':
      return 'Basic Salary';
    case 'Component.HOUSING':
      return 'Housing Allowance';
    case 'Component.TRANSPORT':
      return 'Transport Allowance';
    case 'Component.OTHER':
      return 'Other Fixed Allowance';
    default:
      return varName;
  }
}

export function buildFixedEarningReadableFormula(
  componentName: string,
  state: UaeFixedEarningGuidedState,
  ast: FormulaAstNode,
  currencyCode = 'AED',
): string {
  switch (state.calcType) {
    case 'Percentage':
      return `${componentName} = ${state.percentage}% × ${friendlyVarLabel(state.baseVariable)}`;
    case 'Fixed':
      return `${componentName} = ${currencyCode} ${state.fixedAmount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} / month`;
    case 'DirectInput':
      return `${componentName} = ${friendlyVarLabel(state.directInputVar)} (Direct Employee Input)`;
    case 'Balance': {
      const parts = state.balanceSubtractVars.map(friendlyVarLabel);
      return `${friendlyVarLabel(state.balanceBaseVar)} − (${parts.join(' + ') || 'None'}) = ${componentName}`;
    }
    case 'Conditional': {
      const thenText =
        state.condThenType === 'Percentage'
          ? `${state.condThenPercent}% × ${friendlyVarLabel(state.condThenBaseVar)}`
          : `${currencyCode} ${state.condThenAmount.toLocaleString('en-US')}`;
      const elseText =
        state.condElseType === 'Percentage'
          ? `${state.condElsePercent}% × ${friendlyVarLabel(state.condElseBaseVar)}`
          : `${currencyCode} ${state.condElseAmount.toLocaleString('en-US')}`;
      return `IF ${friendlyVarLabel(state.condVariable)} ${state.condOperator} ${state.condValue.toLocaleString('en-US')} THEN ${thenText} ELSE ${elseText}`;
    }
    default:
      return previewAst(ast) || 'Custom Formula';
  }
}

export function buildFixedEarningExplanation(
  componentCode: string,
  componentName: string,
  state: UaeFixedEarningGuidedState,
  currencyCode = 'AED',
): string {
  const upper = componentCode.trim().toUpperCase();
  switch (state.calcType) {
    case 'Percentage':
      return `${componentName} is calculated as ${state.percentage}% of ${friendlyVarLabel(state.baseVariable)}. Fixed Earning — increases Gross Pay (${currencyCode}).`;
    case 'Fixed':
      return `${componentName} is paid as a fixed monthly amount of ${currencyCode} ${state.fixedAmount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}. Fixed Earning — increases Gross Pay.`;
    case 'DirectInput':
      return `${componentName} uses each employee's configured ${friendlyVarLabel(state.directInputVar)} from Employee Payroll Setup. Fixed Earning — increases Gross Pay.`;
    case 'Balance': {
      const parts = state.balanceSubtractVars.map(friendlyVarLabel);
      return `${componentName} is calculated as the remaining balance after subtracting ${parts.join(', ') || 'selected components'} from ${friendlyVarLabel(state.balanceBaseVar)}, preventing salary package duplication.`;
    }
    case 'Conditional':
      return `${componentName} applies a conditional rule based on ${friendlyVarLabel(state.condVariable)} (${state.condOperator} ${state.condValue.toLocaleString('en-US')}). Fixed Earning — increases Gross Pay.`;
    default:
      return `${componentName} (${upper}) is evaluated using the configured Global Payroll formula AST.`;
  }
}

export function validateFixedEarningConfig(
  componentCode: string,
  state: UaeFixedEarningGuidedState,
  ast?: FormulaAstNode | null,
): string[] {
  const errors: string[] = [];
  const upper = componentCode.trim().toUpperCase();
  const selfVar = `Component.${upper}`;

  if (state.calcType === 'Percentage') {
    if (!Number.isFinite(state.percentage) || state.percentage < 0 || state.percentage > 100) {
      errors.push('Percentage must be between 0% and 100%.');
    }
    if (upper === 'BASIC' && state.baseVariable === 'Salary.Basic') {
      errors.push('Circular dependency: BASIC cannot reference Salary.Basic as its own base.');
    }
  }

  if (state.calcType === 'Fixed') {
    if (!Number.isFinite(state.fixedAmount) || state.fixedAmount < 0) {
      errors.push('Fixed monthly amount cannot be negative.');
    }
  }

  if (state.calcType === 'Balance') {
    if (!state.balanceBaseVar.trim()) {
      errors.push('Select a target salary package base (e.g. Monthly Gross) for Balance calculation.');
    }
    if (state.balanceSubtractVars.length === 0) {
      errors.push('Select at least one component to subtract for Balance calculation.');
    }
    const seen = new Set<string>();
    for (const v of state.balanceSubtractVars) {
      const norm = v.trim().toUpperCase();
      if (norm === selfVar.toUpperCase()) {
        errors.push(`Circular dependency: ${upper} cannot subtract itself (${selfVar}).`);
      }
      if (seen.has(norm)) {
        errors.push(`Duplicate component subtraction detected: ${v}.`);
      }
      seen.add(norm);
    }
  }

  if (ast) {
    const vars = collectVariables(ast);
    if (vars.some((v) => v.toUpperCase() === selfVar.toUpperCase())) {
      const msg = `Circular dependency: ${upper} formula cannot reference ${selfVar}.`;
      if (!errors.includes(msg)) errors.push(msg);
    }
  }

  return errors;
}

export function checkOverlappingEffectiveDates(opts: {
  componentCode: string;
  effectiveFrom: string;
  effectiveTo: string;
  editingFormulaId?: string | null;
  formulas: GlobalPayrollFormulaListItem[];
}): string | null {
  const normCode = opts.componentCode.trim().toUpperCase();
  if (!normCode || !opts.effectiveFrom) return null;

  const newStart = new Date(opts.effectiveFrom).getTime();
  const newEnd = opts.effectiveTo ? new Date(opts.effectiveTo).getTime() : Number.POSITIVE_INFINITY;
  if (Number.isNaN(newStart)) return null;
  if (opts.effectiveTo && !Number.isNaN(newEnd) && newEnd < newStart) {
    return 'Effective To date cannot be earlier than Effective From date.';
  }

  // Check if another active/published formula for the same component overlaps
  const sameComponent = opts.formulas.filter(
    (f) =>
      (f.mappedComponentCode ?? '').toUpperCase() === normCode &&
      f.id !== opts.editingFormulaId &&
      (f.status.toLowerCase() === 'published' || f.status.toLowerCase() === 'active'),
  );
  if (sameComponent.length > 0) {
    const hit = sameComponent[0]!;
    return `Component "${normCode}" already has an active published configuration (${hit.code}). Set non-overlapping effective dates or create a new draft version on ${hit.code}.`;
  }
  return null;
}
