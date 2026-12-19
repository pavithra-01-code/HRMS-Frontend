import type { RouteObject } from 'react-router';

import { lazyPage } from '@/config/module.types';
import { ROUTES } from '@/constants/route.constants';

/** Public routes; the app shell mounts them inside the auth layout. */
export const authRoutes: RouteObject[] = [
  { path: ROUTES.login, lazy: lazyPage(() => import('../pages/LoginPage')) },
  { path: ROUTES.forgotPassword, lazy: lazyPage(() => import('../pages/ForgotPasswordPage')) },
  { path: ROUTES.resetPassword, lazy: lazyPage(() => import('../pages/ResetPasswordPage')) },
];
