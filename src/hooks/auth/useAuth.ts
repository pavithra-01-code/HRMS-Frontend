import { useAuthStore } from '@/stores/auth/auth.store';

export function useAuth() {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  return { status, user, isAuthenticated: status === 'authenticated' };
}
