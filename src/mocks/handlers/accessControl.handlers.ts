import { differenceInMinutes } from 'date-fns';

import { ROLES, type RoleId } from '@/constants/role.constants';
import { ACCESS_CONTROL_ENDPOINTS } from '@/modules/access-control/constants/accessControl.constants';
import {
  FIELD_ACCESS_LEVELS,
  FIELD_SECURITY_LOCKED_ROLE,
  type FieldAccess,
} from '@/modules/access-control/constants/fieldSecurity.constants';
import {
  IMPERSONATION_DURATIONS,
  IMPERSONATION_LIMITS,
  TICKET_PATTERN,
} from '@/modules/access-control/constants/impersonation.constants';
import type {
  AccessRole,
  AccessUser,
  InviteUserPayload,
  NewRolePayload,
  RolePermissionsPayload,
  UserRolesPayload,
  UserStatusPayload,
} from '@/modules/access-control/types/accessControl.types';
import type {
  FieldSecurityChange,
  FieldSecurityOverview,
  SaveFieldRulesPayload,
  SensitiveField,
} from '@/modules/access-control/types/fieldSecurity.types';
import type {
  ImpersonationSession,
  ImpersonationTarget,
  StartSessionPayload,
} from '@/modules/access-control/types/impersonation.types';
import { accessFor } from '@/modules/access-control/utils/fieldMasking';
import { sessionStatus } from '@/modules/access-control/utils/impersonation';
import {
  diffSize,
  isKnownPermission,
  permissionDiff,
  sortPermissions,
} from '@/modules/access-control/utils/permissionMatrix';
import { PERMISSIONS } from '@/permissions/permissions';

import {
  createAccessRoles,
  createAccessUsers,
  createFieldSecurityChange,
  createImpersonationSessions,
  createSensitiveFields,
} from '../data/accessControl';
import { MockHttpError, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

const { ACCESS } = PERMISSIONS;
/** Simulated pages viewed per minute while a session ran. */
const ACTIONS_PER_MINUTE = 2.5;

let roles: AccessRole[] = createAccessRoles();
let users: AccessUser[] = createAccessUsers();
let fields: SensitiveField[] = createSensitiveFields();
let lastFieldChange: FieldSecurityChange | null = createFieldSecurityChange();
let sessions: ImpersonationSession[] = createImpersonationSessions(users, (user) =>
  primaryRoleName(user.roleIds),
);

function invalid(field: string, message: string): never {
  throw new MockHttpError(422, {
    code: 'VALIDATION',
    message: 'Validation failed',
    fieldErrors: { [field]: message },
  });
}

function conflict(message: string): never {
  throw new MockHttpError(409, { code: 'CONFLICT', message });
}

function notFound(what: string): never {
  throw new MockHttpError(404, { code: 'NOT_FOUND', message: `${what} not found` });
}

const findRole = (roleId: string | undefined) =>
  roles.find((role) => role.id === roleId) ?? notFound('Role');

const findUser = (userId: string | undefined) =>
  users.find((user) => user.id === userId) ?? notFound('User');

function levelOf(roleId: RoleId): number {
  return roles.find((role) => role.id === roleId)?.level ?? Number.POSITIVE_INFINITY;
}

function primaryRoleName(roleIds: readonly RoleId[]): string {
  const [primary] = [...roleIds].sort((a, b) => levelOf(a) - levelOf(b));
  return roles.find((role) => role.id === primary)?.name ?? 'No role';
}

function withUserCounts(): AccessRole[] {
  return roles.map((role) => ({
    ...role,
    userCount: users.filter((user) => user.roleIds.includes(role.id)).length,
  }));
}

const isActiveSuperAdmin = (user: AccessUser) =>
  user.status === 'ACTIVE' && user.roleIds.includes(ROLES.SUPER_ADMIN);

function guardLastSuperAdmin(user: AccessUser) {
  if (isActiveSuperAdmin(user) && users.filter(isActiveSuperAdmin).length === 1) {
    conflict('This is the only active Super Admin. Give the role to someone else first.');
  }
}

function replaceUser(updated: AccessUser): AccessUser {
  users = users.map((user) => (user.id === updated.id ? updated : user));
  return updated;
}

const isFieldAccess = (value: unknown): value is FieldAccess =>
  FIELD_ACCESS_LEVELS.some((level) => level === value);

function fieldSecurityOverview(): FieldSecurityOverview {
  return {
    fields,
    roles: roles.map(({ id, name, builtIn }) => ({ id, name, builtIn })),
    lastChange: lastFieldChange,
  };
}

function toTarget(user: AccessUser): ImpersonationTarget {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    avatarUrl: user.avatarUrl,
    roleName: primaryRoleName(user.roleIds),
    department: user.department,
    designation: user.designation,
  };
}

const canBeImpersonated = (user: AccessUser) =>
  user.status === 'ACTIVE' && !user.roleIds.includes(ROLES.SUPER_ADMIN);

export const accessControlHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: ACCESS_CONTROL_ENDPOINTS.overview,
    handler: (request) => {
      requirePermission(request, ACCESS.MANAGE_ROLES, ACCESS.MANAGE_USERS);
      return { data: { roles: withUserCounts(), users } };
    },
  },
  {
    method: 'POST',
    path: ACCESS_CONTROL_ENDPOINTS.roles,
    handler: (request) => {
      const user = requirePermission(request, ACCESS.MANAGE_ROLES);
      const payload = request.body as NewRolePayload;
      const name = payload.name.trim();
      if (roles.some((role) => role.name.toLowerCase() === name.toLowerCase())) {
        invalid('name', 'A role with this name already exists');
      }
      const source = payload.copyFromRoleId ? findRole(payload.copyFromRoleId) : undefined;
      const now = new Date().toISOString();
      const permissions = source ? [...source.permissions] : [];
      const role: AccessRole = {
        id: `role-${Date.now()}`,
        name,
        description: payload.description.trim(),
        level: null,
        builtIn: false,
        permissions,
        userCount: 0,
        version: 1,
        updatedAt: now,
        updatedBy: user.fullName,
        history: [
          { version: 1, savedAt: now, savedBy: user.fullName, added: permissions, removed: [] },
        ],
      };
      roles = [...roles, role];
      if (source) {
        fields = fields.map((field) => ({
          ...field,
          access: { ...field.access, [role.id]: accessFor(field, source.id) },
        }));
      }
      return { status: 201, data: role };
    },
  },
  {
    method: 'PUT',
    path: ACCESS_CONTROL_ENDPOINTS.rolePermissions(':roleId'),
    handler: (request) => {
      const user = requirePermission(request, ACCESS.MANAGE_ROLES);
      const role = findRole(request.params.roleId);
      if (role.builtIn) {
        conflict('Built-in roles are read-only. Duplicate the role to customise it.');
      }
      const requested = (request.body as RolePermissionsPayload).permissions;
      if (!Array.isArray(requested) || !requested.every(isKnownPermission)) {
        conflict('Some of these permissions do not exist.');
      }
      const permissions = sortPermissions(requested);
      const diff = permissionDiff(role.permissions, permissions);
      if (!diffSize(diff)) conflict('There are no changes to save.');
      const now = new Date().toISOString();
      const version = role.version + 1;
      const updated: AccessRole = {
        ...role,
        permissions,
        version,
        updatedAt: now,
        updatedBy: user.fullName,
        history: [{ version, savedAt: now, savedBy: user.fullName, ...diff }, ...role.history],
      };
      roles = roles.map((item) => (item.id === role.id ? updated : item));
      return {
        data: {
          ...updated,
          userCount: users.filter((item) => item.roleIds.includes(role.id)).length,
        },
      };
    },
  },
  {
    method: 'POST',
    path: ACCESS_CONTROL_ENDPOINTS.invites,
    handler: (request) => {
      requirePermission(request, ACCESS.MANAGE_USERS);
      const payload = request.body as InviteUserPayload;
      const email = payload.email.trim().toLowerCase();
      if (users.some((user) => user.email.toLowerCase() === email)) {
        invalid('email', 'Someone with this email already has an account');
      }
      if (!roles.some((role) => role.id === payload.roleId)) invalid('roleId', 'Unknown role');
      const now = new Date().toISOString();
      const invited: AccessUser = {
        id: `user-invite-${Date.now()}`,
        fullName: payload.fullName.trim(),
        email,
        department: null,
        designation: null,
        roleIds: [payload.roleId],
        status: 'INVITED',
        mfaEnabled: false,
        lastLoginAt: null,
        invitedAt: now,
      };
      users = [invited, ...users];
      return { status: 201, data: invited };
    },
  },
  {
    method: 'PUT',
    path: ACCESS_CONTROL_ENDPOINTS.userRoles(':userId'),
    handler: (request) => {
      const admin = requirePermission(request, ACCESS.MANAGE_USERS);
      const user = findUser(request.params.userId);
      const { roleIds } = request.body as UserRolesPayload;
      if (!Array.isArray(roleIds) || roleIds.length === 0) {
        invalid('roleIds', 'Pick at least one role');
      }
      if (!roleIds.every((roleId) => roles.some((role) => role.id === roleId))) {
        invalid('roleIds', 'Unknown role');
      }
      if (!roleIds.includes(ROLES.SUPER_ADMIN)) {
        if (user.id === admin.id && user.roleIds.includes(ROLES.SUPER_ADMIN)) {
          conflict('You cannot remove your own Super Admin role.');
        }
        guardLastSuperAdmin(user);
      }
      return { data: replaceUser({ ...user, roleIds: [...new Set(roleIds)] }) };
    },
  },
  {
    method: 'POST',
    path: ACCESS_CONTROL_ENDPOINTS.userMfaReset(':userId'),
    handler: (request) => {
      requirePermission(request, ACCESS.MANAGE_USERS);
      const user = findUser(request.params.userId);
      if (!user.mfaEnabled) conflict(`${user.fullName} has not set up MFA yet.`);
      return { data: replaceUser({ ...user, mfaEnabled: false }) };
    },
  },
  {
    method: 'PATCH',
    path: ACCESS_CONTROL_ENDPOINTS.userStatus(':userId'),
    handler: (request) => {
      const admin = requirePermission(request, ACCESS.MANAGE_USERS);
      const user = findUser(request.params.userId);
      const { status } = request.body as UserStatusPayload;
      if (status === 'SUSPENDED') {
        if (user.id === admin.id) conflict('You cannot suspend your own account.');
        if (user.status === 'SUSPENDED') conflict(`${user.fullName} is already suspended.`);
        guardLastSuperAdmin(user);
      } else if (user.status !== 'SUSPENDED') {
        conflict(`${user.fullName} is not suspended.`);
      }
      return { data: replaceUser({ ...user, status }) };
    },
  },
  {
    method: 'GET',
    path: ACCESS_CONTROL_ENDPOINTS.fieldSecurity,
    handler: (request) => {
      requirePermission(request, ACCESS.MANAGE_FIELD_SECURITY);
      return { data: fieldSecurityOverview() };
    },
  },
  {
    method: 'PUT',
    path: ACCESS_CONTROL_ENDPOINTS.fieldSecurity,
    handler: (request) => {
      const user = requirePermission(request, ACCESS.MANAGE_FIELD_SECURITY);
      const { rules } = request.body as SaveFieldRulesPayload;
      if (!Array.isArray(rules) || rules.length === 0) conflict('There are no changes to save.');
      const changedLabels: string[] = [];
      let changedCells = 0;
      const updates = new Map<string, SensitiveField>();
      for (const rule of rules) {
        const field =
          fields.find((item) => item.key === rule.fieldKey) ?? notFound(`Field ${rule.fieldKey}`);
        const access: SensitiveField['access'] = {};
        for (const [roleId, level] of Object.entries(rule.access)) {
          if (!roles.some((role) => role.id === roleId)) conflict(`Unknown role ${roleId}.`);
          if (!isFieldAccess(level)) conflict(`Unknown access level for ${field.label}.`);
          access[roleId] = roleId === FIELD_SECURITY_LOCKED_ROLE ? 'EDIT' : level;
        }
        const updated = { ...field, access };
        const cells = roles.filter(
          (role) => accessFor(field, role.id) !== accessFor(updated, role.id),
        ).length;
        if (cells) {
          changedCells += cells;
          changedLabels.push(field.label);
          updates.set(field.key, updated);
        }
      }
      if (!changedCells) conflict('There are no changes to save.');
      fields = fields.map((field) => updates.get(field.key) ?? field);
      const [first, second, ...rest] = changedLabels;
      const named = [first, second].filter(Boolean).join(', ');
      lastFieldChange = {
        at: new Date().toISOString(),
        by: user.fullName,
        summary: `${changedCells} access ${changedCells === 1 ? 'rule' : 'rules'} changed on ${named}${rest.length ? ` and ${rest.length} more` : ''}`,
      };
      return { data: fieldSecurityOverview() };
    },
  },
  {
    method: 'GET',
    path: ACCESS_CONTROL_ENDPOINTS.impersonation,
    handler: (request) => {
      const admin = requirePermission(request, ACCESS.IMPERSONATE);
      const targets = users
        .filter((user) => canBeImpersonated(user) && user.id !== admin.id)
        .map(toTarget);
      return { data: { targets, sessions } };
    },
  },
  {
    method: 'POST',
    path: ACCESS_CONTROL_ENDPOINTS.impersonationSessions,
    handler: (request) => {
      const admin = requirePermission(request, ACCESS.IMPERSONATE);
      const payload = request.body as StartSessionPayload;
      const target = findUser(payload.targetUserId);
      const now = new Date();
      if (target.id === admin.id) conflict('You cannot impersonate yourself.');
      if (!canBeImpersonated(target)) {
        conflict(
          `${target.fullName} cannot be impersonated: Super Admins and inactive accounts are excluded.`,
        );
      }
      if (
        sessions.some(
          (session) => session.adminId === admin.id && sessionStatus(session, now) === 'ACTIVE',
        )
      ) {
        conflict('End your current session before starting another one.');
      }
      const reason = payload.reason.trim();
      if (reason.length < IMPERSONATION_LIMITS.reasonMin) {
        invalid('reason', `Explain why in at least ${IMPERSONATION_LIMITS.reasonMin} characters`);
      }
      const ticketRef = payload.ticketRef?.trim().toUpperCase() || null;
      if (ticketRef && !TICKET_PATTERN.test(ticketRef)) {
        invalid('ticketRef', 'Use a ticket reference like HD-1042');
      }
      if (!IMPERSONATION_DURATIONS.map(Number).includes(payload.durationMinutes)) {
        invalid('duration', 'Pick 15, 30 or 60 minutes');
      }
      if (!payload.acknowledged) {
        invalid('acknowledged', 'Confirm that the session is recorded and the user is notified');
      }
      const session: ImpersonationSession = {
        id: `imp-session-${Date.now()}`,
        adminId: admin.id,
        adminName: admin.fullName,
        adminAvatarUrl: admin.avatarUrl,
        target: {
          id: target.id,
          fullName: target.fullName,
          avatarUrl: target.avatarUrl,
          roleName: primaryRoleName(target.roleIds),
        },
        reason,
        ticketRef,
        startedAt: now.toISOString(),
        durationMinutes: payload.durationMinutes,
        endedAt: null,
        actionsCount: 0,
      };
      sessions = [session, ...sessions];
      return { status: 201, data: session };
    },
  },
  {
    method: 'POST',
    path: ACCESS_CONTROL_ENDPOINTS.impersonationEnd(':sessionId'),
    handler: (request) => {
      requirePermission(request, ACCESS.IMPERSONATE);
      const session =
        sessions.find((item) => item.id === request.params.sessionId) ?? notFound('Session');
      const now = new Date();
      if (sessionStatus(session, now) !== 'ACTIVE') conflict('This session is already over.');
      const minutes = differenceInMinutes(now, new Date(session.startedAt));
      const ended: ImpersonationSession = {
        ...session,
        endedAt: now.toISOString(),
        actionsCount: Math.max(session.actionsCount, Math.round(minutes * ACTIONS_PER_MINUTE) + 1),
      };
      sessions = sessions.map((item) => (item.id === session.id ? ended : item));
      return { data: ended };
    },
  },
];
