import { describe, expect, it } from 'vitest';
import {
  buildEosbRuleSummary,
  buildUaeEosbFormulaAst,
  canRepresentEosbAstInGuided,
  computeServiceDurationFromDates,
  createDefaultEosbTiers,
  defaultUaeEosbConfig,
  formatEosbValidationMessage,
  isUaeEosbRule,
  parseUaeEosbConfig,
  serializeUaeEosbConfig,
} from '../utils/uaeEosbConfig';
import { collectVariables, createUaeEosbTemplate } from '../utils/formulaAst';

describe('UAE EOSB Guided Configuration & AST Utilities', () => {
  it('parses and serializes EOSB configuration while enforcing employer-liability classification', () => {
    const parsed = parseUaeEosbConfig(
      JSON.stringify({
        scheme: 'STANDARD_GRATUITY',
        calculationMethod: 'UAE_LABOUR_LAW_STANDARD',
        serviceBasis: 'CompletedYears',
        eligibleSalaryBase: 'Salary.Basic',
        minEligibleServiceYears: 1,
        serviceThresholdYears: 5,
        firstFiveYearsDaysPerYear: 21,
        additionalYearsDaysPerYear: 30,
        dayDivisor: 30,
        proratePartialYear: true,
        maxCapMonths: 24,
        maxCapAmount: 500000,
        excludeUnpaidAbsence: true,
      }),
    );

    expect(parsed.firstFiveYearsDaysPerYear).toBe(21);
    expect(parsed.additionalYearsDaysPerYear).toBe(30);
    expect(parsed.maxCapMonths).toBe(24);
    expect(parsed.maxCapAmount).toBe(500000);
    expect(parsed.employerOnly).toBe(true);
    expect(parsed.reducesNetPay).toBe(false);

    const { ratesJson, slabsJson } = serializeUaeEosbConfig(parsed);
    const roundTrip = parseUaeEosbConfig(ratesJson);
    expect(roundTrip.firstFiveYearsDaysPerYear).toBe(21);
    expect(roundTrip.maxCapAmount).toBe(500000);

    const slabs = JSON.parse(slabsJson) as Array<{ daysPerYear: number }>;
    expect(slabs).toHaveLength(3);
    expect(slabs[1]?.daysPerYear).toBe(21);
    expect(slabs[2]?.daysPerYear).toBe(30);
  });

  it('builds a valid config-driven AST using only supported UAE catalog variables', () => {
    const cfg = defaultUaeEosbConfig();
    const ast = buildUaeEosbFormulaAst(cfg);
    const vars = collectVariables(ast);

    expect(vars).toContain('Salary.Basic');
    expect(vars).toContain('Employee.EligibleServiceYears');
    expect(vars).toContain('Config.EOSB.MinEligibleServiceYears');
    expect(vars).toContain('Config.EOSB.ServiceThresholdYears');
    expect(vars).toContain('Config.EOSB.FirstPeriodDaysPerYear');
    expect(vars).toContain('Config.EOSB.SubsequentPeriodDaysPerYear');
    expect(vars).toContain('Config.EOSB.DayDivisor');
    expect(vars).toContain('Config.EOSB.MaxCapMonths');
    expect(vars).toContain('Config.EOSB.MaxCapAmount');
  });

  it('detects representable EOSB ASTs vs custom Advanced ASTs to prevent silent node loss', () => {
    const guidedAst = buildUaeEosbFormulaAst(defaultUaeEosbConfig());
    const seededAst = createUaeEosbTemplate();
    const customAst = {
      kind: 'binary' as const,
      operator: '*',
      left: { kind: 'variable' as const, name: 'Salary.Basic' },
      right: { kind: 'literal' as const, number: 0.15 },
    };

    expect(canRepresentEosbAstInGuided(guidedAst)).toBe(true);
    expect(canRepresentEosbAstInGuided(seededAst)).toBe(true);
    expect(canRepresentEosbAstInGuided(customAst)).toBe(false);
  });

  it('generates dynamic rule summary reflecting configured rates, cap, and proration', () => {
    const cfg = {
      ...defaultUaeEosbConfig(),
      firstFiveYearsDaysPerYear: 25,
      additionalYearsDaysPerYear: 35,
      proratePartialYear: false,
      maxCapMonths: 18,
    };
    const summary = buildEosbRuleSummary(cfg);
    expect(summary).toContain('25 days per year');
    expect(summary).toContain('35 days per year');
    expect(summary).toContain('completed years only');
    expect(summary).toContain('18 months');
    expect(summary).toContain('employer liability');
  });

  it('maps validation errors to clear administrator messages', () => {
    expect(formatEosbValidationMessage('Circular dependency detected').title).toContain(
      'circular dependency',
    );
    expect(formatEosbValidationMessage('Unknown variable: Salary.Fake').title).toContain(
      'not supported by the current UAE formula catalog',
    );
    expect(formatEosbValidationMessage('Invalid service years').title).toContain(
      'eligible service value is not valid',
    );
    expect(isUaeEosbRule('UAE-EOSB', 'EOSB_GRATUITY')).toBe(true);
    expect(isUaeEosbRule('UAE-GPSSA', 'GPSSA')).toBe(false);
  });

  it('round-trips dynamic multi-tier service brackets and computes joining-to-termination duration', () => {
    const cfg = defaultUaeEosbConfig();
    cfg.serviceTiers = [
      { id: 't1', fromYears: 0, toYears: 3, daysPerYear: 18, description: 'Years 1 to 3' },
      { id: 't2', fromYears: 3, toYears: 7, daysPerYear: 24, description: 'Years 4 to 7' },
      { id: 't3', fromYears: 7, toYears: null, daysPerYear: 32, description: 'Above 7 years' },
    ];
    const { ratesJson } = serializeUaeEosbConfig(cfg);
    const parsed = parseUaeEosbConfig(ratesJson);
    expect(parsed.serviceTiers).toHaveLength(3);
    expect(parsed.serviceTiers[1]?.daysPerYear).toBe(24);
    expect(parsed.serviceTiers[2]?.toYears).toBeNull();
    expect(createDefaultEosbTiers(5, 21, 30)).toHaveLength(2);

    const dur = computeServiceDurationFromDates('2020-01-15', '2026-07-15');
    expect(dur).not.toBeNull();
    expect(dur?.years).toBe(6);
    expect(dur?.months).toBe(6);
    expect(computeServiceDurationFromDates('2026-07-15', '2020-01-15')).toBeNull();
  });
});
