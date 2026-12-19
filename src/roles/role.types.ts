import type { LucideIcon } from 'lucide-react';
import type { ComponentType } from 'react';

import type { BuiltInRoleId } from '@/constants/role.constants';
import type { Permission } from '@/permissions/permission.types';
import type { WILDCARD_ALL } from '@/permissions/permissions';
import type { DashboardPlacement, NavigationLayout } from '@/types/client/client.types';

/**
 * A designed screen whose module is not built yet. It is routed and shown in the sidebar to the
 * roles that list it; when its module ships, the module's nav item and route replace it.
 */
export interface RoleScreen {
  /** "<role-folder>.<screen>"; sidebars reference it like a module nav item key. */
  key: string;
  /** Design code from docs/product/screen-map.md, e.g. "HR-7". */
  code: string;
  title: string;
  /** Target route from the screen map. Roles may share a path (e.g. "/inbox"). */
  path: string;
  icon: LucideIcon;
  load: () => Promise<{ default: ComponentType }>;
  /** Optional permissions that allow custom roles (without a built-in role match) to open this screen. */
  anyOf?: readonly Permission[];
}

/**
 * Everything the product defines for one built-in role. A role decides who it is, what it may do
 * by default, which designed screens it opens, and how its home and sidebar look.
 */
export interface RoleDefinition {
  id: BuiltInRoleId;
  name: string;
  /** L0 (widest access) → L4. A user's primary role is their lowest-level role. */
  level: number;
  /**
   * Default grants. The backend owns real grants; these are the reference for backend
   * seeding, the development mock API and E2E fixtures.
   */
  permissions: ReadonlyArray<Permission | typeof WILDCARD_ALL>;
  /** Designed screens not yet built by a module that this role opens. */
  screens: readonly RoleScreen[];
  /** Product-default home and sidebar; clients override it in `navigation.layouts`. */
  navigation: NavigationLayout;
  /** Product-default home widgets; clients override them in `dashboard.layouts`. */
  dashboard: DashboardPlacement[];
}
