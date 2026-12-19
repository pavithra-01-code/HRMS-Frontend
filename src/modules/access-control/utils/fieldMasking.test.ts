import { describe, expect, it } from 'vitest';

import type { SensitiveField } from '../types/fieldSecurity.types';

import {
  accessFor,
  canSeeInFull,
  changedCells,
  changedRules,
  maskMiddle,
  maskValue,
  renderForAccess,
} from './fieldMasking';

const field = (overrides: Partial<SensitiveField> = {}): SensitiveField => ({
  key: 'documents.aadhaar',
  entity: 'DOCUMENTS',
  label: 'Aadhaar number',
  description: '',
  sensitivity: 'SPII',
  maskFormat: 'AADHAAR',
  sample: '4821 7730 1234',
  access: { HR_ADMIN: 'MASKED', MANAGER: 'HIDDEN' },
  ...overrides,
});

describe('maskValue', () => {
  it('masks Indian identifiers the way they are printed', () => {
    expect(maskValue('4821 7730 1234', 'AADHAAR')).toBe('XXXX-XXXX-1234');
    expect(maskValue('abcpk1234f', 'PAN')).toBe('ABXXXXXX4F');
    expect(maskValue('50100234567891', 'LAST4')).toBe('XXXXXXXXXX7891');
  });

  it('keeps separators, country codes and email domains', () => {
    expect(maskMiddle('14 Mar 1992', 0, 4)).toBe('XX XXX 1992');
    expect(maskValue('+91 98450 31276', 'PHONE')).toBe('+91 XXXXX X1276');
    expect(maskValue('neha.kapoor@gmail.com', 'EMAIL')).toBe('n•••••@gmail.com');
    expect(maskValue('₹18,40,000', 'AMOUNT')).toBe('₹XX,XX,XXX');
  });

  it('redacts free text without revealing its length', () => {
    expect(maskValue('Asthma, carries an inhaler', 'REDACT')).toBe('••••••••');
    expect(maskValue('not-an-email', 'EMAIL')).toBe('••••••••');
  });
});

describe('renderForAccess', () => {
  it('hides, masks or shows the value', () => {
    expect(renderForAccess('ABCPK1234F', 'PAN', 'HIDDEN')).toBeNull();
    expect(renderForAccess('ABCPK1234F', 'PAN', 'MASKED')).toBe('ABXXXXXX4F');
    expect(renderForAccess('ABCPK1234F', 'PAN', 'READ')).toBe('ABCPK1234F');
    expect(canSeeInFull('EDIT')).toBe(true);
    expect(canSeeInFull('MASKED')).toBe(false);
  });
});

describe('access and dirty tracking', () => {
  it('applies edits, defaults to hidden and keeps Super Admin at edit', () => {
    expect(accessFor(field(), 'HR_ADMIN')).toBe('MASKED');
    expect(accessFor(field(), 'HR_ADMIN', { 'documents.aadhaar': { HR_ADMIN: 'READ' } })).toBe(
      'READ',
    );
    expect(accessFor(field(), 'role-new')).toBe('HIDDEN');
    expect(accessFor(field({ access: { SUPER_ADMIN: 'HIDDEN' } }), 'SUPER_ADMIN')).toBe('EDIT');
  });

  it('ignores edits that put a cell back to its saved value', () => {
    const fields = [field(), field({ key: 'payroll.pan', maskFormat: 'PAN' })];
    const edits = {
      'documents.aadhaar': { HR_ADMIN: 'MASKED' as const, MANAGER: 'READ' as const },
      'payroll.pan': { HR_ADMIN: 'MASKED' as const },
    };
    expect(changedCells(fields, edits).map((cell) => `${cell.field.key}:${cell.roleId}`)).toEqual([
      'documents.aadhaar:MANAGER',
    ]);
    expect(changedRules(fields, edits)).toEqual([
      { fieldKey: 'documents.aadhaar', access: { HR_ADMIN: 'MASKED', MANAGER: 'READ' } },
    ]);
  });
});
