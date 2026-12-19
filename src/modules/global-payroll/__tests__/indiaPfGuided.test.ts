import { describe, expect, it } from 'vitest';
import { previewAst } from '../utils/formulaAst';
import {
  buildIndiaPfAst,
  buildIndiaPfReadableFormula,
  computeIndiaPfBreakdown,
  createDefaultIndiaPfState,
  hydrateIndiaPfFromAst,
  isIndiaPfComponent,
  validateIndiaPfConfig,
} from '../utils/indiaPfConfig';

describe('India Statutory PF Guided Formula Builder (PF / PF-IN / PF_EE_IN)', () => {
  it('identifies India PF components and scopes strictly to IN', () => {
    expect(isIndiaPfComponent('PF', 'PF-IN', 'IN')).toBe(true);
    expect(isIndiaPfComponent('PF', 'PF_EE_IN', 'IN')).toBe(true);
    expect(isIndiaPfComponent('PF', 'PF-IN', 'AE')).toBe(false);
    expect(isIndiaPfComponent('BASIC', 'BASIC_PCT', 'IN')).toBe(false);
  });

  it('caps PF contribution base at ₹15,000 when Basic ₹40,000 > Ceiling ₹15,000 (PF = ₹1,800)', () => {
    const state = createDefaultIndiaPfState();
    const breakdown = computeIndiaPfBreakdown(state, 80000, 40000);
    expect(breakdown.grossSalary).toBe(80000);
    expect(breakdown.eligiblePfWage).toBe(40000);
    expect(breakdown.wageCeiling).toBe(15000);
    expect(breakdown.ceilingApplied).toBe(true);
    expect(breakdown.finalContributionBase).toBe(15000);
    expect(breakdown.employeeRate).toBe(12);
    expect(breakdown.employeePfDeduction).toBe(1800);
  });

  it('uses actual wage when Basic ₹10,000 <= Ceiling ₹15,000 (PF = ₹1,200)', () => {
    const state = createDefaultIndiaPfState();
    const breakdown = computeIndiaPfBreakdown(state, 80000, 10000);
    expect(breakdown.ceilingApplied).toBe(false);
    expect(breakdown.finalContributionBase).toBe(10000);
    expect(breakdown.employeePfDeduction).toBe(1200);
  });

  it('uses full eligible wage when Apply Ceiling is disabled (PF = ₹4,800 on ₹40,000)', () => {
    const state = { ...createDefaultIndiaPfState(), applyCeiling: false };
    const breakdown = computeIndiaPfBreakdown(state, 80000, 40000);
    expect(breakdown.ceilingApplied).toBe(false);
    expect(breakdown.finalContributionBase).toBe(40000);
    expect(breakdown.employeePfDeduction).toBe(4800);
  });

  it('builds and hydrates PF ASTs cleanly with and without ceiling', () => {
    const withCeiling = createDefaultIndiaPfState();
    const ast1 = buildIndiaPfAst(withCeiling);
    expect(previewAst(ast1).toLowerCase()).toContain('min(salary.basic, 15000)');
    expect(previewAst(ast1)).toContain('12');
    expect(buildIndiaPfReadableFormula(withCeiling, 'INR')).toContain('15,000');

    const hydrated1 = hydrateIndiaPfFromAst(ast1);
    expect(hydrated1.representable).toBe(true);
    expect(hydrated1.state.applyCeiling).toBe(true);
    expect(hydrated1.state.wageCeiling).toBe(15000);
    expect(hydrated1.state.employeeRate).toBe(12);

    const noCeiling = { ...withCeiling, applyCeiling: false, employeeRate: 10 };
    const ast2 = buildIndiaPfAst(noCeiling);
    expect(previewAst(ast2).toLowerCase()).not.toContain('min(');
    const hydrated2 = hydrateIndiaPfFromAst(ast2);
    expect(hydrated2.representable).toBe(true);
    expect(hydrated2.state.applyCeiling).toBe(false);
    expect(hydrated2.state.employeeRate).toBe(10);
  });

  it('validates invalid rates and ceiling values', () => {
    const valid = createDefaultIndiaPfState();
    expect(validateIndiaPfConfig(valid)).toEqual([]);
    expect(validateIndiaPfConfig({ ...valid, employeeRate: 150 }).length).toBeGreaterThan(0);
    expect(validateIndiaPfConfig({ ...valid, applyCeiling: true, wageCeiling: 0 }).length).toBeGreaterThan(0);
  });
});
