import { useSyncExternalStore } from 'react';

import { useUiStore } from '@/stores/ui/ui.store';

const DARK_QUERY = '(prefers-color-scheme: dark)';

function subscribe(callback: () => void) {
  const media = window.matchMedia(DARK_QUERY);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}

const getSystemPrefersDark = () => window.matchMedia(DARK_QUERY).matches;

/** The effective theme ("light" | "dark") after resolving the "system" preference. */
export function useResolvedTheme(): 'light' | 'dark' {
  const themeMode = useUiStore((state) => state.themeMode);
  const systemDark = useSyncExternalStore(subscribe, getSystemPrefersDark, () => false);
  if (themeMode === 'system') return systemDark ? 'dark' : 'light';
  return themeMode;
}
