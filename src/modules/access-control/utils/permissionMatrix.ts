import type { Permission } from '@/permissions/permission.types';
import { PERMISSIONS } from '@/permissions/permissions';

import {
  PERMISSION_RESOURCE_LABELS,
  type PermissionResource,
} from '../constants/accessControl.constants';

export interface PermissionAction {
  permission: Permission;
  label: string;
}

export interface PermissionGroup {
  resource: PermissionResource;
  label: string;
  actions: PermissionAction[];
}

/** "VIEW_ALL" becomes "View all". */
export function actionLabel(key: string): string {
  const text = key.toLowerCase().replaceAll('_', ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** The permission catalogue as matrix rows: one group per resource, its actions as columns. */
export const PERMISSION_GROUPS: readonly PermissionGroup[] = (
  Object.keys(PERMISSIONS) as PermissionResource[]
).map((resource) => ({
  resource,
  label: PERMISSION_RESOURCE_LABELS[resource],
  actions: Object.entries<Permission>(PERMISSIONS[resource]).map(([key, permission]) => ({
    permission,
    label: actionLabel(key),
  })),
}));

export const PERMISSION_CATALOGUE: readonly Permission[] = PERMISSION_GROUPS.flatMap((group) =>
  group.actions.map((action) => action.permission),
);

const CATALOGUE_ORDER = new Map(
  PERMISSION_CATALOGUE.map((permission, index) => [permission, index]),
);
const LABELS = new Map(
  PERMISSION_GROUPS.flatMap((group) =>
    group.actions.map((action) => [action.permission, `${group.label} · ${action.label}`] as const),
  ),
);

export const isKnownPermission = (value: string): value is Permission =>
  CATALOGUE_ORDER.has(value as Permission);

/** "Payroll · Process" for "payroll.process". */
export const permissionLabel = (permission: Permission) => LABELS.get(permission) ?? permission;

/** Deduplicated, in catalogue order. */
export function sortPermissions(permissions: Iterable<Permission>): Permission[] {
  return [...new Set(permissions)].sort(
    (a, b) =>
      (CATALOGUE_ORDER.get(a) ?? Number.MAX_SAFE_INTEGER) -
      (CATALOGUE_ORDER.get(b) ?? Number.MAX_SAFE_INTEGER),
  );
}

export interface PermissionDiff {
  added: Permission[];
  removed: Permission[];
}

/** What changed between two versions of a role's permissions. */
export function permissionDiff(
  before: readonly Permission[],
  after: readonly Permission[],
): PermissionDiff {
  const previous = new Set(before);
  const next = new Set(after);
  return {
    added: sortPermissions(after.filter((permission) => !previous.has(permission))),
    removed: sortPermissions(before.filter((permission) => !next.has(permission))),
  };
}

export const diffSize = (diff: PermissionDiff) => diff.added.length + diff.removed.length;

export const GROUP_SELECTIONS = ['ALL', 'SOME', 'NONE'] as const;
export type GroupSelection = (typeof GROUP_SELECTIONS)[number];

export function groupSelection(
  granted: ReadonlySet<Permission>,
  group: PermissionGroup,
): GroupSelection {
  const count = group.actions.filter((action) => granted.has(action.permission)).length;
  if (count === 0) return 'NONE';
  return count === group.actions.length ? 'ALL' : 'SOME';
}

/** Value for a tri-state checkbox. */
export const selectionChecked = (selection: GroupSelection): boolean | 'indeterminate' =>
  selection === 'SOME' ? 'indeterminate' : selection === 'ALL';

/** "Select all" on a group: clears a fully selected group, otherwise selects every action. */
export function toggleGroup(granted: readonly Permission[], group: PermissionGroup): Permission[] {
  const groupPermissions = group.actions.map((action) => action.permission);
  if (groupSelection(new Set(granted), group) === 'ALL') {
    const drop = new Set(groupPermissions);
    return granted.filter((permission) => !drop.has(permission));
  }
  return sortPermissions([...granted, ...groupPermissions]);
}

export function setPermission(
  granted: readonly Permission[],
  permission: Permission,
  on: boolean,
): Permission[] {
  return on
    ? sortPermissions([...granted, permission])
    : granted.filter((item) => item !== permission);
}

export const roleLevelLabel = (level: number | null) => (level === null ? 'Custom' : `L${level}`);
