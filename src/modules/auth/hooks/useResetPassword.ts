import { useApiMutation } from '@/hooks/api/useApiMutation';
import { authService } from '@/services/auth/auth.service';

export function useResetPassword() {
  return useApiMutation({
    mutationFn: authService.resetPassword,
    errorTitle: 'Could not reset password',
  });
}
