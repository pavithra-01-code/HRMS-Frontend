import { Shield, UserRound, Users } from 'lucide-react';

import type { RoleScreen } from '../../role.types';

/** Access Control screens — Roles & Permissions first, then Users. */
export const ACCESS_SCREENS = {
  myProfile: {
    key: 'sa.my-profile',
    code: 'SA-12',
    title: 'My Profile',
    path: '/ops/profile',
    icon: UserRound,
    load: () => import('../my-space/MyProfile'),
  },
  roles: {
    key: 'sa.roles',
    code: 'SA-X3',
    title: 'Access Control',
    path: '/ops/access/roles',
    icon: Shield,
    load: () => import('./RolePermissionsPage'),
  },
  users: {
    key: 'sa.users',
    code: 'SA-X1',
    title: 'Access Control',
    path: '/ops/access/users',
    icon: Users,
    load: () => import('./UsersPage'),
  },
  /** Legacy bookmark — redirects to Roles & Permissions. */
  catalogue: {
    key: 'sa.permissions-catalogue',
    code: 'SA-X5',
    title: 'Access Control',
    path: '/ops/access/catalogue',
    icon: Shield,
    load: () => import('./PermissionsCataloguePage'),
  },
  modules: {
    key: 'sa.modules',
    code: 'SA-X6',
    title: 'Access Control',
    path: '/ops/access/modules',
    icon: Shield,
    load: () => import('./ModulesPage'),
  },
} as const satisfies Record<string, RoleScreen>;
