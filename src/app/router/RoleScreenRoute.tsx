import { lazy, Suspense, type ReactElement } from 'react';

import { NoPermissionState } from '@/components/feedback/NoPermissionState';
import { RouteProgress } from '@/components/feedback/RouteProgress';
import { usePermission } from '@/hooks/auth/usePermission';
import { pickForRoles, ROLE_SCREENS, type RoutedRoleScreen } from '@/roles/roleRegistry';
import { usePermissionStore } from '@/stores/permission/permission.store';

const SCREEN_ELEMENTS: ReadonlyMap<string, ReactElement> = new Map(
  ROLE_SCREENS.map((screen) => {
    const Screen = lazy(screen.load);
    return [screen.key, <Screen key={screen.key} />];
  }),
);

interface RoleScreenRouteProps {
  /** The screens at this route's path, by the role that opens each. */
  byRole: Readonly<Record<string, RoutedRoleScreen>>;
}

/** Renders the screen of the user's widest role at a path several roles share (e.g. /inbox). */
export function RoleScreenRoute({ byRole }: RoleScreenRouteProps) {
  const roles = usePermissionStore((state) => state.roles);
  const { check } = usePermission();
  const candidate =
    pickForRoles(byRole, roles) ??
    Object.values(byRole).find((item) => item.anyOf?.length && check({ anyOf: item.anyOf }));
  const screen =
    candidate && (!candidate.anyOf?.length || check({ anyOf: candidate.anyOf })) ? candidate : undefined;
  const element = screen && SCREEN_ELEMENTS.get(screen.key);
  if (!element) return <NoPermissionState />;

  return (
    <Suspense fallback={<RouteProgress />}>
      {element}
    </Suspense>
  );
}
