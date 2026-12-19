import type { FormulaAstNode } from '@/services/hrms/globalPayroll';

export type IndiaPfWageBaseOption =
  | 'Salary.Basic'
  | 'Salary.Base'
  | 'Salary.Gross'
  | 'CustomComponents';

export interface IndiaPfGuidedState {
  calculationMethod: 'Percentage';
  wageBaseMode: IndiaPfWageBaseOption;
  selectedWageComponents: string[];
  employeeRate: number;
  applyCeiling: boolean;
  wageCeiling: number;
}

export const INDIA_PF_WAGE_BASE_OPTIONS: Array<{
  value: IndiaPfWageBaseOption;
  label: string;
}> = [
  { value: 'Salary.Basic', label: 'Basic Salary (Salary.Basic)' },
  { value: 'Salary.Base', label: 'Base Salary (Salary.Base)' },
  { value: 'Salary.Gross', label: 'Gross Salary (Salary.Gross)' },
  { value: 'CustomComponents', label: 'Selected Eligible Salary Components' },
];

export function isIndiaPfComponent(
  componentCode?: string | null,
  formulaCode?: string | null,
  countryCode?: string | null,
): boolean {
  const cc = (countryCode ?? '').trim().toUpperCase();
  if (cc && cc !== 'IN') return false;
  const c = (componentCode ?? '').trim().toUpperCase();
  const f = (formulaCode ?? '').trim().toUpperCase();
  return (
    c === 'PF' ||
    c === 'EPF' ||
    c === 'PF-IN' ||
    f === 'PF-IN' ||
    f === 'PF_EE_IN' ||
    f === 'IN_PF'
  );
}

export function createDefaultIndiaPfState(): IndiaPfGuidedState {
  return {
    calculationMethod: 'Percentage',
    wageBaseMode: 'Salary.Basic',
    selectedWageComponents: ['Component.BASIC'],
    employeeRate: 12,
    applyCeiling: true,
    wageCeiling: 15000,
  };
}

function buildWageBaseAst(state: IndiaPfGuidedState): FormulaAstNode {
  if (state.wageBaseMode !== 'CustomComponents') {
    return { kind: 'variable', name: state.wageBaseMode };
  }
  const parts =
    state.selectedWageComponents.length > 0
      ? state.selectedWageComponents
      : ['Component.BASIC'];
  let expr: FormulaAstNode = { kind: 'variable', name: parts[0]! };
  for (let i = 1; i < parts.length; i++) {
    expr = {
      kind: 'binary',
      operator: '+',
      left: expr,
      right: { kind: 'variable', name: parts[i]! },
    };
  }
  return expr;
}

/**
 * Builds the sandboxed AST for India Employee PF:
 * - Ceiling ON:  (Min(EligibleWage, wageCeiling) * employeeRate) / 100
 * - Ceiling OFF: (EligibleWage * employeeRate) / 100
 */
export function buildIndiaPfAst(state: IndiaPfGuidedState): FormulaAstNode {
  const wageExpr = buildWageBaseAst(state);
  const contributionBase: FormulaAstNode =
    state.applyCeiling && state.wageCeiling > 0
      ? {
          kind: 'function',
          name: 'Min',
          arguments: [wageExpr, { kind: 'literal', number: state.wageCeiling }],
        }
      : wageExpr;

  return {
    kind: 'binary',
    operator: '/',
    left: {
      kind: 'binary',
      operator: '*',
      left: contributionBase,
      right: { kind: 'literal', number: state.employeeRate },
    },
    right: { kind: 'literal', number: 100 },
  };
}

function extractSumVariables(node: FormulaAstNode): string[] | null {
  if (node.kind === 'variable') return [node.name];
  if (node.kind === 'binary' && node.operator === '+') {
    const left = extractSumVariables(node.left);
    const right = extractSumVariables(node.right);
    if (left && right) return [...left, ...right];
  }
  return null;
}

export function hydrateIndiaPfFromAst(ast: FormulaAstNode | null): {
  state: IndiaPfGuidedState;
  representable: boolean;
} {
  const def = createDefaultIndiaPfState();
  if (!ast) return { state: def, representable: true };

  // Pattern: (baseExpr * rateNode) / 100
  if (
    ast.kind === 'binary' &&
    ast.operator === '/' &&
    ast.right.kind === 'literal' &&
    ast.right.number === 100 &&
    ast.left.kind === 'binary' &&
    ast.left.operator === '*'
  ) {
    const baseNode = ast.left.left;
    const rateNode = ast.left.right;
    const employeeRate =
      rateNode.kind === 'literal' ? rateNode.number ?? def.employeeRate : def.employeeRate;

    // Ceiling applied via Min(...)
    if (baseNode.kind === 'function' && baseNode.name.toLowerCase() === 'min') {
      const literalArg = baseNode.arguments.find((a) => a.kind === 'literal');
      const wageArg = baseNode.arguments.find(
        (a) =>
          a.kind !== 'literal' &&
          !(a.kind === 'variable' && a.name.startsWith('Config.PF.')),
      );
      const ceiling = literalArg?.kind === 'literal' ? literalArg.number ?? def.wageCeiling : def.wageCeiling;

      if (wageArg) {
        const vars = extractSumVariables(wageArg);
        if (vars && vars.length === 1 && (vars[0] === 'Salary.Basic' || vars[0] === 'Salary.Base' || vars[0] === 'Salary.Gross')) {
          return {
            state: {
              ...def,
              wageBaseMode: vars[0],
              employeeRate,
              applyCeiling: true,
              wageCeiling: ceiling,
            },
            representable: true,
          };
        }
        if (vars && vars.length > 0) {
          return {
            state: {
              ...def,
              wageBaseMode: 'CustomComponents',
              selectedWageComponents: vars,
              employeeRate,
              applyCeiling: true,
              wageCeiling: ceiling,
            },
            representable: true,
          };
        }
      }
      return {
        state: { ...def, employeeRate, applyCeiling: true, wageCeiling: ceiling },
        representable: true,
      };
    }

    // No ceiling: direct wage base
    const vars = extractSumVariables(baseNode);
    if (vars && vars.length === 1 && (vars[0] === 'Salary.Basic' || vars[0] === 'Salary.Base' || vars[0] === 'Salary.Gross')) {
      return {
        state: {
          ...def,
          wageBaseMode: vars[0],
          employeeRate,
          applyCeiling: false,
        },
        representable: true,
      };
    }
    if (vars && vars.length > 0) {
      return {
        state: {
          ...def,
          wageBaseMode: 'CustomComponents',
          selectedWageComponents: vars,
          employeeRate,
          applyCeiling: false,
        },
        representable: true,
      };
    }
  }

  return { state: def, representable: false };
}

export function validateIndiaPfConfig(state: IndiaPfGuidedState): string[] {
  const errors: string[] = [];
  if (!Number.isFinite(state.employeeRate) || state.employeeRate < 0 || state.employeeRate > 100) {
    errors.push('Employee PF contribution rate must be between 0% and 100%.');
  }
  if (state.applyCeiling && (!Number.isFinite(state.wageCeiling) || state.wageCeiling <= 0)) {
    errors.push('PF wage ceiling must be greater than 0 when Apply Ceiling is enabled.');
  }
  if (state.wageBaseMode === 'CustomComponents' && state.selectedWageComponents.length === 0) {
    errors.push('Select at least one eligible salary component for the PF Wage Base.');
  }
  return errors;
}

export function computeIndiaPfBreakdown(
  state: IndiaPfGuidedState,
  grossSalary: number,
  eligiblePfWage: number,
): {
  grossSalary: number;
  eligiblePfWage: number;
  wageCeiling: number;
  ceilingApplied: boolean;
  finalContributionBase: number;
  employeeRate: number;
  employeePfDeduction: number;
} {
  const safeGross = Math.max(0, grossSalary);
  const safeWage = Math.max(0, eligiblePfWage);
  const ceilingApplied = state.applyCeiling && state.wageCeiling > 0 && safeWage > state.wageCeiling;
  const finalContributionBase =
    state.applyCeiling && state.wageCeiling > 0
      ? Math.min(safeWage, state.wageCeiling)
      : safeWage;
  const employeePfDeduction = Number(
    ((finalContributionBase * state.employeeRate) / 100).toFixed(2),
  );
  return {
    grossSalary: safeGross,
    eligiblePfWage: safeWage,
    wageCeiling: state.wageCeiling,
    ceilingApplied,
    finalContributionBase,
    employeeRate: state.employeeRate,
    employeePfDeduction,
  };
}

export function buildIndiaPfReadableFormula(
  state: IndiaPfGuidedState,
  currencyCode = 'INR',
): string {
  const wageLabel =
    state.wageBaseMode === 'Salary.Basic'
      ? 'Basic Salary'
      : state.wageBaseMode === 'Salary.Base'
        ? 'Base Salary'
        : state.wageBaseMode === 'Salary.Gross'
          ? 'Gross Salary'
          : state.selectedWageComponents.map((c) => c.replace(/^Component\./, '')).join(' + ');

  const baseExpr = state.applyCeiling
    ? `Min(${wageLabel}, ${currencyCode} ${state.wageCeiling.toLocaleString('en-IN')})`
    : wageLabel;

  return `${baseExpr} × ${state.employeeRate}%`;
}

export function buildIndiaPfExplanation(
  state: IndiaPfGuidedState,
  currencyCode = 'INR',
): string {
  if (state.applyCeiling) {
    return `If eligible PF wage exceeds ${currencyCode} ${state.wageCeiling.toLocaleString('en-IN')}, caps the PF contribution base at ${currencyCode} ${state.wageCeiling.toLocaleString('en-IN')}; otherwise uses actual eligible wage, then deducts ${state.employeeRate}% as Employee PF.`;
  }
  return `Calculates Employee PF as ${state.employeeRate}% of the full eligible PF wage without applying a wage ceiling.`;
}
