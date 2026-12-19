import { describe, expect, it } from 'vitest';

import { DEFAULT_ROLE_KEY, ROLES } from '@/constants/role.constants';
import type { ModuleManifest } from '@/config/module.types';
import { MODULE_REGISTRY, NAV_ITEM_KEYS } from '@/config/moduleRegistry';

import { DASHBOARD_WIDGETS } from './dashboardWidgets';
import { NAV_ITEMS } from './navItems';
import {
  pickForRoles,
  ROLE_REGISTRY,
  ROLE_SCREEN_KEYS,
  ROLE_SCREENS,
  sortRolesByLevel,
} from './roleRegistry';

describe('ROLE_REGISTRY', () => {
  it('registers each role under its own ID with stable levels', () => {
    const roles = Object.entries(ROLE_REGISTRY);
    for (const [id, role] of roles) expect(role.id).toBe(id);
    // Finance shares L1 with HR Admin (same People shell); other built-ins stay unique.
    expect(ROLE_REGISTRY[ROLES.FINANCE].level).toBe(ROLE_REGISTRY[ROLES.HR_ADMIN].level);
    const levelsExcludingFinance = roles
      .filter(([id]) => id !== ROLES.FINANCE)
      .map(([, role]) => role.level);
    expect(new Set(levelsExcludingFinance).size).toBe(levelsExcludingFinance.length);
  });

  it('only references nav items that modules offer', () => {
    for (const key of Object.values(NAV_ITEMS)) expect(NAV_ITEM_KEYS).toContain(key);
  });

  it('only places dashboard widgets that modules contribute', () => {
    const modules: readonly ModuleManifest[] = MODULE_REGISTRY;
    const contributed = modules
      .flatMap((module) => module.extensions ?? [])
      .filter((extension) => extension.point === 'dashboard.widget')
      .map((extension) => extension.key);
    for (const key of Object.values(DASHBOARD_WIDGETS)) expect(contributed).toContain(key);
    for (const role of Object.values(ROLE_REGISTRY)) {
      for (const { widget } of role.dashboard) expect(contributed).toContain(widget);
    }
  });

  it('places every sidebar entry on a module nav item or one of the role’s own screens', () => {
    const walk = (
      refs: ReadonlyArray<string | { key: string; children?: unknown[] }>,
      known: Set<string>,
    ) => {
      for (const ref of refs) {
        const key = typeof ref === 'string' ? ref : ref.key;
        if (!key.startsWith('nav.')) expect(known).toContain(key);
        if (typeof ref !== 'string' && ref.children) {
          walk(ref.children as typeof refs, known);
        }
      }
    };

    for (const role of Object.values(ROLE_REGISTRY)) {
      const known = new Set([...NAV_ITEM_KEYS, ...role.screens.map((screen) => screen.key)]);
      const { home, sections } = role.navigation;
      walk([home.item, ...sections.flatMap((section) => section.items)], known);
    }
  });
});

describe('ROLE_SCREENS', () => {
  it('lists each screen once, shared My Space screens with every role that opens them', () => {
    expect(new Set(ROLE_SCREEN_KEYS).size).toBe(ROLE_SCREEN_KEYS.length);
    const profile = ROLE_SCREENS.find((screen) => screen.key === 'member.my-profile');
    expect(profile?.roles).toEqual([
      ROLES.SUPER_ADMIN,
      ROLES.HR_ADMIN,
      ROLES.FINANCE,
      ROLES.MEMBER,
    ]);
    const leadAskAi = ROLE_SCREENS.find((screen) => screen.key === 'team-lead.ask-ai');
    expect(leadAskAi?.roles).toEqual([ROLES.TEAM_LEAD]);
    const managerAskAi = ROLE_SCREENS.find((screen) => screen.key === 'manager.ask-ai');
    expect(managerAskAi?.roles).toEqual([ROLES.MANAGER]);
  });

  it('never collides with module nav item keys', () => {
    for (const key of ROLE_SCREEN_KEYS) expect(NAV_ITEM_KEYS).not.toContain(key);
  });
});

describe('role resolution', () => {
  it('orders roles from widest to narrowest, custom roles last', () => {
    expect(sortRolesByLevel([ROLES.MEMBER, 'AUDITOR', ROLES.HR_ADMIN, ROLES.TEAM_LEAD])).toEqual([
      ROLES.HR_ADMIN,
      ROLES.TEAM_LEAD,
      ROLES.MEMBER,
      'AUDITOR',
    ]);
  });

  it('picks the widest role with an entry, else the default', () => {
    const byRole = { [ROLES.MANAGER]: 'manager', [DEFAULT_ROLE_KEY]: 'default' };
    expect(pickForRoles(byRole, [ROLES.MEMBER, ROLES.MANAGER])).toBe('manager');
    expect(pickForRoles(byRole, [ROLES.TEAM_LEAD, 'AUDITOR'])).toBe('default');
  });
});
