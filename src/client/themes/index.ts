import { defaultTheme } from './default.theme';
import { emeraldTheme } from './emerald.theme';
import type { ThemePreset } from './theme.types';

export const THEME_PRESETS = {
  default: defaultTheme,
  emerald: emeraldTheme,
} as const satisfies Record<string, ThemePreset>;

export type ThemePresetKey = keyof typeof THEME_PRESETS;

export const THEME_PRESET_KEYS = Object.keys(THEME_PRESETS) as [
  ThemePresetKey,
  ...ThemePresetKey[],
];

export { THEME_TOKEN_KEYS } from './theme.types';
export type { ThemePreset, ThemeTokenKey, ThemeTokens } from './theme.types';
