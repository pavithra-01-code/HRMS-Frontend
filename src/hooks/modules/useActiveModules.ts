import { useMemo } from 'react';

import { PERMISSION_CONFIG } from '@/config/permissionConfig';
import { getActiveModules } from '@/config/moduleRegistry';
import { useClientStore } from '@/stores/client/client.store';
import { usePermissionStore } from '@/stores/permission/permission.store';

export function useActiveModules() {
  const clientConfig = useClientStore((state) => state.config);
  const flags = useClientStore((state) => state.flags);
  const granted = usePermissionStore((state) => state.granted);
  const bypass = usePermissionStore((state) => state.bypass);

  return useMemo(
    () =>
      getActiveModules({
        clientConfig,
        flags,
        permissions: { granted, bypass, wildcards: PERMISSION_CONFIG.wildcards },
      }),
    [clientConfig, flags, granted, bypass],
  );
}
