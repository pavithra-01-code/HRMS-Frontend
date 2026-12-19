import { create } from 'zustand';

import { ROLES, type RoleId } from '@/constants/role.constants';

interface EmsMenuState {
  loaded: boolean;
  keys: readonly string[];
  setMenu: (keys: readonly string[]) => void;
  reset: () => void;
}

export const useEmsMenuStore = create<EmsMenuState>()((set) => ({
  loaded: false,
  keys: [],
  setMenu: (keys) => set({ loaded: true, keys }),
  reset: () => set({ loaded: false, keys: [] }),
}));

const ALL_EMS_BRIDGE_KEYS = [
  'ems.dashboard',
  'ems.activity',
  'ems.employee-access',
  'ems.devices',
  'ems.screenshots',
  'ems.usage',
  'ems.reports',
  'ems.settings',
] as const;

const MEMBER_KEYS: readonly string[] = [];
const LEAD_KEYS = ['ems.dashboard', 'ems.activity', 'ems.screenshots'];
const HR_KEYS = [...ALL_EMS_BRIDGE_KEYS];
const SUPER_KEYS = [...ALL_EMS_BRIDGE_KEYS];

/** Sidebar leaves to show before the EMS menu API responds. */
export function defaultEmsKeys(roles: readonly RoleId[]): Set<string> {
  const keys = new Set<string>();
  const source = roles.length > 0 ? roles : [ROLES.MEMBER];
  for (const role of source) {
    const list =
      role === ROLES.SUPER_ADMIN
        ? SUPER_KEYS
        : role === ROLES.HR_ADMIN || role === ROLES.FINANCE
          ? HR_KEYS
          : role === ROLES.MANAGER || role === ROLES.TEAM_LEAD
            ? LEAD_KEYS
            : MEMBER_KEYS;
    for (const key of list) keys.add(key);
  }
  return keys;
}