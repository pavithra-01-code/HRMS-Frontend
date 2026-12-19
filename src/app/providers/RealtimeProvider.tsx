import { useQueryClient } from '@tanstack/react-query';
import { useEffect, type ReactNode } from 'react';

import { useAuth } from '@/hooks/auth/useAuth';
import { sessionService } from '@/services/auth/session.service';
import { notify } from '@/services/notification/toast.service';
import { socketManager } from '@/services/socket/socketManager';

/**
 * Owns the socket lifecycle (connected only while signed in) and the app-wide events:
 * server-side changes invalidate the matching query key root, pushes become toasts and
 * permission changes reload the session's permissions.
 */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isAuthenticated || !socketManager.isEnabled()) return;

    const unsubscribers = [
      socketManager.on('entity.changed', ({ resource }) => {
        void queryClient.invalidateQueries({ queryKey: [resource] });
      }),
      socketManager.on('notification.pushed', ({ title, body, severity }) => {
        if (severity === 'error') notify.error(new Error(body ?? title), title);
        else notify[severity](title, body);
      }),
      socketManager.on('permissions.updated', () => {
        sessionService.reloadPermissions().catch((error: unknown) => {
          notify.error(error, 'Could not refresh your permissions');
        });
      }),
    ];
    socketManager.connect();

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      socketManager.disconnect();
    };
  }, [isAuthenticated, queryClient]);

  return children;
}
