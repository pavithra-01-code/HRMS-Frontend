import { describe, expect, it } from 'vitest';

import { getInitials } from './formatName';

describe('getInitials', () => {
  it('uses first and last name letters like Zoho', () => {
    expect(getInitials('Vichithra V')).toBe('VV');
    expect(getInitials('Shrinath Iyer')).toBe('SI');
    expect(getInitials('Hemalatha Anandhan')).toBe('HA');
    expect(getInitials('Thilagavathy G')).toBe('TG');
  });

  it('uses first and last words when there are more than two', () => {
    expect(getInitials('John Michael Smith')).toBe('JS');
  });

  it('uses a single letter for one-word names', () => {
    expect(getInitials('Admin')).toBe('A');
  });
});
