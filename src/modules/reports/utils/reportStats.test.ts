import { describe, expect, it } from 'vitest';

import type { Filing, HeadcountMonth } from '../types/reports.types';

import {
  annualisedAttrition,
  byFilingUrgency,
  filingState,
  inFilingView,
  netChange,
} from './reportStats';

const TODAY = new Date(2026, 9, 8);

const filing = (overrides: Partial<Filing>): Filing => ({
  id: 'f',
  type: 'PF_ECR',
  period: 'September 2026',
  dueDate: '2026-10-15',
  ...overrides,
});

describe('filingState', () => {
  it('classifies by due date until filed', () => {
    expect(filingState(filing({ dueDate: '2026-10-07' }), TODAY)).toBe('OVERDUE');
    expect(filingState(filing({ dueDate: '2026-10-15' }), TODAY)).toBe('DUE_SOON');
    expect(filingState(filing({ dueDate: '2026-10-31' }), TODAY)).toBe('UPCOMING');
    expect(filingState(filing({ dueDate: '2026-10-07', filedOn: '2026-10-06' }), TODAY)).toBe(
      'FILED',
    );
  });

  it('filters open and filed views', () => {
    expect(inFilingView(filing({}), 'OPEN')).toBe(true);
    expect(inFilingView(filing({ filedOn: '2026-10-01' }), 'OPEN')).toBe(false);
    expect(inFilingView(filing({ filedOn: '2026-10-01' }), 'FILED')).toBe(true);
    expect(inFilingView(filing({}), 'ALL')).toBe(true);
  });

  it('puts open filings first, soonest due', () => {
    const later = filing({ id: 'later', dueDate: '2026-10-31' });
    const sooner = filing({ id: 'sooner', dueDate: '2026-10-15' });
    const filed = filing({ id: 'filed', dueDate: '2026-09-15', filedOn: '2026-09-12' });
    expect([filed, later, sooner].sort(byFilingUrgency).map((item) => item.id)).toEqual([
      'sooner',
      'later',
      'filed',
    ]);
  });
});

describe('workforce trend', () => {
  const trend: HeadcountMonth[] = [
    { month: '2026-08', headcount: 100, joiners: 5, leavers: 1 },
    { month: '2026-09', headcount: 102, joiners: 4, leavers: 2 },
    { month: '2026-10', headcount: 98, joiners: 0, leavers: 4 },
  ];

  it('annualises attrition over the months covered', () => {
    expect(annualisedAttrition(trend)).toBe(28);
    expect(annualisedAttrition([])).toBe(0);
  });

  it('measures net change from the opening headcount', () => {
    expect(netChange(trend)).toBe(2);
  });
});
