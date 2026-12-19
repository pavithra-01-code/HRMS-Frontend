import {
  Briefcase,
  Building2,
  CalendarCog,
  Fingerprint,
  MapPin,
  Monitor,
  ScrollText,
  Settings2,
  Shield,
} from 'lucide-react';
import { useMemo } from 'react';

import type { NavLinkItem, RoleNavigation } from '@/components/navigation/navigation.types';
import type { NavItemRef } from '@/client/clientConfig.schema';
import { ROLES } from '@/constants/role.constants';
import { useT } from '@/i18n/useTranslate';
import { defaultEmsKeys, useEmsMenuStore } from '@/modules/ems/emsMenuStore';
import { pickForRoles, ROLE_SCREENS } from '@/roles/roleRegistry';
import { useClientStore } from '@/stores/client/client.store';
import { usePermissionStore } from '@/stores/permission/permission.store';

import { usePermission } from '../auth/usePermission';

import { useActiveModules } from './useActiveModules';
import { useModuleAccess } from './useModuleAccess';

const GROUP_ICONS: Record<string, NavLinkItem['icon']> = {
  'nav.organization': Building2,
  'nav.configuration': CalendarCog,
  'nav.setup': MapPin,
  'nav.time-masters': CalendarCog,
  'nav.access': Shield,
  'nav.system': ScrollText,
  'nav.my-attendance': Fingerprint,
  'nav.settings': Settings2,
  'nav.internal-careers': Briefcase,
  'nav.ems': Monitor,
};

function applyEmsMenu(items: NavLinkItem[], allowed: ReadonlySet<string>): NavLinkItem[] {
  return items.flatMap((item) => {
    if (item.children?.length) {
      const children = applyEmsMenu(item.children, allowed);
      return children.length ? [{ ...item, children }] : [];
    }
    if (item.key === 'ems.activity') {
      const visible =
        allowed.has('ems.activity') ||
        ['ems.me', 'ems.team', 'ems.organization'].some((key) => allowed.has(key));
      return visible ? [item] : [];
    }
    if (item.key.startsWith('ems.') && !allowed.has(item.key)) return [];
    return [item];
  });
}

/** Drops sidebar entries that belong to modules the company has switched off. */
function withoutHidden(items: NavLinkItem[], hidden: ReadonlySet<string>): NavLinkItem[] {
  if (hidden.size === 0) return items;
  return items.flatMap((item) => {
    if (hidden.has(item.key)) return [];
    if (!item.children?.length) return [item];
    const children = withoutHidden(item.children, hidden);
    if (!children.length) return [];
    const first = children.find((child) => child.path);
    return [{ ...item, children, path: first?.path ?? item.path }];
  });
}

function flattenItems(items: NavLinkItem[]): NavLinkItem[] {
  return items.flatMap((item) => [item, ...(item.children ? flattenItems(item.children) : [])]);
}

/** Every link in a role navigation, home first (leaf links only). */
export function flattenNavigation({ home, groups }: RoleNavigation): NavLinkItem[] {
  const leaves = groups.flatMap((group) => flattenItems(group.items));
  return [...(home ? [home] : []), ...leaves.filter((item) => item.path)];
}

function resolveNavRefs(
  refs: NavItemRef[],
  available: Map<string, NavLinkItem>,
  t: (label: string) => string,
): NavLinkItem[] {
  return refs.flatMap((ref) => {
    if (typeof ref === 'string') {
      const item = available.get(ref);
      return item ? [{ ...item, label: t(item.label) }] : [];
    }
    if ('children' in ref && ref.children?.length) {
      const children = resolveNavRefs(ref.children, available, t);
      if (!children.length) return [];
      const first = children.find((child) => child.path);
      return [
        {
          key: ref.key,
          label: t(ref.label),
          icon: GROUP_ICONS[ref.key] ?? first?.icon,
          path: first?.path,
          children,
        },
      ];
    }
    const item = available.get(ref.key);
    if (!item) return [];
    return [{ ...item, label: t(ref.label) }];
  });
}

/**
 * Sidebar for the signed-in user: the client's navigation layout for their primary role, with
 * items the user may not open (module off, permission or feature flag missing) removed.
 * Designed screens whose module is not built yet are offered to the roles that list them.
 */
export function useNavigation(): RoleNavigation {
  const modules = useActiveModules();
  const layouts = useClientStore((state) => state.config.navigation.layouts);
  const flags = useClientStore((state) => state.flags);
  const roles = usePermissionStore((state) => state.roles);
  const emsLoaded = useEmsMenuStore((state) => state.loaded);
  const emsKeys = useEmsMenuStore((state) => state.keys);
  const { check } = usePermission();
  const { hiddenNavKeys } = useModuleAccess();
  const t = useT();

  return useMemo(() => {
    const available = new Map<string, NavLinkItem>();
    for (const module of modules) {
      for (const item of module.navigation) {
        const allowed =
          check({ permission: item.permission, anyOf: item.anyOf }) &&
          (!item.featureFlag || flags[item.featureFlag]);
        if (allowed) {
          available.set(item.key, {
            key: item.key,
            label: item.label,
            path: item.path,
            icon: item.icon ?? module.icon,
          });
        }
      }
    }

    for (const screen of ROLE_SCREENS) {
      const allowedByRole = screen.roles.some((role) => roles.includes(role));
      if (!allowedByRole) continue;
      // When anyOf is set, role membership alone is not enough (e.g. Candidate Flow Config).
      if (screen.anyOf?.length && !check({ anyOf: screen.anyOf })) continue;
      const { key, title: label, path, icon } = screen;
      available.set(key, { key, label, path, icon });
    }

    const hasExplicitLayout = roles.some((role) => role in layouts);
    const baseLayout = pickForRoles(layouts, roles);
    if (!baseLayout) return { groups: [] };

    const layout = hasExplicitLayout
      ? baseLayout
      : (() => {
          const opsLayout = layouts[ROLES.HR_ADMIN];
          if (!opsLayout) return baseLayout;
          const seen = new Set(baseLayout.sections.map((section) => section.key));
          return {
            ...baseLayout,
            sections: [
              ...baseLayout.sections,
              ...opsLayout.sections.filter((section) => !seen.has(section.key)),
            ],
          };
        })();

    const homeItem = available.get(layout.home.item);
    const home = homeItem && {
      ...homeItem,
      label: t(layout.home.label),
      description: layout.home.description && t(layout.home.description),
    };

    const emsAllowed = emsLoaded ? new Set(emsKeys) : defaultEmsKeys(roles);
    const groups = layout.sections
      .map((section) => ({
        key: section.key,
        label: t(section.label),
        items: withoutHidden(
          applyEmsMenu(resolveNavRefs(section.items, available, t), emsAllowed),
          hiddenNavKeys,
        ),
      }))
      .filter((group) => group.items.length > 0);

    return { home, groups };
  }, [modules, layouts, flags, roles, check, t, emsLoaded, emsKeys, hiddenNavKeys]);
}
