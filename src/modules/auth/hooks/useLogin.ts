import { useApiMutation } from '@/hooks/api/useApiMutation';
import { sessionService } from '@/services/auth/session.service';

export function useLogin() {
  return useApiMutation({
    mutationFn: sessionService.login,
    errorTitle: 'Sign-in failed',
  });
}
