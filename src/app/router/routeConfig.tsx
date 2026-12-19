import { createBrowserRouter, type RouteObject } from 'react-router';

import { NoPermissionState } from '@/components/feedback/NoPermissionState';
import { NotFoundState } from '@/components/feedback/NotFoundState';
import { RouteErrorBoundary } from '@/components/feedback/RouteErrorBoundary';
import type { AppRouteHandle, ModuleManifest } from '@/config/module.types';
import { ROUTES } from '@/constants/route.constants';
import { AuthLayout } from '@/layouts/AuthLayout/AuthLayout';
import { AuthenticatedShell } from './AuthenticatedShell';
import { authRoutes } from '@/modules/auth';
import { candidatePortalRoutes } from '@/modules/candidate-portal/routes/candidate-portal.routes';
import { globalOnboardingPortalRoutes } from '@/modules/global-onboarding/routes/globalOnboardingPortal.routes';

import { HomeRedirect } from './HomeRedirect';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicRoute } from './PublicRoute';
import { buildRoleScreenRoutes } from './roleScreenRoutes';
import { RouteAccessGate } from './RouteAccessGate';

/**
 * Loads the route definitions of the modules available to this client. Each module's routes are
 * wrapped in a pathless route whose handle requires the module's access permissions.
 */
export async function loadModuleRoutes(modules: readonly ModuleManifest[]): Promise<RouteObject[]> {
  const loaded = await Promise.all(
    modules.map(async (module): Promise<RouteObject | null> => {
      if (!module.routes) return null;
      const { default: children } = await module.routes();
      return {
        id: `module:${module.key}`,
        handle: { anyOf: module.accessPermissions } satisfies AppRouteHandle,
        children,
      };
    }),
  );
  return loaded.filter((route): route is RouteObject => route !== null);
}

export function createAppRouter(moduleRoutes: RouteObject[]) {
  return createBrowserRouter([
    {
      errorElement: <RouteErrorBoundary />,
      children: [
        // Candidate portal routes (public, no auth layout)
        ...candidatePortalRoutes,
        ...globalOnboardingPortalRoutes,
        {
          element: <PublicRoute />,
          children: [{ element: <AuthLayout />, children: authRoutes }],
        },
        {
          element: <ProtectedRoute />,
          children: [
            {
              element: <AuthenticatedShell />,
              children: [
                {
                  errorElement: <RouteErrorBoundary />,
                  children: [
                    { index: true, element: <HomeRedirect /> },
                    { path: ROUTES.forbidden, element: <NoPermissionState /> },
                    { element: <RouteAccessGate />, children: moduleRoutes },
                    ...buildRoleScreenRoutes(),
                    { path: '*', element: <NotFoundState /> },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ]);
}

export type AppRouter = ReturnType<typeof createAppRouter>;
