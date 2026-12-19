import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { lazy, Suspense, useEffect, type ReactNode } from 'react';

import { env } from '@/config/environment';
import { sessionService } from '@/services/auth/session.service';

const ReactQueryDevtools =
  import.meta.env.DEV && env.VITE_QUERY_DEVTOOLS
    ? lazy(() =>
        import('@tanstack/react-query-devtools').then((m) => ({ default: m.ReactQueryDevtools })),
      )
    : null;

interface QueryProviderProps {
  client: QueryClient;
  children: ReactNode;
}

export function QueryProvider({ client, children }: QueryProviderProps) {
  // Cached data belongs to the signed-in user; never let it outlive the session.
  useEffect(() => sessionService.onSessionEnd(() => client.clear()), [client]);
  useEffect(() => sessionService.onEntityChanged(() => client.clear()), [client]);

  return (
    <QueryClientProvider client={client}>
      {children}
      {ReactQueryDevtools && (
        <Suspense fallback={null}>
          <ReactQueryDevtools buttonPosition="bottom-left" />
        </Suspense>
      )}
    </QueryClientProvider>
  );
}
