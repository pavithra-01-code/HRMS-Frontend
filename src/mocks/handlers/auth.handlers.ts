import { AUTH_ENDPOINTS } from '@/services/auth/auth.service';
import type { LoginRequest } from '@/types/auth/auth.types';

import { MOCK_USERS } from '../data/users';
import { MockHttpError, type MockRoute } from '../mockServer';

import { mockSession, requireUser, toSessionPayload } from './session';

export const authHandlers: MockRoute[] = [
  {
    method: 'POST',
    path: AUTH_ENDPOINTS.login,
    handler: ({ body }) => {
      const { email, password } = body as LoginRequest;
      const user = MOCK_USERS.find(
        (candidate) => candidate.email === email?.toLowerCase() && candidate.password === password,
      );
      if (!user) {
        throw new MockHttpError(401, {
          code: 'INVALID_CREDENTIALS',
          message: 'The email or password is incorrect.',
        });
      }
      mockSession.start(user);
      return { data: toSessionPayload(user) };
    },
  },
  {
    method: 'POST',
    path: AUTH_ENDPOINTS.refresh,
    handler: () => {
      const user = mockSession.current();
      if (!user) throw new MockHttpError(401, { code: 'NO_SESSION', message: 'No active session' });
      return { data: toSessionPayload(user) };
    },
  },
  {
    method: 'POST',
    path: AUTH_ENDPOINTS.logout,
    handler: () => {
      mockSession.end();
      return { status: 204 };
    },
  },
  {
    method: 'GET',
    path: AUTH_ENDPOINTS.me,
    handler: (request) => ({ data: toSessionPayload(requireUser(request)) }),
  },
  {
    method: 'POST',
    path: AUTH_ENDPOINTS.forgotPassword,
    handler: () => ({ status: 202 }),
  },
  {
    method: 'POST',
    path: AUTH_ENDPOINTS.resetPassword,
    handler: ({ body }) => {
      const payload = body as { token?: string; newPassword?: string; confirmPassword?: string };
      if (!payload.token?.trim()) {
        throw new MockHttpError(400, {
          code: 'INVALID_TOKEN',
          message: 'Reset link is invalid or has expired.',
        });
      }
      if (!payload.newPassword || payload.newPassword.length < 8) {
        throw new MockHttpError(400, {
          code: 'WEAK_PASSWORD',
          message: 'Password must be at least 8 characters.',
        });
      }
      if (payload.newPassword !== payload.confirmPassword) {
        throw new MockHttpError(400, {
          code: 'PASSWORD_MISMATCH',
          message: 'Passwords do not match.',
        });
      }
      return { status: 200 };
    },
  },
];
