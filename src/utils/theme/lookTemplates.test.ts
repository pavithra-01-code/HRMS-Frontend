import { describe, expect, it } from 'vitest';

import {
  canvasForLook,
  DEFAULT_CUSTOM_LOOK,
  goldForLook,
  isGlassLook,
  isValidGoldHex,
  lookTokens,
} from './lookTemplates';

describe('look templates', () => {
  it('treats company as the solid product look', () => {
    expect(isGlassLook('company')).toBe(false);
    expect(lookTokens('company', DEFAULT_CUSTOM_LOOK)).toBeNull();
  });

  it('maps each glass template to a canvas', () => {
    expect(canvasForLook('dark-glass-gold', DEFAULT_CUSTOM_LOOK)).toBe('dark');
    expect(canvasForLook('gray-glass-gold', DEFAULT_CUSTOM_LOOK)).toBe('gray');
    expect(canvasForLook('black-glass-gold', DEFAULT_CUSTOM_LOOK)).toBe('black');
    expect(canvasForLook('custom', { ...DEFAULT_CUSTOM_LOOK, canvas: 'gray' })).toBe('gray');
  });

  it('lets the Appearance setting decide light vs dark', () => {
    expect(canvasForLook('dark-glass-gold', DEFAULT_CUSTOM_LOOK, 'light')).toBe('light');
    expect(canvasForLook('custom', { ...DEFAULT_CUSTOM_LOOK, canvas: 'black' }, 'light')).toBe('light');
    expect(canvasForLook('black-glass-gold', DEFAULT_CUSTOM_LOOK, 'dark')).toBe('black');
    // A Custom look saved with the old light canvas stays dark in Dark mode.
    expect(canvasForLook('custom', { ...DEFAULT_CUSTOM_LOOK, canvas: 'light' }, 'dark')).toBe('dark');
    expect(lookTokens('black-glass-gold', DEFAULT_CUSTOM_LOOK, 'light')?.background).toContain('0.94');
  });

  it('uses a custom gold only when the hex is valid', () => {
    expect(isValidGoldHex('#C9A227')).toBe(true);
    expect(isValidGoldHex('gold')).toBe(false);
    expect(goldForLook('custom', { ...DEFAULT_CUSTOM_LOOK, gold: '#c9a227' })).toBe('#c9a227');
    expect(goldForLook('custom', { ...DEFAULT_CUSTOM_LOOK, gold: 'nope' })).toBe('#d4af37');
  });

  it('paints glass templates with gold accents', () => {
    const tokens = lookTokens('black-glass-gold', DEFAULT_CUSTOM_LOOK);
    expect(tokens?.primary).toBe('#d4af37');
    expect(tokens?.background).toContain('0.08');
  });
});
