import { describe, expect, it } from 'vitest';

import type { AttritionRisk, ScenarioInputs } from '../types/analytics.types';

import {
  addMonths,
  countByRisk,
  flightRiskByDepartment,
  projectDepartments,
  projectForecast,
  riskLevel,
  sameInputs,
  summariseForecast,
} from './forecast';

const start = { month: '2026-10', headcount: 100, monthlyCost: 1_000_000 };
const flat: ScenarioInputs = {
  hiresPerQuarter: 0,
  incrementPct: 0,
  attritionPct: 0,
  benefitsUpliftPct: 0,
};

describe('addMonths', () => {
  it('rolls over year boundaries in both directions', () => {
    expect(addMonths('2026-11', 2)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2026-10', 12)).toBe('2027-10');
  });
});

describe('projectForecast', () => {
  it('stays flat when nothing changes', () => {
    const projection = projectForecast(start, flat);
    expect(projection).toHaveLength(12);
    expect(projection[0]?.month).toBe('2026-11');
    expect(projection.at(-1)?.month).toBe('2027-10');
    const summary = summariseForecast(start, projection);
    expect(summary).toEqual({
      endHeadcount: 100,
      hires: 0,
      leavers: 0,
      annualCost: 12_000_000,
      runRate: 12_000_000,
      costChangePct: 0,
    });
  });

  it('spreads quarterly hiring evenly across the months', () => {
    const projection = projectForecast(start, { ...flat, hiresPerQuarter: 3 });
    expect(projection[0]?.headcount).toBe(101);
    const summary = summariseForecast(start, projection);
    expect(summary.endHeadcount).toBe(112);
    expect(summary.hires).toBe(12);
  });

  it('removes people at the monthly share of annual attrition', () => {
    const summary = summariseForecast(start, projectForecast(start, { ...flat, attritionPct: 12 }));
    // 100 × 0.99^12 ≈ 88.6
    expect(summary.endHeadcount).toBe(89);
    expect(summary.leavers).toBe(11);
  });

  it('applies the increment once, from the appraisal month', () => {
    const projection = projectForecast(start, { ...flat, incrementPct: 10 });
    expect(projection[4]).toMatchObject({ month: '2027-03', monthlyCost: 1_000_000 });
    expect(projection[5]?.month).toBe('2027-04');
    expect(projection[5]?.monthlyCost).toBeCloseTo(1_100_000);
    expect(projection.at(-1)?.monthlyCost).toBeCloseTo(1_100_000);
    const summary = summariseForecast(start, projection);
    expect(summary.annualCost).toBe(12_700_000);
    expect(summary.costChangePct).toBe(5.8);
  });

  it('compounds the benefits uplift over the year', () => {
    const projection = projectForecast(start, { ...flat, benefitsUpliftPct: 12 });
    expect(projection.at(-1)?.monthlyCost).toBeCloseTo(1_120_000);
    expect(projection[0]?.monthlyCost).toBeGreaterThan(1_000_000);
  });

  it('never projects a negative headcount and copes with nobody on payroll', () => {
    const empty = { ...start, headcount: 0, monthlyCost: 0 };
    const summary = summariseForecast(empty, projectForecast(empty, { ...flat, attritionPct: 40 }));
    expect(summary.endHeadcount).toBe(0);
    expect(summary.costChangePct).toBe(0);
  });
});

describe('projectDepartments', () => {
  it('shares planned hiring by headcount', () => {
    const rows = projectDepartments(
      [
        { id: 'a', name: 'Engineering', headcount: 60, monthlyCost: 600_000 },
        { id: 'b', name: 'Sales', headcount: 40, monthlyCost: 400_000 },
      ],
      '2026-10',
      { ...flat, hiresPerQuarter: 10 },
    );
    expect(rows.map((row) => row.endHeadcount)).toEqual([84, 56]);
    expect(rows[0]?.runRate).toBe(7_200_000);
    expect(rows[0]?.costChangePct).toBeGreaterThan(0);
  });
});

const risk = (department: string, score: number): AttritionRisk => ({
  id: `${department}-${score}`,
  employee: { id: 'e', code: 'EMP-1', fullName: 'Kavya Rao' },
  designation: 'Engineer',
  departmentId: department,
  department,
  tenureYears: 2,
  score,
  drivers: [],
});

describe('attrition risk', () => {
  it('maps scores to levels at the thresholds', () => {
    expect(riskLevel(70)).toBe('HIGH');
    expect(riskLevel(69)).toBe('MEDIUM');
    expect(riskLevel(40)).toBe('MEDIUM');
    expect(riskLevel(39)).toBe('LOW');
  });

  it('counts flight risk per department, most exposed first', () => {
    const risks = [
      risk('Sales', 80),
      risk('Sales', 50),
      risk('Finance', 20),
      risk('Product', 75),
      risk('Product', 90),
    ];
    expect(flightRiskByDepartment(risks)).toEqual([
      { department: 'Product', HIGH: 2, MEDIUM: 0, LOW: 0 },
      { department: 'Sales', HIGH: 1, MEDIUM: 1, LOW: 0 },
      { department: 'Finance', HIGH: 0, MEDIUM: 0, LOW: 1 },
    ]);
    expect(countByRisk(risks)).toEqual({ HIGH: 3, MEDIUM: 1, LOW: 1 });
  });
});

describe('sameInputs', () => {
  it('compares every assumption', () => {
    expect(sameInputs(flat, { ...flat })).toBe(true);
    expect(sameInputs(flat, { ...flat, benefitsUpliftPct: 1 })).toBe(false);
  });
});
