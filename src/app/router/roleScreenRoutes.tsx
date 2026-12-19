import type { RouteObject } from 'react-router';

import type { AppRouteHandle } from '@/config/module.types';
import { ROLE_SCREENS, type RoutedRoleScreen } from '@/roles/roleRegistry';

import { RoleScreenRoute } from './RoleScreenRoute';

/** One route per designed-but-unbuilt screen path; the user's roles decide which screen renders. */
export function buildRoleScreenRoutes(): RouteObject[] {
  const byPath = new Map<string, Record<string, RoutedRoleScreen>>();
  for (const screen of ROLE_SCREENS) {
    const byRole = byPath.get(screen.path) ?? {};
    for (const role of screen.roles) byRole[role] = screen;
    byPath.set(screen.path, byRole);
  }

  return [...byPath].map(([path, byRole]) => ({
    path,
    handle: { breadcrumb: Object.values(byRole)[0]?.title } satisfies AppRouteHandle,
    element: <RoleScreenRoute byRole={byRole} />,
  }));
}
