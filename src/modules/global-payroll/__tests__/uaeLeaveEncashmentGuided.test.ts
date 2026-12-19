import { describe, expect, it } from 'vitest';

import { previewAst } from '../utils/formulaAst';
import {
  buildUaeLeaveEncashmentAst,
  buildUaeLeaveEncashmentReadableFormula,
  createDefaultUaeLeaveEncashmentState,
  hydrateUaeLeaveEncashmentFromAst,
  isUaeLeaveEncashmentComponent,
  validateUaeLeaveEncashmentState,
} from '../utils/uaeLeaveEncashmentConfig';

describe('Global Payroll — UAE Termination Leave Encashment Guided Engine', () => {
  it('detects UAE Leave Encashment strictly scoped to AE', () => {
    expect(isUaeLeaveEncashmentComponent('AE', 'LEAVE_ENCASHMENT', 'UAE_LEAVE_ENCASHMENT')).toBe(true);
    expect(isUaeLeaveEncashmentComponent('AE', 'LEAVE_ENCASH', 'AE_LEAVE_ENCASH')).toBe(true);
    expect(isUaeLeaveEncashmentComponent('AE', 'BASIC', null)).toBe(false);
    expect(isUaeLeaveEncashmentComponent('IN', 'LEAVE_ENCASHMENT', 'UAE_LEAVE_ENCASHMENT')).toBe(false);
  });

  it('builds valid AST and hydrates back without losing divisor or optional limits', () => {
    const base = createDefaultUaeLeaveEncashmentState();
    const baseAst = buildUaeLeaveEncashmentAst(base);
    expect(baseAst.kind).toBe('conditional');
    expect(previewAst(baseAst)).toContain('Salary.Basic');
    expect(previewAst(baseAst)).toContain('Input.EligibleUnusedLeaveDays');

    const capped = {
      ...base,
      divisor: 26,
      maxDaysEnabled: true,
      maxDays: 15,
      maxPayoutEnabled: true,
      maxPayout: 5000,
    };
    const cappedAst = buildUaeLeaveEncashmentAst(capped);
    const hydrated = hydrateUaeLeaveEncashmentFromAst(cappedAst);
    expect(hydrated.representable).toBe(true);
    expect(hydrated.state.divisor).toBe(26);
    expect(hydrated.state.maxDaysEnabled).toBe(true);
    expect(hydrated.state.maxDays).toBe(15);
    expect(hydrated.state.maxPayoutEnabled).toBe(true);
    expect(hydrated.state.maxPayout).toBe(5000);
  });

  it('produces readable formula previews reflecting divisor and optional caps', () => {
    const def = createDefaultUaeLeaveEncashmentState();
    expect(buildUaeLeaveEncashmentReadableFormula(def, 'AED')).toContain(
      'Daily Wage = Basic Salary / 30',
    );
    const capped = { ...def, maxDaysEnabled: true, maxDays: 20, maxPayoutEnabled: true, maxPayout: 8000 };
    const text = buildUaeLeaveEncashmentReadableFormula(capped, 'AED');
    expect(text).toContain('Min(Eligible Leave Days, 20 days)');
    expect(text).toContain('AED 8,000');
  });

  it('validates divisor, optional limits, and effective dates', () => {
    const valid = createDefaultUaeLeaveEncashmentState();
    expect(validateUaeLeaveEncashmentState(valid, '2026-01-01', '2026-12-31')).toHaveLength(0);
    expect(
      validateUaeLeaveEncashmentState({ ...valid, divisor: 0, maxDaysEnabled: true, maxDays: 0, maxPayoutEnabled: true, maxPayout: -10 }, '2026-12-01', '2026-01-01').length,
    ).toBeGreaterThanOrEqual(4);
  });
});
