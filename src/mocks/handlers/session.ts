import type { Permission } from '@/permissions/permission.types';
import { hasPermission } from '@/permissions/permissions';
import type { SessionPayload } from '@/types/auth/auth.types';

import { MOCK_USERS, type MockUser } from '../data/users';
import { MockHttpError, type MockRequest } from '../mockServer';

/** Stands in for the httpOnly refresh cookie: survives reloads, cleared on logout. */
const SESSION_KEY = 'hrms:mock:session';
const TOKEN_PREFIX = 'mock-token.';

export const mockSession = {
  start(user: MockUser) {
    sessionStorage.setItem(SESSION_KEY, user.email);
  },
  current(): MockUser | undefined {
    const email = sessionStorage.getItem(SESSION_KEY);
    return MOCK_USERS.find((user) => user.email === email);
  },
  end() {
    sessionStorage.removeItem(SESSION_KEY);
  },
};

export function toSessionPayload({
  password: _password,
  permissions,
  departmentId: _departmentId,
  teamMemberIds: _teamMemberIds,
  ...user
}: MockUser): SessionPayload {
  return {
    accessToken: `${TOKEN_PREFIX}${btoa(user.email)}`,
    user: { ...user, permissions },
    permissions,
  };
}

/** Resolves the user from the bearer token, like the backend's auth middleware. */
export function requireUser(request: MockRequest): MockUser {
  const header = request.headers.get('Authorization');
  const token = typeof header === 'string' ? header.replace(/^Bearer /, '') : '';
  const email = token.startsWith(TOKEN_PREFIX) ? atob(token.slice(TOKEN_PREFIX.length)) : '';
  const user = MOCK_USERS.find((candidate) => candidate.email === email);
  if (!user || mockSession.current()?.email !== user.email) {
    throw new MockHttpError(401, { code: 'UNAUTHENTICATED', message: 'Session expired' });
  }
  return user;
}

export function userCan(user: MockUser, permission: Permission): boolean {
  return hasPermission({ granted: new Set(user.permissions) }, permission);
}

/** Requires at least one of `permissions` (pass one for a single check). */
export function requirePermission(request: MockRequest, ...permissions: Permission[]): MockUser {
  const user = requireUser(request);
  if (!permissions.some((permission) => userCan(user, permission))) {
    throw new MockHttpError(403, {
      code: 'FORBIDDEN',
      message: 'You do not have permission to do this.',
    });
  }
  return user;
}
