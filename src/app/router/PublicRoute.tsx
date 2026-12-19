import { Navigate, Outlet, useSearchParams } from 'react-router';

import { RETURN_TO_PARAM, ROUTES } from '@/constants/route.constants';
import { useAuth } from '@/hooks/auth/useAuth';
import { getSafeReturnPath } from '@/utils/security/safeUrl';

/** Sign-in pages: users who already have a session continue into the app. */
export function PublicRoute() {
  const { isAuthenticated } = useAuth();
  const [searchParams] = useSearchParams();

  if (isAuthenticated) {
    return (
      <Navigate to={getSafeReturnPath(searchParams.get(RETURN_TO_PARAM), ROUTES.root)} replace />
    );
  }

  return <Outlet />;
}
