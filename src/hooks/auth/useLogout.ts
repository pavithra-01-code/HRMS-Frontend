import { useCallback } from 'react';
import { useNavigate } from 'react-router';

import { ROUTES } from '@/constants/route.constants';
import { sessionService } from '@/services/auth/session.service';

/** Signs out on the server (best effort), clears local session state and goes to the login page. */
export function useLogout() {
  const navigate = useNavigate();

  return useCallback(async () => {
    await sessionService.logout().catch(() => undefined);
    navigate(ROUTES.login, { replace: true });
  }, [navigate]);
}
