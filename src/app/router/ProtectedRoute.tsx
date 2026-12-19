import { Navigate, Outlet, useLocation } from 'react-router';

import { RETURN_TO_PARAM, ROUTES } from '@/constants/route.constants';
import { useAuth } from '@/hooks/auth/useAuth';

/** Requires a signed-in user; otherwise sends them to sign in and back afterwards. */
export function ProtectedRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    const returnTo = `${location.pathname}${location.search}`;
    const search =
      returnTo === ROUTES.root ? '' : `?${new URLSearchParams({ [RETURN_TO_PARAM]: returnTo })}`;
    return <Navigate to={`${ROUTES.login}${search}`} replace />;
  }

  return <Outlet />;
}
