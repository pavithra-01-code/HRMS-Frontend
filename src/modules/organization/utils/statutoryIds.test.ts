import { describe, expect, it } from 'vitest';

import {
  gstinMatchesPan,
  gstinStateCode,
  isValidGstin,
  isValidPan,
  isValidPincode,
  isValidTan,
  locationCodeFrom,
  panHolderType,
} from './statutoryIds';

describe('statutory identifiers', () => {
  it('validates PAN and TAN formats', () => {
    expect(isValidPan('AAKCA1234F')).toBe(true);
    expect(isValidPan('aakca 1234 f')).toBe(true);
    expect(isValidPan('AAKCA12345')).toBe(false);
    expect(isValidTan('BLRA12345C')).toBe(true);
    expect(isValidTan('BLR123456C')).toBe(false);
  });

  it('validates GSTIN format and the PAN inside it', () => {
    expect(isValidGstin('29AAKCA1234F1Z5')).toBe(true);
    expect(isValidGstin('29AAKCA1234F1X5')).toBe(false);
    expect(gstinMatchesPan('29AAKCA1234F1Z5', 'AAKCA1234F')).toBe(true);
    expect(gstinMatchesPan('29AAKCA1234F1Z5', 'AAKCB1234F')).toBe(false);
    expect(gstinStateCode('27AAKCA1234F1Z3')).toBe('27');
    expect(gstinStateCode('invalid')).toBeUndefined();
  });

  it('reads the PAN holder type', () => {
    expect(panHolderType('AAKCA1234F')).toBe('C');
    expect(panHolderType('ABKFA5678L')).toBe('F');
    expect(panHolderType('nope')).toBeUndefined();
  });

  it('validates six-digit pincodes that do not start with zero', () => {
    expect(isValidPincode('560103')).toBe(true);
    expect(isValidPincode('060103')).toBe(false);
    expect(isValidPincode('56010')).toBe(false);
  });
});

describe('locationCodeFrom', () => {
  it('derives a short code from the name', () => {
    expect(locationCodeFrom('Bengaluru HQ')).toBe('BEN-HQ');
    expect(locationCodeFrom('Pune Hinjewadi')).toBe('PUN-H');
    expect(locationCodeFrom('Mumbai')).toBe('MUM');
    expect(locationCodeFrom('  ')).toBe('');
  });

  it('appends a number when the code is taken', () => {
    expect(locationCodeFrom('Mumbai', ['MUM'])).toBe('MUM2');
    expect(locationCodeFrom('Mumbai', ['mum', 'MUM2'])).toBe('MUM3');
  });
});
