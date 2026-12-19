import { useEmsMenuStore } from '@/modules/ems/emsMenuStore';

import { useAuthStore } from './auth/auth.store';
import { useBackTrailStore } from './navigation/backTrail.store';
import { useNotificationStore } from './notification/notification.store';
import { usePermissionStore } from './permission/permission.store';

/**
 * Clears every store that holds session-specific state. Called on logout.
 * UI preferences (ui.store) and the resolved client config are deliberately kept.
 */
export function resetSessionStores(): void {
  useAuthStore.getState().reset();
  usePermissionStore.getState().reset();
  useEmsMenuStore.getState().reset();
  useNotificationStore.getState().reset();
  useBackTrailStore.getState().reset();
}
