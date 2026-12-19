import { accessApi } from '@/services/hrms/access';
import type { Permission } from '@/permissions/permission.types';
import type { ID } from '@/types/common/common.types';

import type {
  AccessOverview,
  AccessRole,
  AccessUser,
  InviteUserPayload,
  NewRolePayload,
  RolePermissionsPayload,
  UserRolesPayload,
  UserStatusPayload,
} from '../types/accessControl.types';
import type { FieldSecurityOverview, SaveFieldRulesPayload } from '../types/fieldSecurity.types';
import type {
  ImpersonationOverview,
  ImpersonationSession,
  StartSessionPayload,
} from '../types/impersonation.types';

function emptyRole(partial: Partial<AccessRole> & Pick<AccessRole, 'id' | 'name'>): AccessRole {
  return {
    description: '',
    level: null,
    builtIn: false,
    permissions: [],
    userCount: 0,
    version: 1,
    updatedAt: new Date().toISOString(),
    updatedBy: 'System',
    history: [],
    ...partial,
  };
}

function emptyUser(partial: Partial<AccessUser> & Pick<AccessUser, 'id' | 'fullName' | 'email'>): AccessUser {
  return {
    department: null,
    designation: null,
    roleIds: [],
    status: 'ACTIVE',
    mfaEnabled: false,
    lastLoginAt: null,
    invitedAt: null,
    ...partial,
  };
}

export const accessControlService = {
  overview: async (): Promise<AccessOverview> => {
    const [matrix, usersPage] = await Promise.all([
      accessApi.matrix(),
      accessApi.users({ pageNumber: 1, pageSize: 200 }),
    ]);

    const codeById = new Map(matrix.permissions.map((p) => [p.id, p.code as Permission]));

    const roles: AccessRole[] = matrix.roles.map((role) =>
      emptyRole({
        id: role.id,
        name: role.name,
        builtIn: role.isSystem,
        permissions: role.permissionIds
          .map((id) => codeById.get(id))
          .filter((code): code is Permission => Boolean(code)),
        userCount: usersPage.items.filter((u) => u.roleId === role.id || u.roleName === role.name)
          .length,
      }),
    );

    const users: AccessUser[] = usersPage.items.map((user) =>
      emptyUser({
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        roleIds: user.roleId ? [user.roleId] : [],
        status: user.isActive ? 'ACTIVE' : 'SUSPENDED',
        invitedAt: user.createdDate,
      }),
    );

    return { roles, users };
  },

  createRole: async (payload: NewRolePayload): Promise<AccessRole> => {
    const matrix = await accessApi.matrix();
    const source = payload.copyFromRoleId
      ? matrix.roles.find((role) => role.id === payload.copyFromRoleId)
      : undefined;
    const created = await accessApi.createRole({
      name: payload.name,
      permissionIds: source?.permissionIds ?? [],
    });
    return emptyRole({
      id: created.id,
      name: created.name,
      description: payload.description,
      builtIn: created.isSystem,
      permissions: created.permissionIds
        .map((id) => matrix.permissions.find((p) => p.id === id)?.code as Permission | undefined)
        .filter((code): code is Permission => Boolean(code)),
    });
  },

  saveRolePermissions: async (roleId: ID, payload: RolePermissionsPayload): Promise<AccessRole> => {
    const matrix = await accessApi.matrix();
    const idByCode = new Map(matrix.permissions.map((p) => [p.code, p.id]));
    const permissionIds = payload.permissions
      .map((code) => idByCode.get(code))
      .filter((id): id is string => Boolean(id));
    const saved = await accessApi.savePermissions(String(roleId), permissionIds);
    return emptyRole({
      id: saved.id,
      name: saved.name,
      builtIn: saved.isSystem,
      permissions: payload.permissions,
    });
  },

  inviteUser: async (_payload: InviteUserPayload): Promise<AccessUser> => {
    throw new Error(
      'User invite is handled via Employees create in HRMS_OLD. Use Workforce → add employee with login.',
    );
  },

  setUserRoles: async (userId: ID, payload: UserRolesPayload): Promise<AccessUser> => {
    const detail = await accessApi.user(String(userId));
    const saved = await accessApi.saveUser(String(userId), {
      firstName: detail.firstName,
      lastName: detail.lastName,
      phone: detail.phone ?? undefined,
      roleId: payload.roleIds?.[0],
      roleIds: [...payload.roleIds],
      isActive: detail.isActive,
    });
    return emptyUser({
      id: saved.id,
      fullName: `${saved.firstName} ${saved.lastName}`.trim(),
      email: saved.email,
      roleIds: saved.roleIds ?? (saved.roleId ? [saved.roleId] : []),
      status: saved.isActive ? 'ACTIVE' : 'SUSPENDED',
    });
  },

  setUserStatus: async (userId: ID, payload: UserStatusPayload): Promise<AccessUser> => {
    const detail = await accessApi.user(String(userId));
    const saved = await accessApi.saveUser(String(userId), {
      firstName: detail.firstName,
      lastName: detail.lastName,
      phone: detail.phone ?? undefined,
      roleId: detail.roleId ?? undefined,
      roleIds: detail.roleIds,
      isActive: payload.status === 'ACTIVE',
    });
    return emptyUser({
      id: saved.id,
      fullName: `${saved.firstName} ${saved.lastName}`.trim(),
      email: saved.email,
      roleIds: saved.roleIds ?? (saved.roleId ? [saved.roleId] : []),
      status: saved.isActive ? 'ACTIVE' : 'SUSPENDED',
    });
  },

  resetMfa: async (_userId: ID): Promise<AccessUser> => {
    throw new Error('MFA reset is not available in the HRMS_OLD API surface.');
  },

};

/** Field-level security is not in the HRMS_OLD API — keep UI shells empty. */
export const fieldSecurityService = {
  overview: async (): Promise<FieldSecurityOverview> =>
    ({ entities: [], rules: [] }) as unknown as FieldSecurityOverview,
  save: async (_payload: SaveFieldRulesPayload): Promise<FieldSecurityOverview> =>
    ({ entities: [], rules: [] }) as unknown as FieldSecurityOverview,
};

/** Impersonation is not in the HRMS_OLD API — keep UI shells empty. */
export const impersonationService = {
  overview: async (): Promise<ImpersonationOverview> =>
    ({ sessions: [], candidates: [] }) as unknown as ImpersonationOverview,
  start: async (_payload: StartSessionPayload): Promise<ImpersonationSession> => {
    throw new Error('Impersonation is not available in the HRMS_OLD API surface.');
  },
  end: async (_sessionId: ID): Promise<void> => undefined,
};
