import { describe, expect, it } from 'vitest';
import {
  computeGpssaPreview,
  createDefaultUaeGpssaConfig,
  parseUaeGpssaRatesJson,
  serializeUaeGpssaRatesJson,
} from '../utils/uaeGpssaConfig';

describe('UAE GPSSA Old/New scheme configuration', () => {
  it('computes exact AED 80,000 validation results for Old (7/1999) and New (57/2023) schemes', () => {
    const cfg = createDefaultUaeGpssaConfig();

    const oldRes = computeGpssaPreview(cfg.schemes.OLD_LAW_7_1999, 80000);
    expect(oldRes.contributionSalary).toBe(50000);
    expect(oldRes.employeeContribution).toBe(2500);
    expect(oldRes.employerContribution).toBe(6250);
    expect(oldRes.governmentSupport).toBe(1250);

    const newRes = computeGpssaPreview(cfg.schemes.NEW_LAW_57_2023, 80000);
    expect(newRes.contributionSalary).toBe(70000);
    expect(newRes.employeeContribution).toBe(7700);
    expect(newRes.employerContribution).toBe(10500);
    expect(newRes.governmentSupport).toBe(0);

    // New scheme below AED 20,000 qualifies for 2.5% government support
    const newLowRes = computeGpssaPreview(cfg.schemes.NEW_LAW_57_2023, 18000);
    expect(newLowRes.contributionSalary).toBe(18000);
    expect(newLowRes.employeeContribution).toBe(1980);
    expect(newLowRes.employerContribution).toBe(2700);
    expect(newLowRes.governmentSupport).toBe(450);
  });

  it('round-trips edited Old/New scheme rates, limits, dates, and verification via RatesJson', () => {
    const cfg = createDefaultUaeGpssaConfig();
    cfg.activeScheme = 'OLD_LAW_7_1999';
    cfg.verified = true;
    cfg.verificationDate = '2026-11-24';
    cfg.schemes.OLD_LAW_7_1999.minContributionSalary = 2500;
    cfg.schemes.OLD_LAW_7_1999.maxContributionSalary = 55000;
    cfg.schemes.NEW_LAW_57_2023.governmentSupportMaxSalary = 25000;

    const json = serializeUaeGpssaRatesJson(cfg);
    const parsed = parseUaeGpssaRatesJson(json);

    expect(parsed.activeScheme).toBe('OLD_LAW_7_1999');
    expect(parsed.verified).toBe(true);
    expect(parsed.verificationDate).toBe('2026-11-24');
    expect(parsed.schemes.OLD_LAW_7_1999.minContributionSalary).toBe(2500);
    expect(parsed.schemes.OLD_LAW_7_1999.maxContributionSalary).toBe(55000);
    expect(parsed.schemes.NEW_LAW_57_2023.governmentSupportMaxSalary).toBe(25000);
  });

  it('round-trips pensionable wage component mappings and floor/ceiling toggles', () => {
    const cfg = createDefaultUaeGpssaConfig();
    cfg.pensionableComponents = ['BASIC', 'HOUSING', 'COL'];
    cfg.schemes.NEW_LAW_57_2023.applyFloor = false;
    cfg.schemes.NEW_LAW_57_2023.applyCeiling = false;

    const json = serializeUaeGpssaRatesJson(cfg);
    const parsed = parseUaeGpssaRatesJson(json);

    expect(parsed.pensionableComponents).toEqual(['BASIC', 'HOUSING', 'COL']);
    expect(parsed.schemes.NEW_LAW_57_2023.applyFloor).toBe(false);
    expect(parsed.schemes.NEW_LAW_57_2023.applyCeiling).toBe(false);
  });
});
