import type { QueryClient } from '@tanstack/react-query';
import { RouterProvider } from 'react-router';

import { AppProviders } from './providers/AppProviders';
import type { AppRouter } from './router/routeConfig';

interface AppProps {
  router: AppRouter;
  queryClient: QueryClient;
}

export function App({ router, queryClient }: AppProps) {
  return (
    <AppProviders queryClient={queryClient}>
      <RouterProvider router={router} />
    </AppProviders>
  );
}
