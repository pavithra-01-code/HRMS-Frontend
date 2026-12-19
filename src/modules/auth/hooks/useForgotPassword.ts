import { useApiMutation } from '@/hooks/api/useApiMutation';
import { authService } from '@/services/auth/auth.service';

export function useForgotPassword() {
  return useApiMutation({
    mutationFn: authService.requestPasswordReset,
    errorTitle: 'Could not send reset link',
  });
}
