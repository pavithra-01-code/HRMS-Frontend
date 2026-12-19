import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { getEmsMenu } from './api/ems.api';
import { useEmsMenuStore } from './emsMenuStore';

function normalizeEmsKey(key: string): string {
  return key.startsWith('ems.') ? key : `ems.${key}`;
}

/** Expands legacy EMS menu keys into bridge nav keys while keeping originals. */
export function expandEmsBridgeMenuKeys(rawKeys: readonly string[]): string[] {
  const set = new Set(rawKeys.map(normalizeEmsKey));
  const has = (...suffixes: string[]) =>
    suffixes.some((suffix) => set.has(normalizeEmsKey(suffix)));

  if (has('me', 'team', 'organization', 'activity')) {
    for (const key of ['dashboard', 'activity', 'usage', 'reports']) {
      set.add(`ems.${key}`);
    }
  }
  if (has('screenshots')) set.add('ems.screenshots');
  if (has('devices')) set.add('ems.devices');
  if (has('settings')) {
    set.add('ems.settings');
    set.add('ems.employee-access');
  }
  // Team leads / managers: Employee Access for their reportees (no Settings required).
  if (has('team', 'organization')) {
    set.add('ems.employee-access');
  }

  return [...set];
}

/** Loads the role menu from HRMS so the EMS sidebar matches configuration. */
export function EmsMenuSync() {
  const setMenu = useEmsMenuStore((state) => state.setMenu);
  const menu = useQuery({
    queryKey: ['ems', 'menu'],
    queryFn: getEmsMenu,
    staleTime: 60_000,
    retry: false,
  });

  useEffect(() => {
    if (menu.isError) {
      setMenu([]);
      return;
    }
    if (!menu.data) return;
    const normalized = menu.data.items.map((item) => normalizeEmsKey(item.key));
    setMenu(expandEmsBridgeMenuKeys(normalized));
  }, [menu.data, menu.isError, setMenu]);

  return null;
}