import { describe, expect, it } from 'vitest';

import type {
  GlobalPayrollComponentListItem,
  GlobalPayrollFormulaListItem,
} from '@/services/hrms/globalPayroll';

import { buildFormulaCatalogueRows } from '../utils/formulaCatalogueHelpers';

function comp(code: string, name: string, category: string): GlobalPayrollComponentListItem {
  return {
    id: `id-${code}`,
    code,
    name,
    category,
    status: 'Active',
    formulaReference: null,
    calculationType: 'Formula',
    currentVersionLabel: 'v1.0',
  } as unknown as GlobalPayrollComponentListItem;
}

describe('Country-scoped earnings categorisation (India BASIC regression)', () => {
  it('keeps India BASIC under the Earnings category (not Fixed Earnings)', () => {
    const rows = buildFormulaCatalogueRows(
      [comp('BASIC', 'Basic Salary', 'Earnings'), comp('HRA', 'House Rent Allowance', 'Earnings')],
      [] as GlobalPayrollFormulaListItem[],
      'IN',
    );
    const basic = rows.find((r) => r.componentCode === 'BASIC');
    expect(basic?.category).toBe('Earnings');
    expect(rows.filter((r) => r.category === 'Earnings').map((r) => r.componentCode)).toEqual(
      expect.arrayContaining(['BASIC', 'HRA']),
    );
    expect(basic?.formulaCode).not.toBe('UAE_BASIC_PCT');
  });

  it('still classifies UAE BASIC as Fixed Earnings', () => {
    const rows = buildFormulaCatalogueRows(
      [comp('BASIC', 'Basic Salary', 'Earnings')],
      [] as GlobalPayrollFormulaListItem[],
      'AE',
    );
    const basic = rows.find((r) => r.componentCode === 'BASIC');
    expect(basic?.category).toBe('Fixed Earnings');
    expect(basic?.formulaCode).toBe('UAE_BASIC_PCT');
  });
});
