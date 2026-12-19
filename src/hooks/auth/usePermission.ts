import { useCallback } from 'react';

import { PERMISSION_CONFIG } from '@/config/permissionConfig';
import type { Permission, PermissionCheck } from '@/permissions/permission.types';
import { checkPermission, hasPermission } from '@/permissions/permissions';
import { usePermissionStore } from '@/stores/permission/permission.store';

export function usePermission() {
  const granted = usePermissionStore((state) => state.granted);
  const bypass = usePermissionStore((state) => state.bypass);

  const can = useCallback(
    (permission: Permission) =>
      hasPermission({ granted, bypass, wildcards: PERMISSION_CONFIG.wildcards }, permission),
    [granted, bypass],
  );

  const check = useCallback(
    (permissionCheck: PermissionCheck) =>
      checkPermission({ granted, bypass, wildcards: PERMISSION_CONFIG.wildcards }, permissionCheck),
    [granted, bypass],
  );

  return { can, check };
}
