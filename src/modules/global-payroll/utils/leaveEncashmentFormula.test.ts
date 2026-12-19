import { describe, expect, it } from 'vitest';

import {
  createUaeLeaveEncashmentTemplate,
  hydrateGuidedFromAst,
  previewAst,
} from './formulaAst';

describe('UAE Leave Encashment Formula Builder (AST & Guided Mode)', () => {
  it('builds the default configurable AST with Config.DailyWageDivisor', () => {
    const ast = createUaeLeaveEncashmentTemplate();
    expect(previewAst(ast)).toBe(
      'IF (Input.EligibleUnusedLeaveDays > 0) THEN ((Salary.Basic / Config.DailyWageDivisor) * Input.EligibleUnusedLeaveDays) ELSE 0',
    );
  });

  it('hydrates the default UAE Leave Encashment AST back into Guided Mode', () => {
    const ast = createUaeLeaveEncashmentTemplate();
    expect(hydrateGuidedFromAst(ast, 'Conditional')).toEqual({
      mode: 'guided',
      template: 'LeaveEncashment',
      salaryBaseVariable: 'Salary.Basic',
      dailyDivisorMode: 'config',
      dailyDivisorValue: '30',
      leaveDaysVariable: 'Input.EligibleUnusedLeaveDays',
      applyProration: false,
    });
  });

  it('supports custom divisor and pro-rata option and round-trips cleanly', () => {
    const ast = createUaeLeaveEncashmentTemplate({
      salaryBaseVariable: 'Component.BASIC',
      dailyDivisorMode: 'fixed',
      dailyDivisorValue: 26,
      leaveDaysVariable: 'Leave.EncashDays',
      applyProration: true,
    });

    expect(previewAst(ast)).toBe(
      'IF (Leave.EncashDays > 0) THEN (((Component.BASIC / 26) * Leave.EncashDays) * Proration.Factor) ELSE 0',
    );

    expect(hydrateGuidedFromAst(ast, 'Conditional')).toEqual({
      mode: 'guided',
      template: 'LeaveEncashment',
      salaryBaseVariable: 'Component.BASIC',
      dailyDivisorMode: 'fixed',
      dailyDivisorValue: '26',
      leaveDaysVariable: 'Leave.EncashDays',
      applyProration: true,
    });
  });
});
