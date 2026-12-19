import { describe, expect, it } from 'vitest';

import type { GlobalPayrollFormulaListItem } from '@/services/hrms/globalPayroll';

import { previewAst } from '../utils/formulaAst';
import {
  allowedCalcTypesForFixedEarning,
  allowedSalaryBasesForComponent,
  buildFixedEarningAst,
  buildFixedEarningExplanation,
  buildFixedEarningReadableFormula,
  checkOverlappingEffectiveDates,
  createDefaultFixedEarningState,
  defaultFormulaCodeForFixedEarning,
  hydrateFixedEarningFromAst,
  isUaeFixedEarningComponent,
  validateFixedEarningConfig,
} from '../utils/uaeFixedEarningsConfig';

describe('UAE Fixed Earnings Guided Formula Config (BASIC, HOUSING, TRANSPORT, OTHER)', () => {
  it('identifies UAE fixed earnings and maps canonical formula codes', () => {
    expect(isUaeFixedEarningComponent('BASIC')).toBe(true);
    expect(isUaeFixedEarningComponent('HOUSING')).toBe(true);
    expect(isUaeFixedEarningComponent('TRANSPORT')).toBe(true);
    expect(isUaeFixedEarningComponent('OTHER')).toBe(true);
    expect(isUaeFixedEarningComponent('DAMAGE_RECOVERY')).toBe(false);

    expect(defaultFormulaCodeForFixedEarning('BASIC')).toBe('UAE_BASIC_PCT');
    expect(defaultFormulaCodeForFixedEarning('HOUSING')).toBe('UAE_HOUSING_PCT');
    expect(defaultFormulaCodeForFixedEarning('TRANSPORT')).toBe('TRANSPORT');
    expect(defaultFormulaCodeForFixedEarning('OTHER')).toBe('UAE_OTHER_BALANCE');
  });

  it('builds and hydrates BASIC percentage AST and blocks self-reference', () => {
    const def = createDefaultFixedEarningState('BASIC');
    const ast = buildFixedEarningAst(def);
    expect(previewAst(ast)).toBe('(Salary.MonthlyGross * 0.5)');

    const hydrated = hydrateFixedEarningFromAst('BASIC', ast);
    expect(hydrated.representable).toBe(true);
    expect(hydrated.state.calcType).toBe('Percentage');
    expect(hydrated.state.percentage).toBe(50);

    // BASIC must exclude Salary.Basic from selectable bases
    expect(allowedSalaryBasesForComponent('BASIC').some((b) => b.value === 'Salary.Basic')).toBe(
      false,
    );

    const selfRefErrors = validateFixedEarningConfig('BASIC', {
      ...def,
      baseVariable: 'Salary.Basic',
    });
    expect(selfRefErrors.length).toBeGreaterThan(0);
  });

  it('builds and hydrates HOUSING conditional AST', () => {
    const def = createDefaultFixedEarningState('HOUSING');
    const condState = {
      ...def,
      calcType: 'Conditional' as const,
      condVariable: 'Salary.MonthlyGross',
      condOperator: '>' as const,
      condValue: 50000,
      condThenType: 'Percentage' as const,
      condThenPercent: 25,
      condThenBaseVar: 'Salary.MonthlyGross',
      condElseType: 'Fixed' as const,
      condElseAmount: 4000,
    };
    const ast = buildFixedEarningAst(condState);
    const hydrated = hydrateFixedEarningFromAst('HOUSING', ast);
    expect(hydrated.representable).toBe(true);
    expect(hydrated.state.calcType).toBe('Conditional');
    expect(hydrated.state.condThenPercent).toBe(25);
    expect(hydrated.state.condElseAmount).toBe(4000);
  });

  it('builds and hydrates TRANSPORT direct input and fixed amount', () => {
    const def = createDefaultFixedEarningState('TRANSPORT');
    expect(def.calcType).toBe('DirectInput');
    const ast = buildFixedEarningAst(def);
    expect(previewAst(ast)).toBe('Salary.TransportAllowance');

    const fixedAst = buildFixedEarningAst({ ...def, calcType: 'Fixed', fixedAmount: 5000 });
    expect(previewAst(fixedAst)).toBe('5000');
    const hydrated = hydrateFixedEarningFromAst('TRANSPORT', fixedAst);
    expect(hydrated.state.calcType).toBe('Fixed');
    expect(hydrated.state.fixedAmount).toBe(5000);
  });

  it('builds OTHER balance AST and rejects self-subtraction and duplicates', () => {
    expect(allowedCalcTypesForFixedEarning('OTHER')).toContain('Balance');
    expect(allowedCalcTypesForFixedEarning('BASIC')).not.toContain('Balance');

    const def = createDefaultFixedEarningState('OTHER');
    const ast = buildFixedEarningAst(def);
    expect(previewAst(ast)).toBe(
      '(((Salary.MonthlyGross - Component.BASIC) - Component.HOUSING) - Component.TRANSPORT)',
    );

    const hydrated = hydrateFixedEarningFromAst('OTHER', ast);
    expect(hydrated.representable).toBe(true);
    expect(hydrated.state.calcType).toBe('Balance');
    expect(hydrated.state.balanceSubtractVars).toEqual([
      'Component.BASIC',
      'Component.HOUSING',
      'Component.TRANSPORT',
    ]);

    const readable = buildFixedEarningReadableFormula('Other Fixed Allowance', def, ast, 'AED');
    expect(readable).toContain('Monthly Gross');
    expect(readable).toContain('Basic Salary');

    const explanation = buildFixedEarningExplanation('OTHER', 'Other Fixed Allowance', def, 'AED');
    expect(explanation).toContain('remaining balance');

    // Circular self-subtraction rejection
    const selfErrors = validateFixedEarningConfig('OTHER', {
      ...def,
      balanceSubtractVars: ['Component.BASIC', 'Component.OTHER'],
    });
    expect(selfErrors.some((e) => e.includes('Circular dependency'))).toBe(true);

    // Duplicate subtraction rejection
    const dupErrors = validateFixedEarningConfig('OTHER', {
      ...def,
      balanceSubtractVars: ['Component.BASIC', 'Component.BASIC'],
    });
    expect(dupErrors.some((e) => e.includes('Duplicate component subtraction'))).toBe(true);
  });

  it('detects overlapping effective dates against published configurations', () => {
    const existing: GlobalPayrollFormulaListItem[] = [
      {
        id: 'f-basic',
        code: 'UAE_BASIC_PCT',
        name: 'UAE Basic Salary (%)',
        formulaType: 'Percentage',
        mappedComponentCode: 'BASIC',
        status: 'Published',
        countryCode: 'AE',
        currencyCode: 'AED',
        createdDate: '2026-01-01T00:00:00Z',
      },
    ];
    const err = checkOverlappingEffectiveDates({
      componentCode: 'BASIC',
      effectiveFrom: '2026-01-01',
      effectiveTo: '',
      formulas: existing,
    });
    expect(err).toContain('UAE_BASIC_PCT');
  });
});
