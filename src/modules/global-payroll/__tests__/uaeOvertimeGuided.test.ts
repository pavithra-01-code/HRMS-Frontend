import { describe, expect, it } from 'vitest';

import {
  buildUaeOvertimeAst,
  buildUaeOvertimeReadableFormula,
  createDefaultUaeOvertimeState,
  hydrateUaeOvertimeFromAst,
  isUaeOvertimeComponent,
  premiumToMultiplier,
  validateUaeOvertimeState,
} from '../utils/uaeOvertimeConfig';

describe('UAE Configurable Overtime Guided Helpers', () => {
  it('scopes strictly to AE OVERTIME / UAE_OVERTIME', () => {
    expect(isUaeOvertimeComponent('AE', 'OVERTIME', 'UAE_OVERTIME')).toBe(true);
    expect(isUaeOvertimeComponent('AE', 'OVERTIME', null)).toBe(true);
    expect(isUaeOvertimeComponent('IN', 'OVERTIME', 'UAE_OVERTIME')).toBe(false);
    expect(isUaeOvertimeComponent('AE', 'LEAVE_ENCASHMENT', 'UAE_LEAVE_ENCASHMENT')).toBe(false);
  });

  it('builds a valid AST with Normal, Night (shift worker guard) and Rest Day rules and round-trips', () => {
    const state = createDefaultUaeOvertimeState();
    const ast = buildUaeOvertimeAst(state);
    const json = JSON.stringify(ast);

    expect(json).toContain('Salary.Basic');
    expect(json).toContain('Config.OvertimeDailyDivisor');
    expect(json).toContain('Config.NormalHoursPerDay');
    expect(json).toContain('Input.NormalOvertimeHours');
    expect(json).toContain('Input.NightOvertimeHours');
    expect(json).toContain('Input.IsShiftWorker');
    expect(json).toContain('Config.NightOtExcludeShiftWorkers');
    expect(json).toContain('Input.RestDaysWorked');
    expect(json).toContain('Input.SubstituteRestDays');
    expect(json).toContain('Config.RestDayCompensationPaid');

    const hydrated = hydrateUaeOvertimeFromAst(ast);
    expect(hydrated.representable).toBe(true);
  });

  it('validates UAE Article 19 statutory minimums and divisor/hours bounds', () => {
    const valid = createDefaultUaeOvertimeState();
    expect(validateUaeOvertimeState(valid)).toHaveLength(0);

    const lowNormal = { ...valid, normalPremiumPct: 10, normalMultiplier: premiumToMultiplier(10) };
    expect(validateUaeOvertimeState(lowNormal).some((e) => e.includes('Normal OT'))).toBe(true);

    const lowNight = { ...valid, nightPremiumPct: 25, nightMultiplier: premiumToMultiplier(25) };
    expect(validateUaeOvertimeState(lowNight).some((e) => e.includes('Night OT'))).toBe(true);

    const lowRest = { ...valid, restDayPremiumPct: 25, restDayMultiplier: premiumToMultiplier(25) };
    expect(validateUaeOvertimeState(lowRest).some((e) => e.includes('Weekly Rest Day'))).toBe(true);

    const badDivisor = { ...valid, dailyDivisor: 0 };
    expect(validateUaeOvertimeState(badDivisor).some((e) => e.includes('Divisor'))).toBe(true);
  });

  it('builds dynamic readable formula previews per rule tab', () => {
    const state = createDefaultUaeOvertimeState();
    expect(buildUaeOvertimeReadableFormula(state, 'normal')).toContain('1.25 (+25%)');
    expect(buildUaeOvertimeReadableFormula(state, 'night')).toContain('Non-Shift Workers Only');
    expect(buildUaeOvertimeReadableFormula(state, 'restDay')).toContain('1.5 (+50%)');
  });
});
