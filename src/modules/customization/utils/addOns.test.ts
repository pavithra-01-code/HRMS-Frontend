import { describe, expect, it } from 'vitest';

import { MODULE_KEY_PATTERN } from '../constants/addOns.constants';
import type { AddOn } from '../types/addOns.types';

import { byInstalledThenRating, inAddOnView, slugifyModuleKey, totalMonthlyCost } from './addOns';

const addOn = (overrides: Partial<AddOn>): AddOn => ({
  id: 'x',
  name: 'Expense Management',
  description: '',
  category: 'FINANCE',
  publisher: 'AETRAM',
  publisherName: 'Aetram',
  icon: 'receipt',
  pricePerEmployee: 40,
  rating: 4.5,
  reviewCount: 10,
  highlights: [],
  installed: true,
  enabled: true,
  ...overrides,
});

describe('slugifyModuleKey', () => {
  it.each([
    ['Visitor Log', 'visitor-log'],
    ['Visitor & Gate Pass (v2)', 'visitor-and-gate-pass-v2'],
    ['  Canteen   Coupons  ', 'canteen-coupons'],
    ['Café Menu', 'cafe-menu'],
    ['2024 Safety Audits', 'safety-audits'],
    ['---', ''],
  ])('%s → %s', (name, key) => {
    expect(slugifyModuleKey(name)).toBe(key);
  });

  it('always produces a valid key, capped in length', () => {
    const key = slugifyModuleKey('Field Service Engineers Daily Site Visit Reports And Checklists');
    expect(key.length).toBeLessThanOrEqual(40);
    expect(key).toMatch(MODULE_KEY_PATTERN);
  });
});

describe('add-on billing', () => {
  it('bills installed, enabled add-ons per employee', () => {
    expect(
      totalMonthlyCost(
        [
          addOn({ pricePerEmployee: 40 }),
          addOn({ pricePerEmployee: 25, enabled: false }),
          addOn({ pricePerEmployee: 60, installed: false, enabled: false }),
        ],
        100,
      ),
    ).toBe(4000);
  });

  it('filters by view and sorts installed first', () => {
    const available = addOn({ id: 'a', installed: false, rating: 4.9 });
    const installed = addOn({ id: 'i', rating: 4.1 });
    expect(inAddOnView('AVAILABLE', available)).toBe(true);
    expect(inAddOnView('INSTALLED', available)).toBe(false);
    expect([available, installed].sort(byInstalledThenRating).map((item) => item.id)).toEqual([
      'i',
      'a',
    ]);
  });
});
