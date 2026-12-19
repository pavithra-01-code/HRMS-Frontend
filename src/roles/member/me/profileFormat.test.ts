import { describe, expect, it } from 'vitest';

import {
  ageFrom,
  cellValue,
  displayDate,
  displayText,
  formatAddress,
  hasValue,
  show,
  statusToneOf,
  toISODate,
} from './profileFormat';
import { cleanRecordPayload, recordSectionByKey, tabForCompletion } from './profileSections';

describe('profile format helpers', () => {
  it('formats an ISO date without timezone shift', () => {
    expect(displayDate('2026-09-24')).toMatch(/^24 Sep(t)? 2026$/);
  });

  it('slices ISO timestamps to a date input value', () => {
    expect(toISODate('2026-09-24T00:00:00')).toBe('2026-09-24');
  });

  it('joins address parts and skips blanks', () => {
    expect(formatAddress(['12 Main St', ' ', 'Chennai', null, '600001'])).toBe(
      '12 Main St, Chennai, 600001',
    );
  });

  it('maps employment status to a tone', () => {
    expect(statusToneOf('Active')).toBe('success');
    expect(statusToneOf('On Probation')).toBe('warning');
    expect(statusToneOf('Resigned')).toBe('danger');
  });

  it('treats blank strings as empty and shows a dash', () => {
    expect(hasValue('  PAN  ')).toBe(true);
    expect(hasValue('   ')).toBe(false);
    expect(show('')).toBe('—');
    expect(show('Chennai')).toBe('Chennai');
  });

  it('humanizes camel-case employment labels', () => {
    expect(displayText('FullTime')).toBe('Full Time');
    expect(displayText('Lead Solution Architect')).toBe('Lead Solution Architect');
  });

  it('computes age from a date of birth', () => {
    expect(ageFrom('2000-01-01')).toMatch(/^\d+$/);
    expect(ageFrom('')).toBe('');
  });

  it('formats record cells', () => {
    expect(cellValue(true, 'bool')).toBe('Yes');
    expect(cellValue(false, 'bool')).toBe('No');
    expect(cellValue(null, 'end')).toBe('Present');
    expect(cellValue('https://file', 'file')).toBe('Attached');
  });

  it('maps completion sections to profile tabs', () => {
    expect(tabForCompletion('contact')).toBe('personal');
    expect(tabForCompletion('professional')).toBe('professional');
    expect(tabForCompletion('dependents')).toBe('dependents');
  });

  it('cleans empty record fields before save', () => {
    const experience = recordSectionByKey.experience;
    if (!experience) throw new Error('Missing experience section');
    const payload = cleanRecordPayload(experience, {
      id: 'abc',
      file: {},
      companyName: 'Aetram',
      jobTitle: 'Architect',
      startDate: '2020-01-01',
      endDate: '',
      lastCtc: '12.5',
    });
    expect(payload.id).toBeUndefined();
    expect(payload.file).toBeUndefined();
    expect(payload.endDate).toBeNull();
    expect(payload.lastCtc).toBe(12.5);
  });
});
