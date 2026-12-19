import { describe, expect, it } from 'vitest';

import {
  buildGpssaContributionAst,
  buildGpssaGovernmentAst,
  defaultShapeForRole,
  explainFormulaValidationError,
  gpssaFormulasForScheme,
  readGpssaGuidedShape,
} from './gpssaGuidedFormula';
import { createPercentageTemplate, previewAst } from './formulaAst';

describe('GPSSA guided formula shape', () => {
  it('round-trips the catalog employee contribution structure without hardcoded rates', () => {
    const shape = defaultShapeForRole('employee');
    expect(shape.kind).toBe('contribution');
    if (shape.kind !== 'contribution') return;
    const ast = buildGpssaContributionAst(shape);
    expect(previewAst(ast)).toContain('Config.GPSSA.EmployeeRate');
    expect(previewAst(ast)).not.toContain('0.11');
    expect(readGpssaGuidedShape(ast)).toEqual(shape);
  });

  it('round-trips employer and government support structures', () => {
    const employer = defaultShapeForRole('employer');
    const government = defaultShapeForRole('government');
    expect(employer.kind).toBe('contribution');
    expect(government.kind).toBe('government');
    if (employer.kind !== 'contribution' || government.kind !== 'government') return;
    expect(readGpssaGuidedShape(buildGpssaContributionAst(employer))).toEqual(employer);
    expect(readGpssaGuidedShape(buildGpssaGovernmentAst())).toEqual(government);
  });

  it('does not treat an unrelated formula as a GPSSA guided formula', () => {
    expect(readGpssaGuidedShape(createPercentageTemplate('Salary.Basic', 0.11))).toBeNull();
  });

  it('keeps old and new scheme formula codes distinct and reuses one government formula', () => {
    const oldCodes = gpssaFormulasForScheme('OLD_LAW_7_1999').map((b) => b.code);
    const newCodes = gpssaFormulasForScheme('NEW_LAW_57_2023').map((b) => b.code);
    expect(oldCodes).toEqual([
      'UAE_GPSSA_OLD_EMPLOYEE',
      'UAE_GPSSA_OLD_EMPLOYER',
      'UAE_GPSSA_GOVERNMENT_SUPPORT',
    ]);
    expect(newCodes).toEqual([
      'UAE_GPSSA_NEW_EMPLOYEE',
      'UAE_GPSSA_NEW_EMPLOYER',
      'UAE_GPSSA_GOVERNMENT_SUPPORT',
    ]);
  });

  it('maps validator errors to payroll-admin wording and keeps the technical text', () => {
    const unknown = explainFormulaValidationError("MISSING_VAR: Variable 'Salary.Foo' is not in the catalog.");
    expect(unknown.message).toMatch(/not supported by the current country formula catalog/);
    expect(unknown.technical).toContain('Salary.Foo');

    const cycle = explainFormulaValidationError('CIRCULAR_DEP: Circular dependency detected: A -> B -> A.');
    expect(cycle.message).toMatch(/circular dependency/i);

    const node = explainFormulaValidationError("UNKNOWN_NODE: Unknown AST node 'Script'.");
    expect(node.message).toMatch(/not supported/);
  });
});
