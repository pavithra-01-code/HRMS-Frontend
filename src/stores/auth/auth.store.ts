import { create } from 'zustand';

import type { AuthStatus, AuthUser } from '@/types/auth/auth.types';

interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  setAuthenticated: (user: AuthUser) => void;
  setAnonymous: () => void;
  reset: () => void;
}

const initialState = { status: 'idle' as AuthStatus, user: null };

/** Session identity only. The access token lives in memory in services/auth/tokenManager. */
export const useAuthStore = create<AuthState>()((set) => ({
  ...initialState,
  setAuthenticated: (user) => set({ status: 'authenticated', user }),
  setAnonymous: () => set({ status: 'anonymous', user: null }),
  reset: () => set(initialState),
}));
