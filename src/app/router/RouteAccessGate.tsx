import { Outlet, useMatches } from 'react-router';

import { NoPermissionState } from '@/components/feedback/NoPermissionState';
import { NotFoundState } from '@/components/feedback/NotFoundState';
import type { AppRouteHandle } from '@/config/module.types';
import { usePermission } from '@/hooks/auth/usePermission';
import { useClientStore } from '@/stores/client/client.store';

/**
 * Route-level RBAC: every matched route's `handle` (module access, page permission, feature
 * flag) must pass. Pages and components still check finer-grained actions themselves.
 */
export function RouteAccessGate() {
  const matches = useMatches();
  const { check } = usePermission();
  const flags = useClientStore((state) => state.flags);

  const handles = matches
    .map((match) => match.handle as AppRouteHandle | undefined)
    .filter((handle): handle is AppRouteHandle => handle !== undefined);

  if (handles.some((handle) => handle.featureFlag && !flags[handle.featureFlag])) {
    return <NotFoundState />;
  }

  if (!handles.every((handle) => check({ permission: handle.permission, anyOf: handle.anyOf }))) {
    return <NoPermissionState />;
  }

  return <Outlet />;
}
