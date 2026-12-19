import type { PERMISSIONS } from './permissions';

type ValueOf<T> = T[keyof T];

export type Permission = ValueOf<{
  [Resource in keyof typeof PERMISSIONS]: ValueOf<(typeof PERMISSIONS)[Resource]>;
}>;

export interface PermissionCheck {
  permission?: Permission;
  anyOf?: readonly Permission[];
  allOf?: readonly Permission[];
}
