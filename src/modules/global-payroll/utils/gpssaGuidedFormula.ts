import type { FormulaAstNode } from '@/services/hrms/globalPayroll';

import { previewAst } from './formulaAst';

/** Existing UAE catalog codes. Do not invent parallel formula codes. */
export const GPSSA_FORMULA_CODES = {
  oldEmployee: 'UAE_GPSSA_OLD_EMPLOYEE',
  oldEmployer: 'UAE_GPSSA_OLD_EMPLOYER',
  newEmployee: 'UAE_GPSSA_NEW_EMPLOYEE',
  newEmployer: 'UAE_GPSSA_NEW_EMPLOYER',
  government: 'UAE_GPSSA_GOVERNMENT_SUPPORT',
} as const;

export type GpssaFormulaRole = 'employee' | 'employer' | 'government';
export type GpssaSchemeKey = 'OLD_LAW_7_1999' | 'NEW_LAW_57_2023';

export type GpssaFormulaBinding = {
  code: string;
  role: GpssaFormulaRole;
  scheme: GpssaSchemeKey | 'shared';
  label: string;
};

const BINDINGS: GpssaFormulaBinding[] = [
  {
    code: GPSSA_FORMULA_CODES.oldEmployee,
    role: 'employee',
    scheme: 'OLD_LAW_7_1999',
    label: 'Employee Contribution',
  },
  {
    code: GPSSA_FORMULA_CODES.oldEmployer,
    role: 'employer',
    scheme: 'OLD_LAW_7_1999',
    label: 'Employer Contribution',
  },
  {
    code: GPSSA_FORMULA_CODES.newEmployee,
    role: 'employee',
    scheme: 'NEW_LAW_57_2023',
    label: 'Employee Contribution',
  },
  {
    code: GPSSA_FORMULA_CODES.newEmployer,
    role: 'employer',
    scheme: 'NEW_LAW_57_2023',
    label: 'Employer Contribution',
  },
  {
    code: GPSSA_FORMULA_CODES.government,
    role: 'government',
    scheme: 'shared',
    label: 'Government Support',
  },
];

export function gpssaFormulasForScheme(scheme: GpssaSchemeKey): GpssaFormulaBinding[] {
  return BINDINGS.filter((b) => b.scheme === scheme || b.scheme === 'shared');
}

export function findGpssaBinding(code: string | null | undefined): GpssaFormulaBinding | null {
  const key = (code ?? '').trim().toUpperCase();
  return BINDINGS.find((b) => b.code === key) ?? null;
}

const WAGE_CEILING = 'Config.GPSSA.WageCeiling';
const WAGE_FLOOR = 'Config.GPSSA.WageFloor';
const EMPLOYEE_RATE = 'Config.GPSSA.EmployeeRate';
const EMPLOYER_RATE = 'Config.GPSSA.EmployerRate';
const GOV_RATE = 'Config.GPSSA.GovernmentSupportRate';
const GOV_MAX = 'Config.GPSSA.GovernmentSupportMaxSalary';
const GOV_ELIGIBLE = 'Config.GPSSA.GovernmentSupportEligible';
const CONTRIBUTION_SALARY = 'Config.GPSSA.ContributionSalary';
export const GPSSA_CONTRIBUTION_BASE = 'Salary.ContributionAccountSalary';

export type GpssaContributionShape = {
  kind: 'contribution';
  baseVariable: string;
  floorVariable: string;
  ceilingVariable: string;
  rateVariable: string;
};

export type GpssaGovernmentShape = {
  kind: 'government';
  salaryVariable: string;
  rateVariable: string;
  eligibleVariable: string;
  thresholdVariable: string;
};

export type GpssaGuidedShape = GpssaContributionShape | GpssaGovernmentShape;

function lit(number: number): FormulaAstNode {
  return { kind: 'literal', number };
}

function v(name: string): FormulaAstNode {
  return { kind: 'variable', name };
}

function bin(operator: string, left: FormulaAstNode, right: FormulaAstNode): FormulaAstNode {
  return { kind: 'binary', operator, left, right };
}

function call(name: string, args: FormulaAstNode[]): FormulaAstNode {
  return { kind: 'function', name, arguments: args };
}

function isVar(node: FormulaAstNode | null | undefined, name?: string): node is { kind: 'variable'; name: string } {
  if (!node || node.kind !== 'variable' || !node.name) return false;
  return name ? node.name === name : true;
}

function isNum(node: FormulaAstNode | null | undefined, value: number): boolean {
  return !!node && node.kind === 'literal' && node.number === value && node.boolean == null;
}

/** Same contribution-salary structure as GlobalPayrollUaeFormulaCatalog.BuildGpssaContributionSalaryAst. */
export function buildGpssaContributionSalaryAst(
  baseVariable = GPSSA_CONTRIBUTION_BASE,
  floorVariable = WAGE_FLOOR,
  ceilingVariable = WAGE_CEILING,
): FormulaAstNode {
  return {
    kind: 'conditional',
    condition: bin('>', v(ceilingVariable), lit(0)),
    then: call('Min', [
      call('Max', [v(baseVariable), v(floorVariable)]),
      v(ceilingVariable),
    ]),
    else: call('Max', [v(baseVariable), v(floorVariable)]),
  };
}

/** Employee or employer contribution: (capped salary × configured rate) / 100. */
export function buildGpssaContributionAst(shape: GpssaContributionShape): FormulaAstNode {
  return bin(
    '/',
    bin('*', buildGpssaContributionSalaryAst(shape.baseVariable, shape.floorVariable, shape.ceilingVariable), v(shape.rateVariable)),
    lit(100),
  );
}

/** Same structure as GlobalPayrollUaeFormulaCatalog.BuildGpssaGovernmentSupportAst. */
export function buildGpssaGovernmentAst(shape?: Partial<GpssaGovernmentShape>): FormulaAstNode {
  const salaryVariable = shape?.salaryVariable || CONTRIBUTION_SALARY;
  const rateVariable = shape?.rateVariable || GOV_RATE;
  const eligibleVariable = shape?.eligibleVariable || GOV_ELIGIBLE;
  const thresholdVariable = shape?.thresholdVariable || GOV_MAX;
  return {
    kind: 'conditional',
    condition: bin(
      '&&',
      bin('>', v(eligibleVariable), lit(0)),
      bin(
        '||',
        bin('<=', v(thresholdVariable), lit(0)),
        bin('<', v(salaryVariable), v(thresholdVariable)),
      ),
    ),
    then: bin('/', bin('*', v(salaryVariable), v(rateVariable)), lit(100)),
    else: lit(0),
  };
}

export function buildGpssaGuidedAst(shape: GpssaGuidedShape): FormulaAstNode {
  return shape.kind === 'government' ? buildGpssaGovernmentAst(shape) : buildGpssaContributionAst(shape);
}

function parseContributionSalary(node: FormulaAstNode | null | undefined): Pick<
  GpssaContributionShape,
  'baseVariable' | 'floorVariable' | 'ceilingVariable'
> | null {
  if (!node || node.kind !== 'conditional') return null;
  if (node.condition.kind !== 'binary' || node.condition.operator !== '>') return null;
  if (!isVar(node.condition.left) || !isNum(node.condition.right, 0)) return null;
  const ceilingVariable = node.condition.left.name;

  if (node.then.kind !== 'function' || node.then.name !== 'Min' || node.then.arguments.length !== 2) return null;
  const minFloor = node.then.arguments[0];
  const minCeiling = node.then.arguments[1];
  if (!isVar(minCeiling, ceilingVariable)) return null;
  if (!minFloor || minFloor.kind !== 'function' || minFloor.name !== 'Max' || minFloor.arguments.length !== 2) return null;
  if (!isVar(minFloor.arguments[0]) || !isVar(minFloor.arguments[1])) return null;

  if (node.else.kind !== 'function' || node.else.name !== 'Max' || node.else.arguments.length !== 2) return null;
  if (!isVar(node.else.arguments[0]) || !isVar(node.else.arguments[1])) return null;

  const baseVariable = minFloor.arguments[0].name;
  const floorVariable = minFloor.arguments[1].name;
  if (node.else.arguments[0].name !== baseVariable || node.else.arguments[1].name !== floorVariable) return null;

  return { baseVariable, floorVariable, ceilingVariable };
}

function parseContribution(node: FormulaAstNode | null | undefined): GpssaContributionShape | null {
  if (!node || node.kind !== 'binary' || node.operator !== '/') return null;
  if (!isNum(node.right, 100)) return null;
  if (node.left.kind !== 'binary' || node.left.operator !== '*') return null;
  if (!isVar(node.left.right)) return null;
  const salary = parseContributionSalary(node.left.left);
  if (!salary) return null;
  return { kind: 'contribution', ...salary, rateVariable: node.left.right.name };
}

function parseGovernment(node: FormulaAstNode | null | undefined): GpssaGovernmentShape | null {
  if (!node || node.kind !== 'conditional') return null;
  if (!isNum(node.else, 0)) return null;
  const condition = node.condition;
  if (condition.kind !== 'binary' || condition.operator !== '&&') return null;
  const eligible = condition.left;
  const threshold = condition.right;
  if (eligible.kind !== 'binary' || eligible.operator !== '>' || !isVar(eligible.left) || !isNum(eligible.right, 0)) {
    return null;
  }
  if (threshold.kind !== 'binary' || threshold.operator !== '||') return null;
  const uncapped = threshold.left;
  const below = threshold.right;
  if (uncapped.kind !== 'binary' || uncapped.operator !== '<=' || !isVar(uncapped.left) || !isNum(uncapped.right, 0)) {
    return null;
  }
  if (below.kind !== 'binary' || below.operator !== '<' || !isVar(below.left) || !isVar(below.right)) return null;
  if (below.right.name !== uncapped.left.name) return null;
  if (node.then.kind !== 'binary' || node.then.operator !== '/') return null;
  if (!isNum(node.then.right, 100)) return null;
  if (node.then.left.kind !== 'binary' || node.then.left.operator !== '*') return null;
  if (!isVar(node.then.left.left) || !isVar(node.then.left.right)) return null;
  if (node.then.left.left.name !== below.left.name) return null;

  return {
    kind: 'government',
    salaryVariable: below.left.name,
    rateVariable: node.then.left.right.name,
    eligibleVariable: eligible.left.name,
    thresholdVariable: uncapped.left.name,
  };
}

/**
 * Returns a guided representation only when the AST matches the existing GPSSA catalog shape.
 * Any other structure returns null so the caller can keep the AST unchanged.
 */
export function readGpssaGuidedShape(node: FormulaAstNode | null | undefined): GpssaGuidedShape | null {
  return parseContribution(node) ?? parseGovernment(node);
}

export function defaultShapeForRole(role: GpssaFormulaRole): GpssaGuidedShape {
  if (role === 'government') {
    return {
      kind: 'government',
      salaryVariable: CONTRIBUTION_SALARY,
      rateVariable: GOV_RATE,
      eligibleVariable: GOV_ELIGIBLE,
      thresholdVariable: GOV_MAX,
    };
  }
  return {
    kind: 'contribution',
    baseVariable: GPSSA_CONTRIBUTION_BASE,
    floorVariable: WAGE_FLOOR,
    ceilingVariable: WAGE_CEILING,
    rateVariable: role === 'employer' ? EMPLOYER_RATE : EMPLOYEE_RATE,
  };
}

export function explainGpssaShape(shape: GpssaGuidedShape): string {
  if (shape.kind === 'government') {
    return 'Government support is calculated from the configured contribution salary and the configured government support rate, and only when the stored eligibility conditions are met. It is an employer-side amount and is not deducted from employee net pay.';
  }
  const who = shape.rateVariable === EMPLOYER_RATE ? 'employer contribution' : 'employee contribution';
  const pay =
    shape.rateVariable === EMPLOYER_RATE
      ? ' The employer contribution is a liability and is not deducted from employee net pay.'
      : ' The employee contribution is the employee deduction.';
  return `The ${who} is calculated using the eligible contribution salary and the configured contribution rate (${shape.rateVariable}). Contribution salary limits stay on the statutory configuration (${shape.floorVariable}, ${shape.ceilingVariable}) and are not copied into the formula as fixed amounts.${pay}`;
}

export function describeGpssaSteps(shape: GpssaGuidedShape): string[] {
  if (shape.kind === 'government') {
    return [
      `Read the capped contribution salary from ${shape.salaryVariable}.`,
      `Check ${shape.eligibleVariable} and the threshold ${shape.thresholdVariable}.`,
      `If eligible, multiply the contribution salary by ${shape.rateVariable} and divide by 100.`,
      'If not eligible, the result is 0.00. This amount is not deducted from the employee.',
    ];
  }
  return [
    `Start from ${shape.baseVariable}.`,
    `Apply the configured floor (${shape.floorVariable}) and ceiling (${shape.ceilingVariable}). A ceiling of 0 means no maximum in this formula.`,
    `Multiply the contribution salary by ${shape.rateVariable} and divide by 100.`,
  ];
}

export function explainFormulaValidationError(raw: string): { message: string; technical: string } {
  const technical = raw.trim();
  if (/MISSING_VAR|not in the catalog|unknown variable/i.test(technical)) {
    return {
      message: 'This calculation uses a variable that is not supported by the current country formula catalog.',
      technical,
    };
  }
  if (/CIRCULAR_DEP|circular dependency/i.test(technical)) {
    return {
      message: 'This formula creates a circular dependency with another calculation.',
      technical,
    };
  }
  if (/UNKNOWN_NODE|INVALID_OP|INVALID_FN|INVALID_TYPE|unsupported/i.test(technical)) {
    return {
      message: 'This formula contains a calculation structure that is not supported.',
      technical,
    };
  }
  if (/EMPTY_AST|not configured|required configuration|missing/i.test(technical)) {
    return {
      message: 'The contribution calculation cannot be completed because required configuration values are missing.',
      technical,
    };
  }
  return { message: technical, technical };
}

export function gpssaPreviewExpression(node: FormulaAstNode | null | undefined): string {
  return previewAst(node);
}

/**
 * Test-run inputs taken from statutory configuration.
 * A missing floor, ceiling, or government-support threshold is sent as 0 because the
 * existing GPSSA formulas treat 0 as "no bound". Rates are omitted when they are not configured.
 */
export function gpssaFormulaTestInputs(options: {
  gross: number;
  employeeRate: number | null;
  employerRate: number | null;
  governmentSupportRate: number | null;
  minContributionSalary: number | null;
  maxContributionSalary: number | null;
  governmentSupportMaxSalary: number | null;
  governmentSupportEligible: boolean;
  contributionSalary?: number | null;
}): Record<string, number> {
  const inputs: Record<string, number> = {
    [GPSSA_CONTRIBUTION_BASE]: options.gross,
    'Salary.MonthlyGross': options.gross,
    [WAGE_FLOOR]: options.minContributionSalary ?? 0,
    [WAGE_CEILING]: options.maxContributionSalary ?? 0,
    [GOV_ELIGIBLE]: options.governmentSupportEligible ? 1 : 0,
    [GOV_MAX]: options.governmentSupportMaxSalary ?? 0,
  };
  if (options.employeeRate != null) inputs[EMPLOYEE_RATE] = options.employeeRate;
  if (options.employerRate != null) inputs[EMPLOYER_RATE] = options.employerRate;
  if (options.governmentSupportRate != null) inputs[GOV_RATE] = options.governmentSupportRate;
  if (options.contributionSalary != null) inputs[CONTRIBUTION_SALARY] = options.contributionSalary;
  return inputs;
}
