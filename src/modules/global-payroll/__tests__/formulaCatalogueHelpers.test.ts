import { describe, expect, it } from 'vitest';

import type {
  GlobalPayrollComponentListItem,
  GlobalPayrollFormulaListItem,
} from '@/services/hrms/globalPayroll';

import {
  buildCatalogueCsv,
  buildFormulaCatalogueRows,
  checkDuplicateRuleMapping,
  computeCatalogueStats,
  filterAndSortCatalogueRows,
} from '../utils/formulaCatalogueHelpers';

const sampleComponents: GlobalPayrollComponentListItem[] = [
  {
    id: 'c-fine',
    code: 'FINE',
    name: 'Disciplinary Fine',
    category: 'Deduction',
    status: 'Active',
    currentVersionLabel: 'v0.1',
    calculationType: 'Formula',
    formulaReference: 'UAE_FINE',
    countryCodes: ['AE'],
  },
  {
    id: 'c-dr',
    code: 'DAMAGE_RECOVERY',
    name: 'Damage Recovery',
    category: 'Deduction',
    status: 'Active',
    currentVersionLabel: 'v0.1',
    calculationType: 'Formula',
    formulaReference: 'UAE_DAMAGE_RECOVERY',
    countryCodes: ['AE'],
  },
  {
    id: 'c-loan',
    code: 'LOAN_EMI',
    name: 'Loan EMI',
    category: 'Deduction',
    status: 'Draft',
    currentVersionLabel: 'v0.1',
    calculationType: 'Formula',
    formulaReference: 'UAE_LOAN_EMI',
    countryCodes: ['AE'],
  },
];

const sampleFormulas: GlobalPayrollFormulaListItem[] = [
  {
    id: 'f-dr',
    code: 'UAE_DAMAGE_RECOVERY',
    name: 'Damage Recovery',
    formulaType: 'Formula',
    mappedComponentCode: 'DAMAGE_RECOVERY',
    status: 'Published',
    countryCode: 'AE',
    currencyCode: 'AED',
    versionLabel: 'v0.1',
    createdDate: '2026-01-01T00:00:00Z',
  },
  {
    id: 'f-fine',
    code: 'UAE_FINE',
    name: 'Disciplinary Fine',
    formulaType: 'Formula',
    mappedComponentCode: 'FINE',
    status: 'Published',
    countryCode: 'AE',
    currencyCode: 'AED',
    versionLabel: 'v0.1',
    createdDate: '2026-01-01T00:00:00Z',
  },
  {
    id: 'f-loan',
    code: 'UAE_LOAN_EMI',
    name: 'Loan EMI',
    formulaType: 'Formula',
    mappedComponentCode: 'LOAN_EMI',
    status: 'Draft',
    countryCode: 'AE',
    currencyCode: 'AED',
    versionLabel: 'v0.1',
    createdDate: '2026-01-01T00:00:00Z',
  },
];

describe('Global Payroll Formula Catalogue Helpers', () => {
  it('builds live rows with Damage Recovery pinned first and computes real KPI stats', () => {
    const rows = buildFormulaCatalogueRows(sampleComponents, sampleFormulas, 'AE');
    expect(rows).toHaveLength(3);
    expect(rows[0].componentCode).toBe('DAMAGE_RECOVERY');
    expect(rows[0].status).toBe('Active');
    expect(rows[0].category).toBe('Employee Deductions');

    const stats = computeCatalogueStats(rows);
    expect(stats).toEqual({ total: 3, published: 2, draft: 1 });
  });

  it('filters by search, category, status and sorts accurately', () => {
    const rows = buildFormulaCatalogueRows(sampleComponents, sampleFormulas, 'AE');

    const draftOnly = filterAndSortCatalogueRows(rows, {
      search: '',
      category: 'Employee Deductions',
      status: 'draft',
      sortField: 'name',
      sortDir: 'asc',
    });
    expect(draftOnly).toHaveLength(1);
    expect(draftOnly[0].formulaCode).toBe('UAE_LOAN_EMI');

    const searchFine = filterAndSortCatalogueRows(rows, {
      search: 'fine',
      category: 'all',
      status: 'all',
      sortField: 'name',
      sortDir: 'asc',
    });
    expect(searchFine).toHaveLength(1);
    expect(searchFine[0].componentCode).toBe('FINE');
  });

  it('prevents duplicate formula codes and duplicate published component mappings', () => {
    const dupCode = checkDuplicateRuleMapping({
      formulaCode: 'UAE_DAMAGE_RECOVERY',
      componentCode: 'CUSTOM_NEW',
      formulas: sampleFormulas,
    });
    expect(dupCode.duplicateFormulaCode).toContain('UAE_DAMAGE_RECOVERY');
    expect(dupCode.duplicatePublishedMapping).toBeNull();

    const dupMapping = checkDuplicateRuleMapping({
      formulaCode: 'UAE_DAMAGE_RECOVERY_V2',
      componentCode: 'DAMAGE_RECOVERY',
      formulas: sampleFormulas,
    });
    expect(dupMapping.duplicateFormulaCode).toBeNull();
    expect(dupMapping.duplicatePublishedMapping).toContain('DAMAGE_RECOVERY');

    // Editing the existing formula itself must NOT trigger a self-duplicate error
    const selfEdit = checkDuplicateRuleMapping({
      formulaCode: 'UAE_DAMAGE_RECOVERY',
      componentCode: 'DAMAGE_RECOVERY',
      editingFormulaId: 'f-dr',
      formulas: sampleFormulas,
    });
    expect(selfEdit.duplicateFormulaCode).toBeNull();
    expect(selfEdit.duplicatePublishedMapping).toBeNull();
  });

  it('exports filtered catalogue rows to CSV', () => {
    const rows = buildFormulaCatalogueRows(sampleComponents, sampleFormulas, 'AE');
    const csv = buildCatalogueCsv(rows);
    expect(csv).toContain('Formula / Component,Component Code,Category');
    expect(csv).toContain('Damage Recovery,DAMAGE_RECOVERY,Employee Deductions');
  });
});
