import { describe, expect, it } from 'vitest';

import {
  CONFIGURATION_SCREENS,
  SETUP_SCREENS,
} from '@/services/hrms/globalTaxWorkspace';

import { SCREEN_FIELDS, defaultPayload } from '../components/global-tax/taxWorkspaceScreenSchemas';

describe('tax workspace screen schemas', () => {
  it('defines fields for all configuration and setup screens except audit/version', () => {
    const skip = new Set(['AuditTrail', 'VersionAudit']);
    for (const screen of [...CONFIGURATION_SCREENS, ...SETUP_SCREENS]) {
      if (skip.has(screen.key)) continue;
      expect(SCREEN_FIELDS[screen.key]?.length ?? 0).toBeGreaterThan(0);
    }
  });

  it('default payload includes required mapping keys', () => {
    const payload = defaultPayload('TaxMapping');
    expect(payload).toHaveProperty('payrollComponentCode');
    expect(payload).toHaveProperty('taxCategory');
    expect(payload).toHaveProperty('taxTreatment');
  });

  it('applicability distinguishes tax residency field', () => {
    const keys = (SCREEN_FIELDS.Applicability ?? []).map((f) => f.key);
    expect(keys).toContain('taxResidency');
    expect(keys).toContain('employeeCategory');
  });
});
