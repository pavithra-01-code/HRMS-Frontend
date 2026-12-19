import type { ReactNode } from 'react';

import { PERMISSION_CONFIG } from '@/config/permissionConfig';
import { usePermissionStore } from '@/stores/permission/permission.store';

import type { PermissionCheck } from './permission.types';
import { checkPermission } from './permissions';

interface CanProps extends PermissionCheck {
  children: ReactNode;
  fallback?: ReactNode;
}

/** Renders children only when the current user passes the permission check. */
export function Can({ children, fallback = null, ...check }: CanProps) {
  const granted = usePermissionStore((state) => state.granted);
  const bypass = usePermissionStore((state) => state.bypass);
  const allowed = checkPermission(
    { granted, bypass, wildcards: PERMISSION_CONFIG.wildcards },
    check,
  );
  return <>{allowed ? children : fallback}</>;
}

interface PermissionGuardProps extends PermissionCheck {
  children: ReactNode;
  /** Required: page sections must say what an unauthorised user sees (usually NoPermissionState). */
  fallback: ReactNode;
}

/** Page/section-level guard. Same rules as <Can>, with an explicit fallback. */
export function PermissionGuard(props: PermissionGuardProps) {
  return <Can {...props} />;
}
