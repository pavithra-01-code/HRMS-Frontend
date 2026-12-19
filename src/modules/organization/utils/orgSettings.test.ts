import { describe, expect, it } from 'vitest';

import type { GradeBand, OrgDepartment } from '../types/orgSettings.types';

import {
  bandFor,
  bandSpread,
  departmentPath,
  fiscalYearRange,
  parseList,
  sortAsTree,
  wouldCreateCycle,
} from './orgSettings';

const department = (id: string, name: string, parentId?: string): OrgDepartment => ({
  id,
  name,
  code: id.toUpperCase(),
  icon: 'building',
  parentId,
  headcount: 0,
  costCentre: 'CC-1000',
  status: 'ACTIVE',
});

const departments = [
  department('eng', 'Engineering'),
  department('plat', 'Platform', 'eng'),
  department('sre', 'SRE', 'plat'),
  department('fin', 'Finance'),
];

const band = (code: string, level: number, minCtc: number, maxCtc: number): GradeBand => ({
  id: code,
  code,
  name: code,
  level,
  designations: [],
  minCtc,
  maxCtc,
  headcount: 0,
});

describe('department hierarchy', () => {
  it('detects parent choices that would create a loop', () => {
    expect(wouldCreateCycle(departments, 'eng', 'sre')).toBe(true);
    expect(wouldCreateCycle(departments, 'eng', 'eng')).toBe(true);
    expect(wouldCreateCycle(departments, 'sre', 'fin')).toBe(false);
    expect(wouldCreateCycle(departments, undefined, 'eng')).toBe(false);
  });

  it('builds the breadcrumb path', () => {
    expect(departmentPath(departments, 'sre')).toBe('Engineering › Platform › SRE');
    expect(departmentPath(departments, 'missing')).toBe('');
  });

  it('orders parents before their children', () => {
    expect(sortAsTree(departments).map((item) => item.id)).toEqual(['eng', 'plat', 'sre', 'fin']);
  });
});

describe('grade bands', () => {
  const grades = [band('G2', 2, 500_000, 900_000), band('G1', 1, 300_000, 500_000)];

  it('measures the spread of a band', () => {
    expect(bandSpread(band('G1', 1, 300_000, 500_000))).toBe(67);
    expect(bandSpread(band('G0', 0, 0, 100))).toBe(0);
  });

  it('finds the most junior band containing a CTC', () => {
    expect(bandFor(grades, 500_000)?.code).toBe('G1');
    expect(bandFor(grades, 600_000)?.code).toBe('G2');
    expect(bandFor(grades, 2_000_000)).toBeUndefined();
  });

  it('finds the fiscal year containing a date', () => {
    const april = fiscalYearRange(4, new Date(2026, 9, 8));
    expect(april.label).toBe('FY 2026–27');
    expect(april.start).toEqual(new Date(2026, 3, 1));
    expect(april.end).toEqual(new Date(2027, 2, 31));
    expect(fiscalYearRange(4, new Date(2026, 1, 10)).label).toBe('FY 2025–26');
    const calendar = fiscalYearRange(1, new Date(2026, 9, 8));
    expect(calendar.label).toBe('FY 2026');
    expect(calendar.end).toEqual(new Date(2026, 11, 31));
  });

  it('parses a comma-separated designation list', () => {
    expect(parseList(' Engineer, Senior Engineer ,engineer,, Lead\nArchitect')).toEqual([
      'Engineer',
      'Senior Engineer',
      'Lead',
      'Architect',
    ]);
  });
});
