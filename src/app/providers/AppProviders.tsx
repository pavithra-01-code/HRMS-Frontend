import type { QueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { Toaster } from '@/components/ui/sonner';
import { useResolvedTheme } from '@/hooks/ui/useResolvedTheme';

import { QueryProvider } from './QueryProvider';
import { RealtimeProvider } from './RealtimeProvider';
import { ThemeProvider } from './ThemeProvider';

function AppToaster() {
  const theme = useResolvedTheme();
  return <Toaster theme={theme} position="top-right" richColors closeButton />;
}

interface AppProvidersProps {
  queryClient: QueryClient;
  children: ReactNode;
}

export function AppProviders({ queryClient, children }: AppProvidersProps) {
  return (
    <QueryProvider client={queryClient}>
      <ThemeProvider>
        <RealtimeProvider>{children}</RealtimeProvider>
        <AppToaster />
      </ThemeProvider>
    </QueryProvider>
  );
}
