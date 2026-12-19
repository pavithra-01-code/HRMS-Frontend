import { NavLink, useLocation } from 'react-router';

import { cn } from '@/utils/cn';

import type { NavLinkItem, RoleNavigation } from './navigation.types';

function matches(pathname: string, path: string) {
  return pathname === path || pathname.startsWith(`${path}/`);
}

function collectLeaves(item: NavLinkItem): NavLinkItem[] {
  if (!item.children?.length) return item.path ? [item] : [];
  return item.children.flatMap(collectLeaves);
}

function tabPath(item: NavLinkItem): string | undefined {
  return collectLeaves(item).find((leaf) => leaf.path)?.path;
}

function tabActive(pathname: string, item: NavLinkItem): boolean {
  return collectLeaves(item).some((leaf) => leaf.path && matches(pathname, leaf.path));
}

function activeModule(pathname: string, navigation: RoleNavigation): NavLinkItem | undefined {
  const modules = navigation.groups.flatMap((group) => group.items);
  // Prefer nested modules (Time Masters) when a shared leaf path also exists under Organization.
  const nested = modules.find((item) => {
    const hasNested = item.children?.some((child) => Boolean(child.children?.length));
    if (!hasNested) return false;
    return collectLeaves(item).some((leaf) => leaf.path && matches(pathname, leaf.path));
  });
  if (nested) return nested;
  return modules.find((item) => {
    const leaves = collectLeaves(item);
    return leaves.length > 1 && leaves.some((leaf) => leaf.path && matches(pathname, leaf.path));
  });
}

function TabNav({
  label,
  tabs,
  pathname,
}: {
  label: string;
  tabs: NavLinkItem[];
  pathname: string;
}) {
  if (tabs.length < 2) return null;
  return (
    <nav
      aria-label={label}
      className="mb-4 flex flex-wrap gap-1 rounded-xl border bg-card/70 p-1"
    >
      {tabs.map((tab) => {
        const to = tabPath(tab);
        if (!to) return null;
        const active = tabActive(pathname, tab);
        return (
          <NavLink
            key={tab.key}
            to={to}
            className={cn(
              'rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground',
              active && 'bg-primary/12 font-semibold text-primary shadow-sm',
            )}
          >
            {tab.label}
          </NavLink>
        );
      })}
    </nav>
  );
}

/**
 * Content-area tabs for a main sidebar module (HRMS_OLD leaves, 5173-style chrome).
 * Flat modules (Payroll): leaf tabs.
 * Nested modules (Time Masters): Configuration | Setup only — leaf tabs render below KPIs via ModuleSectionTabs.
 */
export function ModuleWorkspaceNav({ navigation }: { navigation: RoleNavigation }) {
  const { pathname } = useLocation();
  const module = activeModule(pathname, navigation);
  if (!module?.children?.length) return null;

  // Recruitment leaves already appear in AtsShell (and the sidebar) — hide this duplicate top strip only.
  if (module.key === 'nav.recruitment' || module.key === 'recruitment') return null;

  const nested = module.children.some((child) => Boolean(child.children?.length));
  const primaryTabs = nested
    ? module.children
    : module.children.filter((item) => item.path);

  return <TabNav label={module.label ?? 'Module'} tabs={primaryTabs} pathname={pathname} />;
}
