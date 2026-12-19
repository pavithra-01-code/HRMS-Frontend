import { describe, expect, it } from 'vitest';

import {
  buildUaeGuidedDeductionAst,
  buildUaeGuidedDeductionReadableFormula,
  createDefaultUaeGuidedDeductionState,
  resolveUaeGuidedDeductionType,
  validateUaeGuidedDeductionState,
  type UaeGuidedDeductionType,
} from '../utils/uaeGuidedDeductionConfig';

describe('UAE Configurable Employee Deduction Guided Helpers', () => {
  it('resolves all 7 UAE guided deduction types strictly for AE', () => {
    expect(resolveUaeGuidedDeductionType('AE', 'SALARY_ADVANCE', 'UAE_SALARY_ADVANCE')).toBe('SalaryAdvance');
    expect(resolveUaeGuidedDeductionType('AE', 'LOAN_EMI', 'UAE_LOAN_EMI')).toBe('LoanEmi');
    expect(resolveUaeGuidedDeductionType('AE', 'FINE', 'UAE_FINE')).toBe('Fine');
    expect(resolveUaeGuidedDeductionType('AE', 'NOTICE_PERIOD_RECOVERY', 'UAE_NOTICE_RECOVERY')).toBe('NoticePeriodRecovery');
    expect(resolveUaeGuidedDeductionType('AE', 'LOP', 'UAE_LOP')).toBe('Lop');
    expect(resolveUaeGuidedDeductionType('AE', 'HEALTH_COPAY', 'UAE_HEALTH_COPAY')).toBe('HealthCopay');
    expect(resolveUaeGuidedDeductionType('AE', 'OTHER_DEDUCTION', 'UAE_OTHER_DEDUCTION')).toBe('OtherDeduction');
    expect(resolveUaeGuidedDeductionType('IN', 'LOP', 'UAE_LOP')).toBeNull();
  });

  it('builds valid FormulaNode ASTs using conditional/function discriminators for every deduction type', () => {
    const types: UaeGuidedDeductionType[] = [
      'SalaryAdvance',
      'LoanEmi',
      'Fine',
      'NoticePeriodRecovery',
      'Lop',
      'HealthCopay',
      'OtherDeduction',
    ];
    for (const type of types) {
      const state = createDefaultUaeGuidedDeductionState(type);
      const ast = buildUaeGuidedDeductionAst(state);
      const json = JSON.stringify(ast);
      expect(json).toContain('"kind":"conditional"');
      expect(json).toContain('"kind":"function"');
      expect(json).not.toContain('"kind":"if"');
      expect(json).not.toContain('"kind":"call"');
      expect(buildUaeGuidedDeductionReadableFormula(state, 'AED').length).toBeGreaterThan(10);
    }
  });

  it('validates invalid divisor, percentage, and max cap inputs', () => {
    const lop = createDefaultUaeGuidedDeductionState('Lop');
    expect(validateUaeGuidedDeductionState({ ...lop, divisor: 0 }).length).toBeGreaterThan(0);

    const fine = { ...createDefaultUaeGuidedDeductionState('Fine'), method: 'percentage' as const, percentage: 120 };
    expect(validateUaeGuidedDeductionState(fine).some((e) => e.includes('percentage'))).toBe(true);
  });

  it('builds valid ASTs with repayment safeguards for all 6 Salary Advance and Loan Recovery methods', () => {
    const methods = [
      'approvedinstalment',
      'fixed',
      'percentage',
      'percentagebalance',
      'fullbalance',
      'conditional',
    ] as const;

    for (const kind of ['SalaryAdvance', 'LoanEmi'] as const) {
      for (const method of methods) {
        const state = {
          ...createDefaultUaeGuidedDeductionState(kind),
          method,
          maxCapEnabled: true,
          maxCapAmount: 2500,
          minRecoveryAmount: 200,
          maxRecoverySalaryPctEnabled: true,
          maxRecoverySalaryPct: 25,
          fullBalancePolicyAllowed: true,
        };
        const ast = buildUaeGuidedDeductionAst(state);
        const json = JSON.stringify(ast);
        expect(json).toContain('Input.DeductionApprovedFlag');
        expect(json).toContain('Input.DeductionDuplicateFlag');
        expect(json).toContain('Input.LoanRecordActiveFlag');
        expect(json).toContain('Input.RecoveryStartDateReachedFlag');
        expect(json).toContain('Input.EmployeeActiveFlag');
        expect(json).toContain('Config.MaxRecoverySalaryPct');
        expect(validateUaeGuidedDeductionState(state)).toHaveLength(0);
      }
    }

    const badMinMax = {
      ...createDefaultUaeGuidedDeductionState('LoanEmi'),
      minRecoveryAmount: 3000,
      maxCapEnabled: true,
      maxCapAmount: 2000,
    };
    expect(validateUaeGuidedDeductionState(badMinMax).some((e) => e.includes('Minimum'))).toBe(true);
  });
});
