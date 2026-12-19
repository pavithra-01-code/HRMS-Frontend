import { describe, expect, it } from 'vitest';
import { previewAst } from '../utils/formulaAst';
import {
  buildIndiaPtAst,
  computeIndiaPtBreakdown,
  createDefaultIndiaPtState,
  isIndiaPtComponent,
  validatePtSlabs,
} from '../utils/ptSlabs';

describe('India PT Slab-Based Half-Yearly Calculation (PT / PT-TN / PT_EE_TN)', () => {
  it('identifies India PT components and scopes strictly to IN', () => {
    expect(isIndiaPtComponent('PT', 'PT-TN', 'IN')).toBe(true);
    expect(isIndiaPtComponent('PT', 'PT_EE_TN', 'IN')).toBe(true);
    expect(isIndiaPtComponent('PT', 'PT-TN', 'AE')).toBe(false);
    expect(isIndiaPtComponent('PF', 'PF-IN', 'IN')).toBe(false);
  });

  it('matches reference preview for PT Wage ₹80,000 (₹1,250 liability, ₹208.33 accrual, ₹208 × 5 + ₹210)', () => {
    const state = createDefaultIndiaPtState();

    const m1 = computeIndiaPtBreakdown(state, {
      basic: 40000,
      hra: 20000,
      special: 20000,
      monthIndex: 1,
      alreadyPaid: 0,
    });
    expect(m1.totalPtWage).toBe(80000);
    expect(m1.matchedSlabLabel).toBe('Above ₹75,000');
    expect(m1.halfYearLiability).toBe(1250);
    expect(m1.monthlyAccrual).toBe(208.33);
    expect(m1.amountDeducted).toBe(208);
    expect(m1.remainingBalance).toBe(1042);
    expect(m1.status).toBe('Partially Paid');
    expect(m1.installmentSummary).toContain('208 × 5 + ₹210 in month 6 = ₹1,250');

    // Month 6 reconciliation after 5 installments of ₹208 (= ₹1,040 paid)
    const m6 = computeIndiaPtBreakdown(state, {
      basic: 40000,
      hra: 20000,
      special: 20000,
      monthIndex: 6,
      alreadyPaid: 1040,
    });
    expect(m6.amountDeducted).toBe(210);
    expect(m6.paidAfter).toBe(1250);
    expect(m6.remainingBalance).toBe(0);
    expect(m6.status).toBe('Paid');
  });

  it('dynamically calculates PT across all 6 slab bands for any wage amount', () => {
    const state = createDefaultIndiaPtState();
    const cases: Array<{ wage: number; liability: number; m1: number; m6: number }> = [
      { wage: 15000, liability: 0, m1: 0, m6: 0 },
      { wage: 25000, liability: 180, m1: 30, m6: 30 },
      { wage: 40000, liability: 425, m1: 70, m6: 75 },
      { wage: 55000, liability: 930, m1: 155, m6: 155 },
      { wage: 70000, liability: 1025, m1: 170, m6: 175 },
      { wage: 80000, liability: 1250, m1: 208, m6: 210 },
    ];

    for (const c of cases) {
      const resM1 = computeIndiaPtBreakdown(state, {
        basic: c.wage,
        hra: 0,
        special: 0,
        monthIndex: 1,
      });
      expect(resM1.halfYearLiability).toBe(c.liability);
      expect(resM1.amountDeducted).toBe(c.m1);

      const resM6 = computeIndiaPtBreakdown(state, {
        basic: c.wage,
        hra: 0,
        special: 0,
        monthIndex: 6,
        alreadyPaid: c.m1 * 5,
      });
      expect(resM6.amountDeducted).toBe(c.m6);
      expect(resM6.remainingBalance).toBe(0);
    }
  });

  it('supports Full-in-Designated-Month strategy and prevents duplicate deductions', () => {
    const fullState = {
      ...createDefaultIndiaPtState(),
      deductionStrategy: 'FullInDesignatedMonth' as const,
      designatedMonth: 6,
    };
    const m3 = computeIndiaPtBreakdown(fullState, { basic: 80000, hra: 0, special: 0, monthIndex: 3 });
    expect(m3.amountDeducted).toBe(0);
    expect(m3.status).toBe('Pending');

    const m6 = computeIndiaPtBreakdown(fullState, { basic: 80000, hra: 0, special: 0, monthIndex: 6 });
    expect(m6.amountDeducted).toBe(1250);
    expect(m6.status).toBe('Paid');

    const dup = computeIndiaPtBreakdown(createDefaultIndiaPtState(), {
      basic: 80000,
      hra: 0,
      special: 0,
      monthIndex: 2,
      isDuplicateMonth: true,
    });
    expect(dup.duplicateBlocked).toBe(true);
    expect(dup.amountDeducted).toBe(0);
  });

  it('validates overlapping ranges, missing gaps, and invalid amounts', () => {
    expect(validatePtSlabs(createDefaultIndiaPtState().slabs)).toEqual([]);

    const overlapErrors = validatePtSlabs([
      { id: '1', min: '0', max: '25000', amount: '0' },
      { id: '2', min: '21000', max: '', amount: '180' },
    ]);
    expect(overlapErrors.some((e) => e.includes('Overlapping'))).toBe(true);

    const gapErrors = validatePtSlabs([
      { id: '1', min: '0', max: '21000', amount: '0' },
      { id: '2', min: '25000', max: '', amount: '180' },
    ]);
    expect(gapErrors.some((e) => e.includes('Missing wage range gap'))).toBe(true);
  });

  it('builds dynamic conditional AST from configured PT slabs (EmployeeGross and SelectedComponents)', () => {
    const grossState = createDefaultIndiaPtState();
    expect(grossState.wageBasis).toBe('EmployeeGross');
    const astGross = buildIndiaPtAst(grossState, 1);
    expect(previewAst(astGross)).toContain('Salary.Gross');
    expect(previewAst(astGross)).toContain('208');

    const compState = {
      ...grossState,
      wageBasis: 'SelectedComponents' as const,
    };
    const astM1 = buildIndiaPtAst(compState, 1);
    const exprM1 = previewAst(astM1);
    expect(exprM1).toContain('Component.BASIC');
    expect(exprM1).toContain('Component.HRA');
    expect(exprM1).toContain('Component.SPECIAL');
    expect(exprM1).toContain('208');

    const astM6 = buildIndiaPtAst(compState, 6);
    expect(previewAst(astM6)).toContain('210');
  });
});
