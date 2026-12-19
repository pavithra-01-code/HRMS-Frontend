import { NavLink, useLocation } from 'react-router';

import { useNavigation } from '@/hooks/modules/useNavigation';
import { cn } from '@/utils/cn';

import type { NavLinkItem } from './navigation.types';

function matches(pathname: string, path: string) {
  return pathname === path || pathname.startsWith(`${path}/`);
}

/** Sibling leaf tabs for the active nested section (e.g. Shifts | Holidays under Configuration). */
export function useModuleSectionLeaves(): NavLinkItem[] {
  const navigation = useNavigation();
  const { pathname } = useLocation();
  const modules = navigation.groups.flatMap((group) => group.items);

  for (const module of modules) {
    const nested = module.children?.some((child) => Boolean(child.children?.length));
    if (!nested || !module.children?.length) continue;
    for (const section of module.children) {
      const leaves = (section.children ?? []).filter((leaf) => leaf.path);
      if (leaves.some((leaf) => leaf.path && matches(pathname, leaf.path))) {
        return leaves;
      }
    }
  }
  return [];
}

/**
 * In-page leaf tabs for nested modules (Time Masters Configuration / Setup).
 * Place below KPI cards; ModuleWorkspaceNav keeps only Configuration | Setup at the top.
 */
export function ModuleSectionTabs({ className }: { className?: string }) {
  const leaves = useModuleSectionLeaves();
  if (leaves.length < 2) return null;

  return (
    <nav
      aria-label="Section"
      className={cn('flex flex-wrap gap-1 rounded-xl border bg-card/70 p-1', className)}
    >
      {leaves.map((tab) => (
        <NavLink
          key={tab.key}
          to={tab.path ?? '#'}
          className={({ isActive }) =>
            cn(
              'rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground',
              isActive && 'bg-primary/12 font-semibold text-primary shadow-sm',
            )
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}
