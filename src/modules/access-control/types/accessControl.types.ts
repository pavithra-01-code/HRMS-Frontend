import type { RoleId } from '@/constants/role.constants';
import type { Permission } from '@/permissions/permission.types';
import type { ID } from '@/types/common/common.types';

import type { UserStatus } from '../constants/accessControl.constants';

export interface RoleChange {
  version: number;
  savedAt: string;
  savedBy: string;
  added: Permission[];
  removed: Permission[];
}

export interface AccessRole {
  id: RoleId;
  name: string;
  description: string;
  /** L0 (widest) → L4 for built-in roles; null for custom roles. */
  level: number | null;
  builtIn: boolean;
  permissions: Permission[];
  userCount: number;
  version: number;
  updatedAt: string;
  updatedBy: string;
  /** Newest first. */
  history: RoleChange[];
}

export interface AccessUser {
  id: ID;
  fullName: string;
  email: string;
  avatarUrl?: string;
  department: string | null;
  designation: string | null;
  roleIds: RoleId[];
  status: UserStatus;
  mfaEnabled: boolean;
  lastLoginAt: string | null;
  invitedAt: string | null;
}

export interface AccessOverview {
  roles: AccessRole[];
  users: AccessUser[];
}

export interface NewRolePayload {
  name: string;
  description: string;
  copyFromRoleId?: RoleId;
}

export interface RolePermissionsPayload {
  permissions: Permission[];
}

export interface InviteUserPayload {
  fullName: string;
  email: string;
  roleId: RoleId;
}

export interface UserRolesPayload {
  roleIds: RoleId[];
}

export interface UserStatusPayload {
  status: Exclude<UserStatus, 'INVITED'>;
}
