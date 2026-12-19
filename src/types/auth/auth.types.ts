import type { RoleId } from '@/constants/role.constants';
import type { ID } from '@/types/common/common.types';

export type AuthStatus = 'idle' | 'authenticated' | 'anonymous';

export interface AuthorizedEntity {
  companyId: string;
  companyName: string;
  legalEntityId?: string | null;
  legalEntityName?: string | null;
  countryCode?: string | null;
  userId: string;
}

export interface AuthUser {
  id: ID;
  employeeId?: ID;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  avatarUrl?: string;
  companyId: string;
  companyName: string;
  isSystemAdmin: boolean;
  isSelfServiceOnly?: boolean;
  isLineManagerOnly?: boolean;
  roles: RoleId[];
  permissions: string[];
  globalIdentityId?: string | null;
  legalEntityId?: string | null;
  legalEntityName?: string | null;
  countryCode?: string | null;
  availableEntities?: AuthorizedEntity[];
}

export interface LoginRequest {
  email: string;
  password: string;
}

/** Returned by login, refresh and /auth/me. Permissions are computed by the backend. */
export interface SessionPayload {
  accessToken: string;
  expiresUtc?: string;
  user: AuthUser;
  permissions?: string[]; // Kept for compatibility, but user.permissions is the source
  requiresEntitySelection?: boolean;
  selectionToken?: string;
  availableEntities?: AuthorizedEntity[];
}
