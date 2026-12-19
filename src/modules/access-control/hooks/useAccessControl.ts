import { useQuery, useQueryClient } from '@tanstack/react-query';

import type { RoleId } from '@/constants/role.constants';
import { useApiMutation } from '@/hooks/api/useApiMutation';
import type { Permission } from '@/permissions/permission.types';

import { accessControlKeys, accessControlQueries } from '../queries/accessControl.queries';
import { accessControlService } from '../services/accessControl.service';
import type {
  AccessRole,
  AccessUser,
  InviteUserPayload,
  NewRolePayload,
  UserStatusPayload,
} from '../types/accessControl.types';

export function useAccessOverview() {
  return useQuery(accessControlQueries.overview());
}

/** Roles feed field-level security and impersonation too, so refresh the whole module. */
function useInvalidateAccess() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: accessControlKeys.all });
}

export function useCreateRole() {
  const invalidate = useInvalidateAccess();
  return useApiMutation<AccessRole, NewRolePayload>({
    mutationFn: accessControlService.createRole,
    successMessage: (role) =>
      `${role.name} created with ${role.permissions.length} ${role.permissions.length === 1 ? 'permission' : 'permissions'}`,
    errorTitle: 'Could not create the role',
    onSuccess: invalidate,
  });
}

export function useSaveRolePermissions() {
  const invalidate = useInvalidateAccess();
  return useApiMutation<AccessRole, { role: AccessRole; permissions: Permission[] }>({
    mutationFn: ({ role, permissions }) =>
      accessControlService.saveRolePermissions(role.id, { permissions }),
    successMessage: (role) =>
      `${role.name} v${role.version} saved; ${role.userCount} ${role.userCount === 1 ? 'user gets' : 'users get'} it at their next sign-in`,
    errorTitle: 'Could not save the role',
    onSuccess: invalidate,
  });
}

export function useInviteUser() {
  const invalidate = useInvalidateAccess();
  return useApiMutation<AccessUser, InviteUserPayload>({
    mutationFn: accessControlService.inviteUser,
    successMessage: (user) => `Invitation sent to ${user.email}`,
    errorTitle: 'Could not send the invitation',
    onSuccess: invalidate,
  });
}

export function useChangeUserRoles() {
  const invalidate = useInvalidateAccess();
  return useApiMutation<AccessUser, { user: AccessUser; roleIds: RoleId[] }>({
    mutationFn: ({ user, roleIds }) => accessControlService.setUserRoles(user.id, { roleIds }),
    successMessage: (user) => `Roles updated for ${user.fullName}`,
    errorTitle: 'Could not change the roles',
    onSuccess: invalidate,
  });
}

export function useResetMfa() {
  const invalidate = useInvalidateAccess();
  return useApiMutation<AccessUser, AccessUser>({
    mutationFn: (user) => accessControlService.resetMfa(user.id),
    successMessage: (user) => `${user.fullName} will set up MFA again at their next sign-in`,
    errorTitle: 'Could not reset MFA',
    onSuccess: invalidate,
  });
}

export function useSetUserStatus() {
  const invalidate = useInvalidateAccess();
  return useApiMutation<AccessUser, { user: AccessUser } & UserStatusPayload>({
    mutationFn: ({ user, status }) => accessControlService.setUserStatus(user.id, { status }),
    successMessage: (user) =>
      user.status === 'SUSPENDED'
        ? `${user.fullName} is suspended and signed out everywhere`
        : `${user.fullName} can sign in again`,
    errorTitle: 'Could not change the account status',
    onSuccess: invalidate,
  });
}
