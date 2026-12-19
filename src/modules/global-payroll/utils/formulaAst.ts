import type { FormulaAstNode } from '@/services/hrms/globalPayroll';

export function previewAst(node: FormulaAstNode | null | undefined): string {
  if (!node) return '';
  switch (node.kind) {
    case 'literal':
      if (typeof node.boolean === 'boolean') return node.boolean ? 'true' : 'false';
      return String(node.number ?? 0);
    case 'variable':
      return node.name;
    case 'unary':
      return `(${node.operator}${previewAst(node.operand)})`;
    case 'binary':
      return `(${previewAst(node.left)} ${node.operator} ${previewAst(node.right)})`;
    case 'conditional':
      return `IF ${previewAst(node.condition)} THEN ${previewAst(node.then)} ELSE ${previewAst(node.else)}`;
    case 'function':
      return `${node.name}(${node.arguments.map(previewAst).join(', ')})`;
    default:
      return '';
  }
}

export function serializeAst(node: FormulaAstNode | null | undefined): string {
  if (!node) return '{}';
  return JSON.stringify(node);
}

export function parseAst(json: string | null | undefined): FormulaAstNode | null {
  if (!json || json.trim() === '' || json.trim() === '{}') return null;
  try {
    return JSON.parse(json) as FormulaAstNode;
  } catch {
    return null;
  }
}

/** Default HRA conditional: IF Gross > 50000 THEN Basic*0.25 ELSE Basic*0.20 */
export function createHraTemplate(): FormulaAstNode {
  return {
    kind: 'conditional',
    condition: {
      kind: 'binary',
      operator: '>',
      left: { kind: 'variable', name: 'Salary.Gross' },
      right: { kind: 'literal', number: 50000 },
    },
    then: {
      kind: 'binary',
      operator: '*',
      left: { kind: 'variable', name: 'Salary.Basic' },
      right: { kind: 'literal', number: 0.25 },
    },
    else: {
      kind: 'binary',
      operator: '*',
      left: { kind: 'variable', name: 'Salary.Basic' },
      right: { kind: 'literal', number: 0.2 },
    },
  };
}

export function createEmptyConditional(): FormulaAstNode {
  return {
    kind: 'conditional',
    condition: {
      kind: 'binary',
      operator: '>',
      left: { kind: 'variable', name: 'Salary.Gross' },
      right: { kind: 'literal', number: 0 },
    },
    then: { kind: 'literal', number: 0 },
    else: { kind: 'literal', number: 0 },
  };
}

/** Model 2: Percentage of component, e.g. HRA = 50% Basic */
export function createPercentageTemplate(baseVar = 'Salary.Basic', percent = 0.5): FormulaAstNode {
  return {
    kind: 'binary',
    operator: '*',
    left: { kind: 'variable', name: baseVar },
    right: { kind: 'literal', number: percent },
  };
}

/** Fixed amount literal */
export function createFixedAmountTemplate(amount = 0): FormulaAstNode {
  return { kind: 'literal', number: amount };
}

/** Balance: base - sum(parts), e.g. Gross - (Basic + HRA) */
export function createBalanceTemplate(
  baseVar = 'Salary.Base',
  partVars: string[] = ['Component.BASIC', 'Component.HRA'],
): FormulaAstNode {
  const parts = partVars.length > 0 ? partVars : ['Component.BASIC'];
  let right: FormulaAstNode = { kind: 'variable', name: parts[0]! };
  for (let i = 1; i < parts.length; i++) {
    right = {
      kind: 'binary',
      operator: '+',
      left: right,
      right: { kind: 'variable', name: parts[i]! },
    };
  }
  return {
    kind: 'binary',
    operator: '-',
    left: { kind: 'variable', name: baseVar },
    right,
  };
}

/** Direct input variable reference (e.g. Salary.TransportAllowance or Input.ApprovedVariablePay) */
export function createDirectInputTemplate(variableName = 'Salary.TransportAllowance'): FormulaAstNode {
  return { kind: 'variable', name: variableName };
}

export const GUIDED_TEMPLATE_TYPES = [
  { value: 'Percentage', label: 'Percentage', description: 'Percent of a salary or component base' },
  { value: 'Fixed', label: 'Fixed Amount', description: 'Constant amount each period' },
  { value: 'DirectInput', label: 'Direct Input / Variable', description: 'Direct employee salary or approved input variable' },
  { value: 'Balance', label: 'Balance', description: 'Residual after subtracting components' },
  { value: 'Conditional', label: 'Conditional', description: 'IF / THEN / ELSE logic' },
  { value: 'CapFloor', label: 'Cap / Floor', description: 'Clamp a value between floor and ceiling' },
  { value: 'Advanced', label: 'Advanced Formula', description: 'Full AST editor for technical users' },
] as const;

export type GuidedTemplateType = (typeof GUIDED_TEMPLATE_TYPES)[number]['value'];

export const VARIABLE_GROUP_ORDER = [
  'Salary',
  'Components',
  'Inputs',
  'Attendance',
  'Employee',
  'Statutory',
  'Config',
  'Configuration',
] as const;

/** Components whose amounts are owned by Statutory Rules adapters — do not duplicate here. */
export const STATUTORY_OWNED_COMPONENT_CODES = new Set([
  'PF',
  'ESI',
  'PT',
  'TDS',
  'EMP_PF',
  'EMP_ESI',
  'EMP_EPF',
  'EMP_EPS',
  'VPF',
  'GPSSA',
  'GCC_SOCIAL_INSURANCE',
  'ILOE',
  'EMPLOYER_PENSION',
  'EOSB_GRATUITY',
]);

export const STATUTORY_OWNED_RULE_TYPES = new Set([
  'PF',
  'ESI',
  'PT',
  'TDS',
  'GPSSA',
  'GCC_SOCIAL_INSURANCE',
  'ILOE',
  'EMPLOYER_PENSION',
  'EOSB_GRATUITY',
]);

/** Model 3: CTC/Gross Breakdown Balancing Figure: Gross - (Basic + HRA) */
export function createCtcBalancingSpecialAllowanceTemplate(): FormulaAstNode {
  return {
    kind: 'binary',
    operator: '-',
    left: { kind: 'variable', name: 'Salary.Gross' },
    right: {
      kind: 'binary',
      operator: '+',
      left: { kind: 'variable', name: 'Salary.Basic' },
      right: { kind: 'variable', name: 'Salary.HRA' },
    },
  };
}

/** Model 4: Hourly Overtime: Overtime Hours * (Hourly Rate * 1.5) */
export function createHourlyRateTemplate(): FormulaAstNode {
  return {
    kind: 'binary',
    operator: '*',
    left: { kind: 'variable', name: 'Attendance.OvertimeHours' },
    right: {
      kind: 'binary',
      operator: '*',
      left: { kind: 'variable', name: 'HourlyRate' },
      right: { kind: 'literal', number: 1.5 },
    },
  };
}

/** Model 5: Daily Rate: Payable Days * Daily Rate */
export function createDailyRateTemplate(): FormulaAstNode {
  return {
    kind: 'binary',
    operator: '*',
    left: { kind: 'variable', name: 'Attendance.PayableDays' },
    right: { kind: 'variable', name: 'DailyRate' },
  };
}

/** Model 6: Performance / Variable Pay: IF KPI_Score >= 90 THEN 20% Base ELSE 10% Base */
export function createVariableBonusTemplate(): FormulaAstNode {
  return {
    kind: 'conditional',
    condition: {
      kind: 'binary',
      operator: '>=',
      left: { kind: 'variable', name: 'KPI_Score' },
      right: { kind: 'literal', number: 90 },
    },
    then: {
      kind: 'binary',
      operator: '*',
      left: { kind: 'variable', name: 'Salary.BaseSalary' },
      right: { kind: 'literal', number: 0.2 },
    },
    else: {
      kind: 'binary',
      operator: '*',
      left: { kind: 'variable', name: 'Salary.BaseSalary' },
      right: { kind: 'literal', number: 0.1 },
    },
  };
}

/**
 * India employee PF (PF-IN):
 * Min(Salary.Basic, Salary.Gross, Config.PF.WageCeiling) * Config.PF.EmployeeRate / 100
 * Rates/ceiling come from Statutory Rules — never hardcode them here.
 */
export function createIndiaEmployeePfTemplate(): FormulaAstNode {
  return {
    kind: 'binary',
    operator: '/',
    left: {
      kind: 'binary',
      operator: '*',
      left: {
        kind: 'function',
        name: 'Min',
        arguments: [
          { kind: 'variable', name: 'Salary.Basic' },
          { kind: 'variable', name: 'Salary.Gross' },
          { kind: 'variable', name: 'Config.PF.WageCeiling' },
        ],
      },
      right: { kind: 'variable', name: 'Config.PF.EmployeeRate' },
    },
    right: { kind: 'literal', number: 100 },
  };
}

function indiaEsiWageAst(): FormulaAstNode {
  return {
    kind: 'binary',
    operator: '+',
    left: {
      kind: 'binary',
      operator: '+',
      left: { kind: 'variable', name: 'Salary.Basic' },
      right: { kind: 'variable', name: 'Component.HRA' },
    },
    right: { kind: 'variable', name: 'Component.SPECIAL' },
  };
}

/**
 * India employee ESI (ESI-IN):
 * IF ESI_Wage <= Config.ESI.WageCeiling OR Config.ESI.ContinueCoverage >= 1
 * THEN ESI_Wage * Config.ESI.EmployeeRate / 100 ELSE 0
 * ESI_Wage = Basic + HRA + SPECIAL. Rates/ceiling/continuation from Statutory Rules.
 */
/**
 * India PT-TN installment placeholder:
 * IF reconciliation month THEN remaining liability ELSE Min(monthly installment, remaining).
 * Runtime half-year accrual / slab selection is owned by the PT calculator + Statutory Rules.
 */
export function createIndiaEmployeePtTemplate(): FormulaAstNode {
  return {
    kind: 'conditional',
    condition: {
      kind: 'binary',
      operator: '>=',
      left: { kind: 'variable', name: 'Config.PT.IsReconciliationMonth' },
      right: { kind: 'literal', number: 1 },
    },
    then: { kind: 'variable', name: 'Config.PT.RemainingLiability' },
    else: {
      kind: 'function',
      name: 'Min',
      arguments: [
        { kind: 'variable', name: 'Config.PT.MonthlyInstallment' },
        { kind: 'variable', name: 'Config.PT.RemainingLiability' },
      ],
    },
  };
}

/**
 * India Employee TDS formula template:
 *   IF Config.TDS.RemainingLiability > 0
 *     THEN Round(Config.TDS.RemainingLiability / Max(1, Config.TDS.RemainingMonths), 2)
 *     ELSE 0
 * All progressive slabs, standard deduction, rebate, marginal relief and cess come from TDS-IN Statutory Rules.
 */
export function createIndiaEmployeeTdsTemplate(): FormulaAstNode {
  return {
    kind: 'conditional',
    condition: {
      kind: 'binary',
      operator: '>',
      left: { kind: 'variable', name: 'Config.TDS.RemainingLiability' },
      right: { kind: 'literal', number: 0 },
    },
    then: {
      kind: 'function',
      name: 'Round',
      arguments: [
        {
          kind: 'binary',
          operator: '/',
          left: { kind: 'variable', name: 'Config.TDS.RemainingLiability' },
          right: {
            kind: 'function',
            name: 'Max',
            arguments: [
              { kind: 'literal', number: 1 },
              { kind: 'variable', name: 'Config.TDS.RemainingMonths' },
            ],
          },
        },
        { kind: 'literal', number: 2 },
      ],
    },
    else: { kind: 'literal', number: 0 },
  };
}

export function createUaeEosbTemplate(): FormulaAstNode {
  return {
    kind: 'conditional',
    condition: {
      kind: 'binary',
      operator: '<',
      left: { kind: 'variable', name: 'Employee.EligibleServiceYears' },
      right: { kind: 'literal', number: 1 },
    },
    then: { kind: 'literal', number: 0 },
    else: {
      kind: 'function',
      name: 'Min',
      args: [
        {
          kind: 'binary',
          operator: '*',
          left: {
            kind: 'binary',
            operator: '/',
            left: { kind: 'variable', name: 'Salary.Basic' },
            right: { kind: 'literal', number: 30 },
          },
          right: {
            kind: 'binary',
            operator: '+',
            left: {
              kind: 'binary',
              operator: '*',
              left: { kind: 'literal', number: 21 },
              right: {
                kind: 'function',
                name: 'Min',
                args: [
                  { kind: 'variable', name: 'Employee.EligibleServiceYears' },
                  { kind: 'literal', number: 5 },
                ],
              },
            },
            right: {
              kind: 'binary',
              operator: '*',
              left: { kind: 'literal', number: 30 },
              right: {
                kind: 'function',
                name: 'Max',
                args: [
                  {
                    kind: 'binary',
                    operator: '-',
                    left: { kind: 'variable', name: 'Employee.EligibleServiceYears' },
                    right: { kind: 'literal', number: 5 },
                  },
                  { kind: 'literal', number: 0 },
                ],
              },
            },
          },
        },
        {
          kind: 'binary',
          operator: '*',
          left: { kind: 'variable', name: 'Salary.Basic' },
          right: { kind: 'literal', number: 24 },
        },
      ],
    },
  };
}

export function createIndiaEmployeeEsiTemplate(): FormulaAstNode {
  const wage = indiaEsiWageAst();
  return {
    kind: 'conditional',
    condition: {
      kind: 'binary',
      operator: '||',
      left: {
        kind: 'binary',
        operator: '<=',
        left: wage,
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
        left: indiaEsiWageAst(),
        right: { kind: 'variable', name: 'Config.ESI.EmployeeRate' },
      },
      right: { kind: 'literal', number: 100 },
    },
    else: { kind: 'literal', number: 0 },
  };
}

/** Model 6: Cap & Floor Bracket: Min(Max(value, floor), cap) */
export function createCapFloorTemplate(
  valueVar = 'Salary.Gross',
  floor = 5000,
  cap = 25000,
): FormulaAstNode {
  return {
    kind: 'function',
    name: 'Min',
    arguments: [
      {
        kind: 'function',
        name: 'Max',
        arguments: [
          { kind: 'variable', name: valueVar },
          { kind: 'literal', number: floor },
        ],
      },
      { kind: 'literal', number: cap },
    ],
  };
}

export interface FormulaPreset {
  id: string;
  code: string;
  name: string;
  formulaType: string;
  mappedComponentCode: string;
  description: string;
  factory: () => FormulaAstNode;
  defaultTestInputs: Record<string, string>;
}

export const FORMULA_PRESETS: FormulaPreset[] = [
  {
    id: 'hra-conditional',
    code: 'HRA-COND',
    name: 'HRA Conditional (Tiered by Gross)',
    formulaType: 'Conditional',
    mappedComponentCode: 'HRA',
    description: 'Model 2/AST: 25% if Gross > 50k, else 20% of Basic',
    factory: createHraTemplate,
    defaultTestInputs: { 'Salary.Gross': '60000', 'Salary.Basic': '40000' },
  },
  {
    id: 'percent-basic',
    code: 'PCT-BASIC-50',
    name: 'Percentage of Basic (50%)',
    formulaType: 'Percentage',
    mappedComponentCode: 'HRA',
    description: 'Model 2: 50% of Basic salary',
    factory: () => createPercentageTemplate('Salary.Basic', 0.5),
    defaultTestInputs: { 'Salary.Basic': '40000' },
  },
  {
    id: 'ctc-balancing-sa',
    code: 'SA-BALANCING',
    name: 'CTC Balancing: Special Allowance',
    formulaType: 'Arithmetic',
    mappedComponentCode: 'SPECIAL_ALLOWANCE',
    description: 'Model 3: Gross - (Basic + HRA) balancing figure',
    factory: createCtcBalancingSpecialAllowanceTemplate,
    defaultTestInputs: {
      'Salary.Gross': '80000',
      'Salary.Basic': '40000',
      'Salary.HRA': '16000',
    },
  },
  {
    id: 'hourly-overtime',
    code: 'HOURLY-OT-15X',
    name: 'Hourly Rate Overtime (1.5x)',
    formulaType: 'Arithmetic',
    mappedComponentCode: 'OVERTIME',
    description: 'Model 4: Overtime Hours × (Hourly Rate × 1.5)',
    factory: createHourlyRateTemplate,
    defaultTestInputs: {
      'Attendance.OvertimeHours': '10',
      'HourlyRate': '25',
    },
  },
  {
    id: 'daily-rate-pay',
    code: 'DAILY-WAGE-PAY',
    name: 'Daily Rate Attendance Pay',
    formulaType: 'Arithmetic',
    mappedComponentCode: 'DAILY_WAGE',
    description: 'Model 5: Attendance Payable Days × Daily Rate',
    factory: createDailyRateTemplate,
    defaultTestInputs: {
      'Attendance.PayableDays': '22',
      'DailyRate': '120',
    },
  },
  {
    id: 'kpi-bonus-tiered',
    code: 'KPI-BONUS-TIERED',
    name: 'Performance Bonus (Tiered by KPI)',
    formulaType: 'Conditional',
    mappedComponentCode: 'BONUS',
    description: 'Model 6: 20% Base if KPI >= 90, else 10% Base',
    factory: createVariableBonusTemplate,
    defaultTestInputs: {
      'KPI_Score': '95',
      'Salary.BaseSalary': '50000',
    },
  },
  {
    id: 'cap-floor-bracket',
    code: 'CAP-FLOOR-BRACKET',
    name: 'Cap & Floor Bracket',
    formulaType: 'CapFloor',
    mappedComponentCode: 'SPECIAL_ALLOWANCE',
    description: 'Model 6: Min 5,000 / Max 25,000 bounds',
    factory: () => createCapFloorTemplate('Salary.Gross', 5000, 25000),
    defaultTestInputs: {
      'Salary.Gross': '30000',
    },
  },
];

export function collectVariables(node: FormulaAstNode | null | undefined): string[] {
  const set = new Set<string>();
  walk(node, (n) => {
    if (n.kind === 'variable' && n.name) set.add(n.name);
  });
  return [...set].sort((a, b) => a.localeCompare(b));
}

function walk(node: FormulaAstNode | null | undefined, visit: (n: FormulaAstNode) => void) {
  if (!node) return;
  visit(node);
  switch (node.kind) {
    case 'unary':
      walk(node.operand, visit);
      break;
    case 'binary':
      walk(node.left, visit);
      walk(node.right, visit);
      break;
    case 'conditional':
      walk(node.condition, visit);
      walk(node.then, visit);
      walk(node.else, visit);
      break;
    case 'function':
      node.arguments.forEach((a) => walk(a, visit));
      break;
  }
}

export const FORMULA_TYPES = [
  { value: 'Fixed', label: 'Fixed' },
  { value: 'Percentage', label: 'Percentage' },
  { value: 'DirectInput', label: 'Direct Input / Variable' },
  { value: 'Balance', label: 'Balance' },
  { value: 'Arithmetic', label: 'Arithmetic' },
  { value: 'Conditional', label: 'Conditional' },
  { value: 'CapFloor', label: 'Cap / Floor' },
] as const;

export const ROUNDING_OPTIONS = [
  { value: 'HalfUp', label: 'Half Up' },
  { value: 'HalfEven', label: 'Half Even' },
  { value: 'Floor', label: 'Floor' },
  { value: 'Ceiling', label: 'Ceiling' },
] as const;

export const OPERATOR_TOOLBAR = [
  '+',
  '-',
  '*',
  '/',
  '>',
  '<',
  '>=',
  '<=',
  '==',
  '!=',
] as const;

export type HydratedGuidedMatch =
  | { mode: 'guided'; template: 'Percentage'; baseVariable: string; percent: string }
  | { mode: 'guided'; template: 'Fixed'; fixedAmount: string }
  | { mode: 'guided'; template: 'DirectInput'; directInputVar: string }
  | { mode: 'guided'; template: 'Balance'; balanceBase: string; balanceParts: string }
  | { mode: 'advanced'; template: 'Advanced' };

function extractBalanceParts(node: FormulaAstNode): { base: string; parts: string[] } | null {
  // Pattern 1: ((Base - A) - B) - C (left-associative subtraction chain)
  if (node.kind === 'binary' && node.operator === '-') {
    if (node.right.kind === 'variable') {
      if (node.left.kind === 'variable') {
        return { base: node.left.name, parts: [node.right.name] };
      }
      const nested = extractBalanceParts(node.left);
      if (nested) {
        return { base: nested.base, parts: [...nested.parts, node.right.name] };
      }
    }
    // Pattern 2: Base - (A + B + C)
    if (node.left.kind === 'variable') {
      const sumParts: string[] = [];
      const collectAdd = (n: FormulaAstNode): boolean => {
        if (n.kind === 'variable') {
          sumParts.push(n.name);
          return true;
        }
        if (n.kind === 'binary' && n.operator === '+') {
          return collectAdd(n.left) && collectAdd(n.right);
        }
        return false;
      };
      if (collectAdd(node.right) && sumParts.length > 0) {
        return { base: node.left.name, parts: sumParts };
      }
    }
  }
  return null;
}

/**
 * Inspects a loaded AST so Guided mode hydrates exact saved values instead of overwriting
 * with defaults, and complex ASTs (e.g. UAE_SALES_INCENTIVE, Conditional, CapFloor) open
 * in Advanced AST mode intact.
 */
export function hydrateGuidedFromAst(
  node: FormulaAstNode | null | undefined,
  formulaType?: string | null,
): HydratedGuidedMatch {
  if (!node) return { mode: 'advanced', template: 'Advanced' };

  if (node.kind === 'literal' && typeof node.number === 'number') {
    return { mode: 'guided', template: 'Fixed', fixedAmount: String(node.number) };
  }

  if (node.kind === 'variable' && node.name) {
    return { mode: 'guided', template: 'DirectInput', directInputVar: node.name };
  }

  if (
    node.kind === 'binary' &&
    node.operator === '*' &&
    node.left.kind === 'variable' &&
    node.right.kind === 'literal' &&
    typeof node.right.number === 'number'
  ) {
    const pct = Number((node.right.number * 100).toFixed(4));
    return {
      mode: 'guided',
      template: 'Percentage',
      baseVariable: node.left.name,
      percent: String(pct),
    };
  }

  const balance = extractBalanceParts(node);
  if (
    balance &&
    (!formulaType ||
      formulaType.toLowerCase() === 'balance' ||
      formulaType.toLowerCase() === 'arithmetic')
  ) {
    return {
      mode: 'guided',
      template: 'Balance',
      balanceBase: balance.base,
      balanceParts: balance.parts.join(', '),
    };
  }

  return { mode: 'advanced', template: 'Advanced' };
}
