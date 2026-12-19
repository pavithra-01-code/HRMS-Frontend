import { Navigate } from 'react-router';

import { ROUTES } from '@/constants/route.constants';
import { useNavigation } from '@/hooks/modules/useNavigation';

/** "/" goes to the user's role home, else the first screen they can open. */
export function HomeRedirect() {
  const { home, groups } = useNavigation();
  const target = home?.path ?? groups[0]?.items[0]?.path ?? ROUTES.forbidden;
  return <Navigate to={target} replace />;
}
