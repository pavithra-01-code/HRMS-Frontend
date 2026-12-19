import type { StatusTone } from '@/components/common/StatusBadge';
import { PERMISSIONS } from '@/permissions/permissions';
import type { ID } from '@/types/common/common.types';

export const ORGANIZATION_ENDPOINTS = {
  chart: '/organization/chart',
  positions: '/organization/positions',
  entities: '/organization/entities',
  entity: (entityId: ID) => `/organization/entities/${entityId}`,
  locations: '/organization/locations',
  location: (locationId: ID) => `/organization/locations/${locationId}`,
  locationStatus: (locationId: ID) => `/organization/locations/${locationId}/status`,
  settings: '/organization/settings',
  profile: '/organization/settings/profile',
  departments: '/organization/settings/departments',
  department: (departmentId: ID) => `/organization/settings/departments/${departmentId}`,
  departmentStatus: (departmentId: ID) =>
    `/organization/settings/departments/${departmentId}/status`,
  grades: '/organization/settings/grades',
  grade: (gradeId: ID) => `/organization/settings/grades/${gradeId}`,
} as const;

export const ORGANIZATION_ROUTES = {
  chart: '/organization/chart',
  entities: '/organization/entities',
  settings: '/settings/organization',
} as const;

export const ORGANIZATION_VIEW_PERMISSIONS = [
  PERMISSIONS.ORGANIZATION.VIEW,
  PERMISSIONS.ORGANIZATION.MANAGE,
] as const;

export const ORG_TABS = { CHART: 'chart', POSITIONS: 'positions' } as const;

/** Zoom steps of the chart canvas, as CSS zoom factors. */
export const ORG_ZOOM = { min: 0.5, max: 1.25, step: 0.125, initial: 1 } as const;
/** Drag timings: hover on a collapsed manager to open it, and how long a moved card stays marked. */
export const ORG_DRAG = { openOnHoverMs: 700, landedMs: 2600 } as const;
/** Team members listed under a manager before "Show all". */
export const ORG_TEAM_PREVIEW = 5;

export const POSITION_STATUSES = ['OPEN', 'FILLED', 'FROZEN'] as const;
export type PositionStatus = (typeof POSITION_STATUSES)[number];

export const POSITION_STATUS_META: Record<PositionStatus, { label: string; tone: StatusTone }> = {
  OPEN: { label: 'Open', tone: 'warning' },
  FILLED: { label: 'Filled', tone: 'success' },
  FROZEN: { label: 'Frozen', tone: 'neutral' },
};

export const MAX_BUDGETED_HEADCOUNT = 50;
