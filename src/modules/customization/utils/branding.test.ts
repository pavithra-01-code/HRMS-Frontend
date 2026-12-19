import { describe, expect, it } from 'vitest';

import type { BrandingSettings } from '../types/branding.types';

import {
  brandingChanges,
  brandingTokens,
  contrastRatio,
  mixHex,
  normalizeHex,
  previewStyle,
  readableTextColor,
  settingsFromForm,
  summarizeChanges,
} from './branding';

const settings = (overrides: Partial<BrandingSettings> = {}): BrandingSettings => ({
  companyName: 'Demo Technologies',
  productName: 'PeopleHub',
  logoLight: { url: '/logo.png' },
  logoMark: { url: '/mark.png' },
  favicon: { url: '/mark.png' },
  theme: 'default',
  primaryColor: '#4F46E5',
  radius: '0.625rem',
  login: { variant: 'split', tagline: 'Hello', ssoProviders: ['microsoft'] },
  ...overrides,
});

describe('colour helpers', () => {
  it('normalises hex colours', () => {
    expect(normalizeHex('4f46e5')).toBe('#4F46E5');
    expect(normalizeHex('#abc')).toBe('#AABBCC');
    expect(normalizeHex('#12345')).toBeNull();
    expect(normalizeHex('indigo')).toBeNull();
  });

  it('measures contrast and picks readable text', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBe(21);
    expect(readableTextColor('#4F46E5')).toBe('#FFFFFF');
    expect(readableTextColor('#FDE047')).toBe('#0F172A');
  });

  it('mixes colours', () => {
    expect(mixHex('#000000', '#FFFFFF', 0.5)).toBe('#808080');
    expect(mixHex('#4F46E5', '#FFFFFF', 0)).toBe('#4F46E5');
  });
});

describe('theme tokens', () => {
  it('layers the chosen primary over the preset', () => {
    const tokens = brandingTokens({ theme: 'emerald', primaryColor: '#dc2626' });
    expect(tokens.primary).toBe('#DC2626');
    expect(tokens['sidebar-primary']).toBe('#DC2626');
    expect(tokens['primary-foreground']).toBe('#FFFFFF');
  });

  it('falls back to the preset colour for an invalid hex', () => {
    expect(brandingTokens({ theme: 'emerald', primaryColor: 'oops' }).primary).toBe('#059669');
  });

  it('scopes CSS variables for the preview', () => {
    const style = previewStyle(settings({ radius: '1rem' })) as Record<string, string>;
    expect(style['--primary']).toBe('#4F46E5');
    expect(style['--radius']).toBe('1rem');
  });
});

describe('settingsFromForm', () => {
  it('keeps cleared text empty and falls back for missing assets', () => {
    const base = settings();
    const result = settingsFromForm(
      { companyName: undefined, productName: 'People+', logoLight: { url: '' }, login: {} },
      base,
    );
    expect(result.companyName).toBe('');
    expect(result.productName).toBe('People+');
    expect(result.logoLight).toEqual(base.logoLight);
    expect(result.login.variant).toBe('split');
  });
});

describe('brandingChanges', () => {
  it('lists what changed in form order', () => {
    expect(
      brandingChanges(
        settings(),
        settings({
          primaryColor: '#4f46e5',
          productName: 'People+',
          login: { variant: 'centered', tagline: 'Hello', ssoProviders: ['microsoft'] },
        }),
      ),
    ).toEqual(['Product name', 'Login layout']);
  });

  it('ignores SSO order', () => {
    expect(
      brandingChanges(
        settings({ login: { variant: 'split', ssoProviders: ['google', 'saml'] } }),
        settings({ login: { variant: 'split', ssoProviders: ['saml', 'google'] } }),
      ),
    ).toEqual([]);
  });

  it('summarises long lists', () => {
    expect(summarizeChanges([])).toBe('No changes');
    expect(summarizeChanges(['Favicon'])).toBe('Favicon');
    expect(summarizeChanges(['A', 'B'])).toBe('A and B');
    expect(summarizeChanges(['A', 'B', 'C', 'D', 'E'])).toBe('A, B, C and 2 more');
  });
});
