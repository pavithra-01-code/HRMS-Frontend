import { describe, expect, it } from 'vitest';

import { parseCsv } from '@/utils/csv/parseCsv';

import { autoMapColumns, importTemplateCsv, validateImportRows } from './importEmployees';

const DEPARTMENTS = [
  { value: 'dep-eng', label: 'Engineering' },
  { value: 'dep-sal', label: 'Sales' },
];

describe('employee import', () => {
  it('maps headers by label or key regardless of case and punctuation', () => {
    expect(autoMapColumns(['Work Email', 'first_name', 'LASTNAME', 'Notes'])).toEqual({
      workEmail: 0,
      firstName: 1,
      lastName: 2,
    });
  });

  it('accepts every row of the downloadable template', () => {
    const [headers = [], ...rows] = parseCsv(importTemplateCsv(new Date(2026, 9, 8)));
    const result = validateImportRows(rows, autoMapColumns(headers), DEPARTMENTS);

    expect(result.map((row) => row.errors)).toEqual([[], []]);
    expect(result[0]?.employee).toMatchObject({
      departmentId: 'dep-eng',
      employmentType: 'FULL_TIME',
      status: 'PROBATION',
      phone: '+919876543210',
      dateOfJoining: '2026-10-22',
    });
  });

  it('reports unknown departments, bad values and duplicate emails per row', () => {
    const mapping = autoMapColumns([
      'First name',
      'Last name',
      'Work email',
      'Department',
      'Designation',
      'Employment type',
      'Date of joining',
    ]);
    const row = ['Riya', 'Das', 'riya@demo.com', 'Sales', 'Analyst', 'Intern', '05/01/2027'];
    const result = validateImportRows(
      [row, ['Riya', 'Das', 'riya@demo.com', 'Legal', 'Analyst', 'Freelance', 'soon']],
      mapping,
      DEPARTMENTS,
    );

    expect(result[0]?.employee?.dateOfJoining).toBe('2027-01-05');
    expect(result[1]?.line).toBe(3);
    expect(result[1]?.employee).toBeUndefined();
    expect(result[1]?.errors).toEqual(
      expect.arrayContaining([
        'Unknown department “Legal”',
        'Work email appears earlier in the file',
      ]),
    );
    expect(result[1]?.errors).toHaveLength(4);
  });
});
