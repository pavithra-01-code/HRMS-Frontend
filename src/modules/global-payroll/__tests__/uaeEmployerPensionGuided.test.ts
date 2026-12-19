import { describe, expect, it } from 'vitest';
import {
  buildEmployerPensionPlainExplanation,
  buildUaeEmployerPensionFormulaAst,
  canRepresentEmployerPensionAstInGuided,
  defaultUaeEmployerPensionConfig,
  isUaeEmployerPensionRule,
  parseUaeEmployerPensionConfig,
  serializeUaeEmployerPensionConfig,
  validateUaeEmployerPensionConfig,
} from '../utils/uaeEmployerPensionConfig';
import { collectVariables } from '../utils/formulaAst';
import { isGpssaRuleType } from '../utils/uaeGpssaConfig';
import { isUaeEosbRule } from '../utils/uaeEosbConfig';

describe('UAE Employer Pension Liability Guided Config & AST', () => {
  it('parses and serializes configuration while enforcing employer-liability classification', () => {
    const parsed = parseUaeEmployerPensionConfig(
      JSON.stringify({
        calculationMethod: 'Percentage',
        contributionSalaryBasis: 'Salary.Basic',
        employerRate: 5,
        minContributionSalary: 3000,
        maxContributionSalary: 70000,
        excludeGpssaCovered: true,
        includePartTimeEmployees: false,
      }),
    );

    expect(parsed.employerRate).toBe(5);
    expect(parsed.minContributionSalary).toBe(3000);
    expect(parsed.maxContributionSalary).toBe(70000);
    expect(parsed.excludeGpssaCovered).toBe(true);
    expect(parsed.employerOnly).toBe(true);
    expect(parsed.reducesNetPay).toBe(false);

    const roundTrip = parseUaeEmployerPensionConfig(serializeUaeEmployerPensionConfig(parsed));
    expect(roundTrip.employerRate).toBe(5);
    expect(roundTrip.excludeGpssaCovered).toBe(true);
  });

  it('builds percentage and fixed ASTs using only supported UAE catalog variables', () => {
    const pctAst = buildUaeEmployerPensionFormulaAst(defaultUaeEmployerPensionConfig());
    const pctVars = collectVariables(pctAst);
    expect(pctVars).toContain('Salary.Basic');
    expect(pctVars).toContain('Config.Pension.EmployerRate');
    expect(pctVars).toContain('Config.Pension.WageFloor');
    expect(pctVars).toContain('Config.Pension.WageCeiling');
    expect(pctVars).toContain('Config.Pension.ExcludeGpssaCovered');
    expect(pctVars).toContain('Employee.IsGpssaCovered');

    const fixedAst = buildUaeEmployerPensionFormulaAst({
      ...defaultUaeEmployerPensionConfig(),
      calculationMethod: 'Fixed',
      fixedContribution: 1500,
    });
    const fixedVars = collectVariables(fixedAst);
    expect(fixedVars).toContain('Config.Pension.FixedContribution');
    expect(fixedVars).toContain('Employee.IsGpssaCovered');
  });

  it('detects representable vs custom Advanced ASTs to prevent silent loss', () => {
    const guided = buildUaeEmployerPensionFormulaAst(defaultUaeEmployerPensionConfig());
    const custom = {
      kind: 'binary' as const,
      operator: '*',
      left: { kind: 'variable' as const, name: 'Salary.Gross' },
      right: { kind: 'literal' as const, number: 0.08 },
    };
    expect(canRepresentEmployerPensionAstInGuided(guided)).toBe(true);
    expect(canRepresentEmployerPensionAstInGuided(custom)).toBe(false);
  });

  it('validates invalid rates, limits, and effective dates', () => {
    const cfg = defaultUaeEmployerPensionConfig();
    expect(validateUaeEmployerPensionConfig(cfg, '2025-01-01', '')).toHaveLength(0);
    expect(validateUaeEmployerPensionConfig(cfg, '', '')).toContain(
      'Effective From date is required.',
    );
    expect(validateUaeEmployerPensionConfig(cfg, '2025-06-01', '2025-01-01')).toContain(
      'Effective To date cannot be earlier than Effective From date.',
    );
    expect(
      validateUaeEmployerPensionConfig({ ...cfg, employerRate: 150 }, '2025-01-01', ''),
    ).toContain('Employer Contribution Rate must be between 0% and 100%.');
    expect(
      validateUaeEmployerPensionConfig(
        { ...cfg, minContributionSalary: 80000, maxContributionSalary: 70000 },
        '2025-01-01',
        '',
      ),
    ).toContain('Minimum Contribution Salary cannot exceed Maximum Contribution Salary.');
  });

  it('keeps Employer Pension, GPSSA, and EOSB rule matchers strictly isolated', () => {
    expect(isUaeEmployerPensionRule('UAE-EMPLOYER-PENSION', 'EMPLOYER_PENSION')).toBe(true);
    expect(isGpssaRuleType('EMPLOYER_PENSION', 'UAE-EMPLOYER-PENSION')).toBe(false);
    expect(isUaeEosbRule('UAE-EMPLOYER-PENSION', 'EMPLOYER_PENSION')).toBe(false);

    const explanation = buildEmployerPensionPlainExplanation(defaultUaeEmployerPensionConfig());
    expect(explanation).toContain('Employer Liability');
    expect(explanation).toContain('AED 0.00');
  });
});
