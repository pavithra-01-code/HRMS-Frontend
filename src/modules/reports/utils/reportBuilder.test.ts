import { describe, expect, it } from 'vitest';

import type { BuilderConfig, ReportField, ReportFilter, ReportRow } from '../types/reports.types';

import {
  applyFilters,
  buildReport,
  isCompleteFilter,
  matchesFilter,
  moveItem,
  operatorsFor,
  reportFileName,
  sortableColumns,
  toggleColumn,
} from './reportBuilder';

const fields: ReportField[] = [
  { key: 'name', label: 'Name', type: 'TEXT' },
  { key: 'department', label: 'Department', type: 'ENUM', options: ['Engineering', 'Sales'] },
  { key: 'joined', label: 'Joined', type: 'DATE' },
  { key: 'ctc', label: 'CTC', type: 'NUMBER' },
  { key: 'hours', label: 'Hours', type: 'NUMBER', aggregate: 'AVG' },
];

const rows: ReportRow[] = [
  {
    name: 'Kavya Rao',
    department: 'Engineering',
    joined: '2023-04-10',
    ctc: 1_800_000,
    hours: 8.5,
  },
  { name: 'Arjun Shah', department: 'Sales', joined: '2025-01-06', ctc: 900_000, hours: 9 },
  {
    name: 'Meera Nair',
    department: 'Engineering',
    joined: '2026-07-01',
    ctc: 2_400_000,
    hours: 7.5,
  },
];

const filter = (overrides: Partial<ReportFilter>): ReportFilter => ({
  id: 'f',
  field: 'name',
  operator: 'CONTAINS',
  value: '',
  ...overrides,
});

describe('operators', () => {
  it('offers only the operators that fit the field type', () => {
    expect(operatorsFor('NUMBER')).toEqual(['EQUALS', 'GT', 'LT']);
    expect(operatorsFor('ENUM')).toEqual(['IS', 'IS_NOT']);
    expect(operatorsFor('DATE')).toEqual(['ON', 'BEFORE', 'AFTER']);
  });
});

describe('filter evaluation', () => {
  it('ignores incomplete or mismatched filters', () => {
    expect(isCompleteFilter(filter({ value: '  ' }), fields)).toBe(false);
    expect(
      isCompleteFilter(filter({ field: 'ctc', operator: 'CONTAINS', value: '9' }), fields),
    ).toBe(false);
    expect(isCompleteFilter(filter({ field: 'ctc', operator: 'GT', value: 'lots' }), fields)).toBe(
      false,
    );
    expect(isCompleteFilter(filter({ field: 'unknown', value: 'x' }), fields)).toBe(false);
    expect(applyFilters(rows, [filter({ value: '' })], fields)).toHaveLength(3);
  });

  it('matches text case-insensitively', () => {
    const row = rows[0] as ReportRow;
    expect(matchesFilter(row, filter({ value: 'KAVYA' }))).toBe(true);
    expect(
      matchesFilter(row, filter({ field: 'department', operator: 'IS', value: 'engineering' })),
    ).toBe(true);
    expect(
      matchesFilter(row, filter({ field: 'department', operator: 'IS_NOT', value: 'Sales' })),
    ).toBe(true);
  });

  it('compares numbers and dates', () => {
    const above = applyFilters(
      rows,
      [filter({ field: 'ctc', operator: 'GT', value: '1000000' })],
      fields,
    );
    expect(above.map((row) => row.name)).toEqual(['Kavya Rao', 'Meera Nair']);
    const before = applyFilters(
      rows,
      [filter({ field: 'joined', operator: 'BEFORE', value: '2025-01-06' })],
      fields,
    );
    expect(before.map((row) => row.name)).toEqual(['Kavya Rao']);
    expect(
      applyFilters(
        rows,
        [filter({ field: 'joined', operator: 'ON', value: '2025-01-06' })],
        fields,
      ),
    ).toHaveLength(1);
  });

  it('requires every filter to match', () => {
    const matched = applyFilters(
      rows,
      [
        filter({ id: 'a', field: 'department', operator: 'IS', value: 'Engineering' }),
        filter({ id: 'b', field: 'ctc', operator: 'LT', value: '2000000' }),
      ],
      fields,
    );
    expect(matched.map((row) => row.name)).toEqual(['Kavya Rao']);
  });

  it('treats a missing value as matching only "is not"', () => {
    expect(matchesFilter({ name: '' }, filter({ operator: 'IS_NOT', value: 'x' }))).toBe(true);
    expect(matchesFilter({}, filter({ operator: 'CONTAINS', value: 'x' }))).toBe(false);
  });
});

describe('column ordering', () => {
  it('moves a column one place and stays put at the ends', () => {
    expect(moveItem(['a', 'b', 'c'], 2, -1)).toEqual(['a', 'c', 'b']);
    expect(moveItem(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
    expect(moveItem(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c']);
    expect(moveItem(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'b', 'c']);
  });

  it('adds ticked columns at the end and removes unticked ones', () => {
    expect(toggleColumn(['a', 'b'], 'c', true)).toEqual(['a', 'b', 'c']);
    expect(toggleColumn(['a', 'b'], 'a', true)).toEqual(['a', 'b']);
    expect(toggleColumn(['a', 'b', 'c'], 'b', false)).toEqual(['a', 'c']);
  });
});

describe('reportFileName', () => {
  it('slugs the name and never returns an empty name', () => {
    expect(reportFileName('Sales – Q3 joiners')).toBe('sales-q3-joiners');
    expect(reportFileName('  ***  ')).toBe('report');
  });
});

describe('buildReport', () => {
  const config: BuilderConfig = {
    source: 'EMPLOYEES',
    columns: ['ctc', 'name'],
    filters: [],
  };

  it('projects the chosen columns in order and sorts', () => {
    const report = buildReport(
      rows,
      { ...config, sort: { field: 'ctc', direction: 'DESC' } },
      fields,
    );
    expect(report.columns.map((column) => column.key)).toEqual(['ctc', 'name']);
    expect(report.rows[0]).toEqual({ ctc: 2_400_000, name: 'Meera Nair' });
    expect(report.rows.map((row) => row.name)).toEqual(['Meera Nair', 'Kavya Rao', 'Arjun Shah']);
  });

  it('groups with a record count and summarises numbers', () => {
    const report = buildReport(
      rows,
      {
        ...config,
        columns: ['name', 'ctc', 'hours'],
        groupBy: 'department',
        sort: { field: 'records', direction: 'DESC' },
      },
      fields,
    );
    expect(report.columns.map((column) => column.label)).toEqual([
      'Department',
      'Records',
      'Total ctc',
      'Avg hours',
    ]);
    expect(report.rows).toEqual([
      { department: 'Engineering', records: 2, ctc: 4_200_000, hours: 8 },
      { department: 'Sales', records: 1, ctc: 900_000, hours: 9 },
    ]);
  });

  it('ignores a sort on a column the report does not show', () => {
    const report = buildReport(
      rows,
      { ...config, sort: { field: 'joined', direction: 'ASC' } },
      fields,
    );
    expect(report.rows.map((row) => row.name)).toEqual(['Kavya Rao', 'Arjun Shah', 'Meera Nair']);
    expect(sortableColumns({ ...config, groupBy: 'department' }, fields).map((c) => c.key)).toEqual(
      ['department', 'records', 'ctc'],
    );
  });
});
