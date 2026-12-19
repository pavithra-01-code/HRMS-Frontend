import { describe, expect, it } from 'vitest';
import {
  buildStatutoryCatalogueCsv,
  buildStatutoryCatalogueRows,
  defaultFormulaCodeForStatutoryKind,
  detectStatutoryRuleKind,
  filterAndSortStatutoryRows,
} from '../utils/statutoryCatalogueHelpers';

describe('statutoryCatalogueHelpers (Statutory Formula Catalogue Table)', () => {
  it('detects canonical UAE statutory rule kinds and default formula codes', () => {
    expect(detectStatutoryRuleKind('UAE-EOSB', 'EOSB_GRATUITY')).toBe('eosb');
    expect(detectStatutoryRuleKind('UAE-GPSSA', 'GPSSA')).toBe('gpssa');
    expect(detectStatutoryRuleKind('UAE-EMPLOYER-PENSION', 'EMPLOYER_PENSION')).toBe(
      'employer_pension',
    );
    expect(detectStatutoryRuleKind('UAE-CUSTOM-LEVY', 'Levy')).toBe('custom');

    expect(defaultFormulaCodeForStatutoryKind('eosb', 'UAE-EOSB')).toBe('UAE_EOSB_GRATUITY');
    expect(defaultFormulaCodeForStatutoryKind('gpssa', 'UAE-GPSSA')).toBe('UAE_GPSSA_EMPLOYEE');
    expect(defaultFormulaCodeForStatutoryKind('employer_pension', 'UAE-EMPLOYER-PENSION')).toBe(
      'UAE_EMPLOYER_PENSION',
    );
  });

  it('builds core UAE statutory rows even when unseeded and preserves canonical order', () => {
    const rows = buildStatutoryCatalogueRows([], [], 'AE');
    expect(rows.map((r) => r.kind)).toEqual(['gpssa', 'employer_pension', 'eosb']);
    expect(rows.map((r) => r.formulaCode)).toEqual([
      'UAE_GPSSA_EMPLOYEE',
      'UAE_EMPLOYER_PENSION',
      'UAE_EOSB_GRATUITY',
    ]);
  });

  it('filters, sorts, and exports CSV cleanly', () => {
    const rows = buildStatutoryCatalogueRows([], [], 'AE');
    const filtered = filterAndSortStatutoryRows(rows, {
      search: 'gratuity',
      category: 'all',
      status: 'all',
      sortField: 'name',
      sortDir: 'asc',
    });
    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.kind).toBe('eosb');

    const csv = buildStatutoryCatalogueCsv(rows);
    expect(csv).toContain('UAE_EOSB_GRATUITY');
    expect(csv).toContain('UAE_GPSSA_EMPLOYEE');
  });
});
