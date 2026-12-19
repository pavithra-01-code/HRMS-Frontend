import { describe, expect, it } from 'vitest';
import {
  UAE_DEDUCTION_CODES,
  createDefaultUaeDeductionConfig,
  defaultFormulaReferenceForDeduction,
  isUaeDeductionComponent,
  parseUaeDeductionConfigJson,
  serializeUaeDeductionConfigJson,
} from '../utils/uaeDeductionConfig';

describe('UAE Employee Deductions configuration', () => {
  it('recognizes all 7 UAE deduction components and maps canonical formula references', () => {
    expect(UAE_DEDUCTION_CODES).toHaveLength(7);
    expect(isUaeDeductionComponent('SALARY_ADVANCE')).toBe(true);
    expect(defaultFormulaReferenceForDeduction('SALARY_ADVANCE')).toBe('UAE_SALARY_ADVANCE');
    expect(defaultFormulaReferenceForDeduction('LOAN_EMI')).toBe('UAE_LOAN_EMI');
    expect(defaultFormulaReferenceForDeduction('FINE')).toBe('UAE_FINE');
    expect(defaultFormulaReferenceForDeduction('DAMAGE_RECOVERY')).toBe('UAE_DAMAGE_RECOVERY');
    expect(defaultFormulaReferenceForDeduction('LOP')).toBe('UAE_LOP');
    expect(defaultFormulaReferenceForDeduction('NOTICE_PERIOD_RECOVERY')).toBe('UAE_NOTICE_RECOVERY');
    expect(defaultFormulaReferenceForDeduction('HEALTH_COPAY')).toBe('UAE_HEALTH_COPAY');
  });

  it('round-trips edited component-specific deduction settings via EligibilityJson', () => {
    const cfg = createDefaultUaeDeductionConfig('DAMAGE_RECOVERY');
    cfg.maxMonthlyRecovery = 13333.33;
    cfg.courtApprovedException = true;
    cfg.approvalRequired = true;

    const json = serializeUaeDeductionConfigJson(cfg);
    const parsed = parseUaeDeductionConfigJson('DAMAGE_RECOVERY', json);

    expect(parsed.maxMonthlyRecovery).toBe(13333.33);
    expect(parsed.courtApprovedException).toBe(true);
    expect(parsed.fiveDaysWageMonthlyLimit).toBe(true);
  });
});
