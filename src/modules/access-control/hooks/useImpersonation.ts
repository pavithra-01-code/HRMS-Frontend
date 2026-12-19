import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { accessControlKeys, accessControlQueries } from '../queries/accessControl.queries';
import { impersonationService } from '../services/accessControl.service';
import type { ImpersonationSession, StartSessionPayload } from '../types/impersonation.types';

export function useImpersonation() {
  return useQuery(accessControlQueries.impersonation());
}

function useInvalidateImpersonation() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: accessControlKeys.impersonation() });
}

export function useStartImpersonation() {
  const invalidate = useInvalidateImpersonation();
  return useApiMutation<ImpersonationSession, StartSessionPayload>({
    mutationFn: impersonationService.start,
    successMessage: (session) =>
      `Read-only session as ${session.target.fullName} started for ${session.durationMinutes} minutes; it is being recorded`,
    errorTitle: 'Could not start the session',
    onSuccess: invalidate,
  });
}

export function useEndImpersonation() {
  const invalidate = useInvalidateImpersonation();
  return useApiMutation<ImpersonationSession, ImpersonationSession>({
    mutationFn: async (session) => {
      await impersonationService.end(session.id);
      return session;
    },
    successMessage: (session) => `Session as ${session.target.fullName} ended`,
    errorTitle: 'Could not end the session',
    onSuccess: invalidate,
  });
}
