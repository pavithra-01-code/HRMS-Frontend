import { describe, expect, it } from 'vitest';
import { parseAst, previewAst } from '../utils/formulaAst';
import {
  buildVariableEarningAst,
  buildVariableEarningExplanation,
  buildVariableEarningReadableFormula,
  canRepresentVariableEarningAstInGuided,
  createDefaultVariableEarningState,
  defaultFormulaCodeForVariableEarning,
  hydrateVariableEarningFromAst,
  isSalesIncentiveComponent,
  isUaeVariableEarningComponent,
  validateVariableEarningConfig,
} from '../utils/uaeVariableEarningsConfig';

describe('UAE Variable Earnings Guided Formula Builder (SALES_INCENTIVE & VARIABLE_PAY)', () => {
  it('identifies UAE Variable Earning components and canonical formula codes', () => {
    expect(isUaeVariableEarningComponent('SALES_INCENTIVE')).toBe(true);
    expect(isUaeVariableEarningComponent('VARIABLE_PAY')).toBe(true);
    expect(isUaeVariableEarningComponent(null, 'UAE_SALES_INCENTIVE')).toBe(true);
    expect(isUaeVariableEarningComponent(null, 'UAE_VARIABLE_PAY')).toBe(true);
    expect(isUaeVariableEarningComponent('BASIC')).toBe(false);
    expect(isUaeVariableEarningComponent('DAMAGE_RECOVERY')).toBe(false);

    expect(isSalesIncentiveComponent('SALES_INCENTIVE')).toBe(true);
    expect(isSalesIncentiveComponent('VARIABLE_PAY')).toBe(false);
    expect(defaultFormulaCodeForVariableEarning('SALES_INCENTIVE')).toBe('UAE_SALES_INCENTIVE');
    expect(defaultFormulaCodeForVariableEarning('VARIABLE_PAY')).toBe('UAE_VARIABLE_PAY');
  });

  it('builds and hydrates SALES_INCENTIVE Commission % AST', () => {
    const state = createDefaultVariableEarningState('SALES_INCENTIVE');
    expect(state.calcType).toBe('Commission');
    const ast = buildVariableEarningAst('SALES_INCENTIVE', state);
    expect(previewAst(ast)).toContain('Input.ApprovedSalesAmount * Config.CommissionRate');
    expect(previewAst(ast)).toContain('/ 100');

    const hydrated = hydrateVariableEarningFromAst('SALES_INCENTIVE', ast);
    expect(hydrated.representable).toBe(true);
    expect(hydrated.state.calcType).toBe('Commission');
    expect(canRepresentVariableEarningAstInGuided('SALES_INCENTIVE', ast)).toBe(true);

    expect(
      buildVariableEarningReadableFormula('SALES_INCENTIVE', 'Sales Incentive', state, ast, 'AED'),
    ).toContain('Approved Sales Amount');
    expect(
      buildVariableEarningExplanation('SALES_INCENTIVE', 'Sales Incentive', state, 'AED'),
    ).toContain('Approved Sales Amount');
  });

  it('builds SALES_INCENTIVE with optional Minimum Sales Threshold and Maximum Incentive Cap', () => {
    const state = {
      ...createDefaultVariableEarningState('SALES_INCENTIVE'),
      applyThreshold: true,
      minSalesThreshold: 50000,
      applyMaxCap: true,
      maxIncentiveCap: 10000,
    };
    const ast = buildVariableEarningAst('SALES_INCENTIVE', state);
    const expr = previewAst(ast);
    expect(expr).toContain('Input.ApprovedSalesAmount >= 50000');
    expect(expr.toLowerCase()).toContain('min(');
    expect(expr).toContain('10000');

    const hydrated = hydrateVariableEarningFromAst('SALES_INCENTIVE', ast);
    expect(hydrated.representable).toBe(true);
    expect(hydrated.state.applyThreshold).toBe(true);
    expect(hydrated.state.minSalesThreshold).toBe(50000);
    expect(hydrated.state.applyMaxCap).toBe(true);
    expect(hydrated.state.maxIncentiveCap).toBe(10000);
  });

  it('builds and hydrates VARIABLE_PAY Direct Input, Fixed, Percentage, and Cap/Floor ASTs', () => {
    const directState = createDefaultVariableEarningState('VARIABLE_PAY');
    expect(directState.calcType).toBe('DirectInput');
    const directAst = buildVariableEarningAst('VARIABLE_PAY', directState);
    expect(previewAst(directAst)).toBe('Input.ApprovedVariablePay');

    const hydratedDirect = hydrateVariableEarningFromAst('VARIABLE_PAY', directAst);
    expect(hydratedDirect.representable).toBe(true);
    expect(hydratedDirect.state.calcType).toBe('DirectInput');

    const fixedState = { ...directState, calcType: 'Fixed' as const, fixedAmount: 4500 };
    const fixedAst = buildVariableEarningAst('VARIABLE_PAY', fixedState);
    expect(previewAst(fixedAst)).toBe('4500');
    expect(hydrateVariableEarningFromAst('VARIABLE_PAY', fixedAst).state.fixedAmount).toBe(4500);

    const pctState = {
      ...directState,
      calcType: 'Percentage' as const,
      baseVariable: 'Salary.Basic',
      percentage: 12,
    };
    const pctAst = buildVariableEarningAst('VARIABLE_PAY', pctState);
    expect(previewAst(pctAst)).toContain('Salary.Basic * 0.12');
    const hydratedPct = hydrateVariableEarningFromAst('VARIABLE_PAY', pctAst);
    expect(hydratedPct.state.calcType).toBe('Percentage');
    expect(hydratedPct.state.percentage).toBe(12);

    const capFloorState = {
      ...directState,
      calcType: 'CapFloor' as const,
      floorAmount: 500,
      capAmount: 15000,
    };
    const capAst = buildVariableEarningAst('VARIABLE_PAY', capFloorState);
    expect(previewAst(capAst).toLowerCase()).toBe(
      'min(max(input.approvedvariablepay, 500), 15000)',
    );
  });

  it('validates variable earning guardrails and rejects invalid rates or bounds', () => {
    const valid = createDefaultVariableEarningState('SALES_INCENTIVE');
    expect(validateVariableEarningConfig(valid)).toEqual([]);

    const badRate = { ...valid, commissionRate: 150 };
    expect(validateVariableEarningConfig(badRate).length).toBeGreaterThan(0);

    const badBounds = {
      ...createDefaultVariableEarningState('VARIABLE_PAY'),
      calcType: 'CapFloor' as const,
      floorAmount: 10000,
      capAmount: 5000,
    };
    expect(validateVariableEarningConfig(badBounds).length).toBeGreaterThan(0);
  });

  it('flags non-representable custom ASTs so Advanced AST Mode is preserved', () => {
    const customAst = parseAst(
      JSON.stringify({
        kind: 'binary',
        operator: '+',
        left: { kind: 'variable', name: 'Input.ApprovedVariablePay' },
        right: { kind: 'variable', name: 'Salary.Basic' },
      }),
    );
    expect(canRepresentVariableEarningAstInGuided('VARIABLE_PAY', customAst)).toBe(false);
  });
});
