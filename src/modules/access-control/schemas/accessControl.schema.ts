import { z } from 'zod';

import { zEmail, zPersonName, zRequiredText } from '@/utils/validation/zodHelpers';

import { ROLE_LIMITS } from '../constants/accessControl.constants';

export const newRoleSchema = z.object({
  name: zRequiredText('Role name', ROLE_LIMITS.nameMax),
  description: zRequiredText('Description', ROLE_LIMITS.descriptionMax),
  copyFrom: zRequiredText('Starting permissions'),
});

export type NewRoleInput = z.input<typeof newRoleSchema>;
export type NewRoleValues = z.output<typeof newRoleSchema>;

export const inviteUserSchema = z.object({
  fullName: zPersonName('Full name'),
  email: zEmail('Work email'),
  roleId: zRequiredText('Role'),
});

export type InviteUserInput = z.input<typeof inviteUserSchema>;
export type InviteUserValues = z.output<typeof inviteUserSchema>;

export const changeRolesSchema = z.object({
  roleIds: z.array(z.string()).min(1, 'Pick at least one role'),
});

export type ChangeRolesInput = z.input<typeof changeRolesSchema>;
export type ChangeRolesValues = z.output<typeof changeRolesSchema>;
