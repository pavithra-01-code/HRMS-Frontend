import { Eye, Lock, ShieldCheck } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { ACCESS_CONTROL_ROUTES } from './constants/accessControl.constants';

/** 15.1–15.4 Access Control, SA-6 Field-level Security and SA-10 Impersonate User. */
export const accessControlModule = defineModule({
  key: 'access-control',
  name: 'Access Control',
  description: 'Roles, users, field-level security and recorded impersonation.',
  basePath: ACCESS_CONTROL_ROUTES.roles,
  icon: ShieldCheck,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.ACCESS),
  accessPermissions: Object.values(PERMISSIONS.ACCESS),
  navigation: [
    {
      key: 'access-control.roles',
      label: 'Access Control',
      path: ACCESS_CONTROL_ROUTES.roles,
      icon: ShieldCheck,
      anyOf: [PERMISSIONS.ACCESS.MANAGE_ROLES, PERMISSIONS.ACCESS.MANAGE_USERS],
    },
    {
      key: 'access-control.field-security',
      label: 'Field-level Security',
      path: ACCESS_CONTROL_ROUTES.fieldSecurity,
      icon: Lock,
      permission: PERMISSIONS.ACCESS.MANAGE_FIELD_SECURITY,
    },
    {
      key: 'access-control.impersonate',
      label: 'Impersonate User',
      path: ACCESS_CONTROL_ROUTES.impersonate,
      icon: Eye,
      permission: PERMISSIONS.ACCESS.IMPERSONATE,
    },
  ],
  routes: () => import('./routes/accessControl.routes'),
});
