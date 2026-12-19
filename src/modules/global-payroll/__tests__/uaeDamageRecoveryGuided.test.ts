import { describe, expect, it } from 'vitest';
import {
  buildDamageRecoveryFormulaPreviewLines,
  buildDamageRecoveryPlainExplanation,
  buildUaeDamageRecoveryFormulaAst,
  canRepresentDamageRecoveryAstInGuided,
  defaultUaeDamageRecoveryConfig,
  isDamageRecoveryComponent,
  parseDamageRecoveryConfigFromNotes,
  serializeDamageRecoveryNotes,
  validateUaeDamageRecoveryConfig,
} from '../utils/uaeDamageRecoveryConfig';
import { collectVariables } from '../utils/formulaAst';

describe('UAE Damage Recovery Guided Config & AST', () => {
  it('round-trips configuration safely through formula notes metadata', () => {
    const cfg = {
      ...defaultUaeDamageRecoveryConfig(),
      calculationMethod: 'Installment' as const,
      maxDeductionPerPeriod: 5000,
      allowPartialRecovery: true,
      requiresApproval: true,
    };
    const notes = serializeDamageRecoveryNotes(cfg);
    const parsed = parseDamageRecoveryConfigFromNotes(notes);

    expect(parsed.calculationMethod).toBe('Installment');
    expect(parsed.maxDeductionPerPeriod).toBe(5000);
    expect(parsed.allowPartialRecovery).toBe(true);
    expect(parsed.requiresApproval).toBe(true);
  });

  it('builds Fixed, DirectInput, Installment, and Percentage ASTs with approval & duplicate guards', () => {
    const instAst = buildUaeDamageRecoveryFormulaAst({
      ...defaultUaeDamageRecoveryConfig(),
      calculationMethod: 'Installment',
    });
    const instVars = collectVariables(instAst);
    expect(instVars).toContain('Input.ApprovedDamageRecovery');
    expect(instVars).toContain('Input.DamageOutstandingBalance');
    expect(instVars).toContain('Config.MonthlyDamageLimit');
    expect(instVars).toContain('Input.DamageRecoveryApproved');
    expect(instVars).toContain('Input.DamageDuplicateRecoveryFlag');

    const fixedAst = buildUaeDamageRecoveryFormulaAst({
      ...defaultUaeDamageRecoveryConfig(),
      calculationMethod: 'Fixed',
      defaultRecoveryAmount: 5000,
    });
    const fixedVars = collectVariables(fixedAst);
    expect(fixedVars).toContain('Input.DamageRecoveryApproved');
    expect(fixedVars).toContain('Config.MonthlyDamageLimit');

    const pctAst = buildUaeDamageRecoveryFormulaAst({
      ...defaultUaeDamageRecoveryConfig(),
      calculationMethod: 'Percentage',
      percentageRate: 5,
    });
    expect(collectVariables(pctAst)).toContain('Salary.Basic');
  });

  it('detects representable vs custom Advanced ASTs to prevent silent replacement', () => {
    const guided = buildUaeDamageRecoveryFormulaAst(defaultUaeDamageRecoveryConfig());
    const custom = {
      kind: 'binary' as const,
      operator: '+',
      left: { kind: 'variable' as const, name: 'Salary.Basic' },
      right: { kind: 'literal' as const, number: 100 },
    };
    expect(canRepresentDamageRecoveryAstInGuided(guided)).toBe(true);
    expect(canRepresentDamageRecoveryAstInGuided(custom)).toBe(false);
  });

  it('validates negative values, invalid percentage, and invalid effective dates', () => {
    const base = defaultUaeDamageRecoveryConfig();
    expect(validateUaeDamageRecoveryConfig(base, '2025-01-01', '')).toHaveLength(0);
    expect(validateUaeDamageRecoveryConfig(base, '', '')).toContain(
      'Effective From date is required.',
    );
    expect(validateUaeDamageRecoveryConfig(base, '2025-06-01', '2025-01-01')).toContain(
      'Effective To date cannot be earlier than Effective From date.',
    );
    expect(
      validateUaeDamageRecoveryConfig({ ...base, maxDeductionPerPeriod: -10 }, '2025-01-01', ''),
    ).toContain('Maximum deduction per period cannot be negative.');
  });

  it('identifies Damage Recovery component and generates plain-English explanation', () => {
    expect(isDamageRecoveryComponent('DAMAGE_RECOVERY', 'UAE_DAMAGE_RECOVERY')).toBe(true);
    expect(isDamageRecoveryComponent('FINE', 'UAE_FINE')).toBe(false);

    const text = buildDamageRecoveryPlainExplanation(defaultUaeDamageRecoveryConfig());
    expect(text).toContain('reduces Net Pay');
    expect(text).toContain('Daily Wage');
    expect(text).toContain('5 maximum recovery days');

    const instText = buildDamageRecoveryPlainExplanation({
      ...defaultUaeDamageRecoveryConfig(),
      calculationMethod: 'Installment',
    });
    expect(instText).toContain('remaining approved recovery balance');
  });

  it('builds DailyWageLimit AST and 3-step formula preview with configurable divisor and recovery days', () => {
    const cfg = {
      ...defaultUaeDamageRecoveryConfig(),
      calculationMethod: 'DailyWageLimit' as const,
      wageBase: 'Salary.Basic' as const,
      payrollDivisor: 30,
      maximumRecoveryDays: 5,
      applyMaxWageLimit: true,
      applyMonthlyCap: false,
    };
    const ast = buildUaeDamageRecoveryFormulaAst(cfg);
    const vars = collectVariables(ast);
    expect(vars).toContain('Salary.Basic');
    expect(vars).toContain('Config.PayrollDivisor');
    expect(vars).toContain('Config.MaximumRecoveryDays');
    expect(vars).toContain('Input.ApprovedDamageRecovery');
    expect(vars).toContain('Input.DamageRecoveryApproved');

    const lines = buildDamageRecoveryFormulaPreviewLines(cfg);
    expect(lines[0]).toBe('DailyWage = Salary.Basic / Config.PayrollDivisor');
    expect(lines[1]).toBe('MaximumRecovery = DailyWage * Config.MaximumRecoveryDays');
    expect(lines[2]).toBe('FinalRecovery = Min(Input.ApprovedDamageRecovery, MaximumRecovery)');

    expect(
      validateUaeDamageRecoveryConfig({ ...cfg, payrollDivisor: 0 }, '2025-01-01', ''),
    ).toContain('Payroll Divisor must be greater than 0.');
    expect(
      validateUaeDamageRecoveryConfig({ ...cfg, maximumRecoveryDays: 0 }, '2025-01-01', ''),
    ).toContain('Maximum Recovery Days must be greater than 0.');
  });
});
