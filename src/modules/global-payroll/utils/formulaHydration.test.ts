import { describe, expect, it } from 'vitest';

import {
  createBalanceTemplate,
  createDirectInputTemplate,
  createPercentageTemplate,
  hydrateGuidedFromAst,
  previewAst,
} from './formulaAst';

describe('hydrateGuidedFromAst (UAE & India Formula Builder hydration)', () => {
  it('hydrates UAE_BASIC_PCT (Salary.MonthlyGross * 0.50) without reverting to Salary.Basic', () => {
    const ast = createPercentageTemplate('Salary.MonthlyGross', 0.5);
    const hydrated = hydrateGuidedFromAst(ast, 'Percentage');
    expect(hydrated).toEqual({
      mode: 'guided',
      template: 'Percentage',
      baseVariable: 'Salary.MonthlyGross',
      percent: '50',
    });
  });

  it('hydrates UAE_HOUSING_PCT (Salary.MonthlyGross * 0.25) with exact 25%', () => {
    const ast = createPercentageTemplate('Salary.MonthlyGross', 0.25);
    const hydrated = hydrateGuidedFromAst(ast, 'Percentage');
    expect(hydrated).toEqual({
      mode: 'guided',
      template: 'Percentage',
      baseVariable: 'Salary.MonthlyGross',
      percent: '25',
    });
  });

  it('hydrates TRANSPORT / UAE_VARIABLE_PAY / UAE_SALARY_WITHHELD as DirectInput', () => {
    const ast = createDirectInputTemplate('Salary.TransportAllowance');
    expect(hydrateGuidedFromAst(ast, 'DirectInput')).toEqual({
      mode: 'guided',
      template: 'DirectInput',
      directInputVar: 'Salary.TransportAllowance',
    });
  });

  it('hydrates UAE_OTHER_BALANCE left-associative subtraction chain cleanly', () => {
    const ast = {
      kind: 'binary' as const,
      operator: '-',
      left: {
        kind: 'binary' as const,
        operator: '-',
        left: {
          kind: 'binary' as const,
          operator: '-',
          left: { kind: 'variable' as const, name: 'Salary.MonthlyGross' },
          right: { kind: 'variable' as const, name: 'Component.BASIC' },
        },
        right: { kind: 'variable' as const, name: 'Component.HOUSING' },
      },
      right: { kind: 'variable' as const, name: 'Component.TRANSPORT' },
    };
    expect(hydrateGuidedFromAst(ast, 'Balance')).toEqual({
      mode: 'guided',
      template: 'Balance',
      balanceBase: 'Salary.MonthlyGross',
      balanceParts: 'Component.BASIC, Component.HOUSING, Component.TRANSPORT',
    });
  });

  it('hydrates India balance template (Base - (BASIC + HRA)) cleanly', () => {
    const ast = createBalanceTemplate('Salary.Base', ['Component.BASIC', 'Component.HRA']);
    expect(hydrateGuidedFromAst(ast, 'Arithmetic')).toEqual({
      mode: 'guided',
      template: 'Balance',
      balanceBase: 'Salary.Base',
      balanceParts: 'Component.BASIC, Component.HRA',
    });
  });

  it('opens multi-variable Percentage (UAE_SALES_INCENTIVE) in advanced mode without overwriting AST', () => {
    const ast = {
      kind: 'binary' as const,
      operator: '/',
      left: {
        kind: 'binary' as const,
        operator: '*',
        left: { kind: 'variable' as const, name: 'Input.ApprovedSalesAmount' },
        right: { kind: 'variable' as const, name: 'Config.CommissionRate' },
      },
      right: { kind: 'literal' as const, number: 100 },
    };
    expect(hydrateGuidedFromAst(ast, 'Percentage')).toEqual({
      mode: 'advanced',
      template: 'Advanced',
    });
    expect(previewAst(ast)).toBe('((Input.ApprovedSalesAmount * Config.CommissionRate) / 100)');
  });
});
