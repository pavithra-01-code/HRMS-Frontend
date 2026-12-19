import { describe, expect, it } from 'vitest';

import { FEATURE_FLAGS, parseFeatureOverrides, resolveFeatureFlags } from './featureFlags';

describe('parseFeatureOverrides', () => {
  it('parses known flags and ignores unknown or malformed pairs', () => {
    expect(
      parseFeatureOverrides('aiAssistant=true, analytics=false,nope=true,payroll=yes'),
    ).toEqual({
      aiAssistant: true,
      analytics: false,
    });
  });

  it('returns nothing for an empty string', () => {
    expect(parseFeatureOverrides('')).toEqual({});
  });
});

describe('resolveFeatureFlags', () => {
  it('applies layers in order, later layers winning', () => {
    const flags = resolveFeatureFlags({ aiAssistant: true, payroll: false }, undefined, {
      payroll: true,
    });
    expect(flags.aiAssistant).toBe(true);
    expect(flags.payroll).toBe(true);
    expect(flags.analytics).toBe(FEATURE_FLAGS.analytics);
  });
});
