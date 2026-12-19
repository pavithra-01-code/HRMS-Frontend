import type { ThemePreset } from './theme.types';

export const emeraldTheme: ThemePreset = {
  label: 'Emerald',
  light: {
    primary: 'oklch(0.55 0.14 160)',
    'primary-foreground': 'oklch(0.985 0 0)',
    ring: 'oklch(0.55 0.14 160)',
    'chart-1': 'oklch(0.55 0.14 160)',
    'sidebar-primary': 'oklch(0.55 0.14 160)',
    'sidebar-ring': 'oklch(0.55 0.14 160)',
  },
  dark: {
    primary: 'oklch(0.7 0.14 160)',
    'primary-foreground': 'oklch(0.145 0 0)',
    ring: 'oklch(0.7 0.14 160)',
    'chart-1': 'oklch(0.7 0.14 160)',
    'sidebar-primary': 'oklch(0.7 0.14 160)',
    'sidebar-ring': 'oklch(0.7 0.14 160)',
  },
  radius: '0.75rem',
};
