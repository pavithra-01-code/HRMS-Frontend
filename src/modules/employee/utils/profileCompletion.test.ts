import { describe, expect, it } from 'vitest';

import type { Employee } from '../types/employee.types';

import {
  PROFILE_FILE_CATEGORIES,
  profileCompletion,
  profileCompletionReport,
} from './profileCompletion';

const rules = { isEnabled: () => true, customFields: [] as { key: string }[] };

function employee(overrides: Partial<Employee> = {}): Employee {
  return {
    id: 'emp-1',
    code: 'EMP-1001',
    firstName: 'Neha',
    lastName: 'Kapoor',
    fullName: 'Neha Kapoor',
    workEmail: 'neha@demo.com',
    phone: '+91 9000000000',
    personalEmail: 'neha@mail.com',
    departmentId: 'dep-1',
    departmentName: 'Engineering',
    designation: 'Engineer',
    employmentType: 'FULL_TIME',
    workMode: 'ONSITE',
    status: 'ACTIVE',
    dateOfJoining: '2024-01-01',
    bloodGroup: 'O+',
    avatarUrl: '/a.png',
    customFields: {},
    ...overrides,
  };
}

describe('profileCompletion', () => {
  it('is 100 when every enabled profile field is filled', () => {
    expect(profileCompletion(employee(), rules)).toBe(100);
  });

  it('drops when a tracked field is empty', () => {
    const complete = profileCompletion(employee(), rules);
    const partial = profileCompletion(employee({ personalEmail: undefined }), rules);
    expect(partial).toBeLessThan(complete);
  });

  it('ignores a field the client has turned off', () => {
    const disabledEmail = {
      isEnabled: (field: string) => field !== 'personalEmail',
      customFields: [],
    };
    expect(profileCompletion(employee({ personalEmail: undefined }), disabledEmail)).toBe(100);
  });

  it('counts a custom field from the value stored on the employee', () => {
    const withUniform = {
      isEnabled: () => true,
      customFields: [{ key: 'uniformSize' }],
    };
    const missing = profileCompletion(employee(), withUniform);
    const filled = profileCompletion(
      employee({ customFields: { uniformSize: 'M' } }),
      withUniform,
    );
    expect(filled).toBeGreaterThan(missing);
  });

  it('includes identity, contract and letter files when the library is loaded', () => {
    const profileOnly = profileCompletion(employee(), rules);
    const withoutFiles = profileCompletion(employee(), rules, new Set());
    const withFiles = profileCompletion(employee(), rules, new Set(PROFILE_FILE_CATEGORIES));

    expect(withoutFiles).toBeLessThan(profileOnly);
    expect(withFiles).toBe(100);
  });

  it('lists only the sections that still have an empty field', () => {
    const report = profileCompletionReport(
      employee({ personalEmail: undefined, phone: '  ' }),
      rules,
    );

    expect(report.incomplete).toEqual(['Contact information']);
    expect(report.percent).toBeLessThan(100);
  });

  it('names a custom field from its own label', () => {
    const report = profileCompletionReport(employee(), {
      isEnabled: () => true,
      customFields: [{ key: 'uniformSize', label: 'Uniform size', section: 'kit' }],
    });

    expect(report.incomplete).toEqual(['Uniform size']);
  });

  it('reports every empty section at 0%', () => {
    const blank = employee({
      firstName: '',
      lastName: '',
      workEmail: '',
      phone: '',
      personalEmail: undefined,
      departmentId: '',
      designation: '',
      employmentType: '' as Employee['employmentType'],
      workMode: undefined,
      dateOfJoining: '',
      bloodGroup: undefined,
      avatarUrl: undefined,
      salary: Number.NaN,
    });
    const report = profileCompletionReport(blank, rules, new Set());

    expect(report.percent).toBe(0);
    expect(report.incomplete).toEqual([
      'Basic information',
      'Job & department',
      'Employment information',
      'Profile photo',
      'Contact information',
      'Personal information',
      'Compensation',
      'Identity document',
      'Contract',
      'Letter',
    ]);
  });

  it('has nothing incomplete when the profile and files are filled', () => {
    const report = profileCompletionReport(employee(), rules, new Set(PROFILE_FILE_CATEGORIES));

    expect(report.percent).toBe(100);
    expect(report.incomplete).toEqual([]);
  });
});
