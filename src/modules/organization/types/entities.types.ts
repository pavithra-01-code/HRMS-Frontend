import type { ID } from '@/types/common/common.types';

import type { EntityType, LocationStatus, WorkWeek } from '../constants/entities.constants';

export interface StateRegistration {
  state: string;
  number: string;
}

export interface LegalEntity {
  id: ID;
  name: string;
  shortName: string;
  type: EntityType;
  /** ISO 3166 alpha-2. */
  country: string;
  /** The holding company; subsidiaries point at it. */
  parentId?: ID;
  /** CIN, LLPIN or the overseas registration number. */
  registrationNumber: string;
  pan?: string;
  tan?: string;
  gstin?: string;
  registeredAddress: string;
  /** yyyy-MM-dd */
  incorporatedOn: string;
  pfCode?: string;
  esicCode?: string;
  ptRegistrations: StateRegistration[];
  lwfRegistrations: StateRegistration[];
  /** Sum of the entity's active locations. */
  headcount: number;
}

export interface WorkLocation {
  id: ID;
  entityId: ID;
  name: string;
  code: string;
  city: string;
  state: string;
  pincode: string;
  address: string;
  timezone: string;
  /** Radius around the office within which mobile check-ins count, in metres. */
  geofenceRadius: number;
  workWeek: WorkWeek;
  holidayCalendar: string;
  headcount: number;
  status: LocationStatus;
  /** Remote "locations" have no office, so no geo-fence. */
  remote: boolean;
}

export interface EntitiesOverview {
  entities: LegalEntity[];
  locations: WorkLocation[];
}

export interface LocationPayload {
  entityId: ID;
  name: string;
  code: string;
  city: string;
  state: string;
  pincode: string;
  address: string;
  timezone: string;
  geofenceRadius: number;
  workWeek: WorkWeek;
  holidayCalendar: string;
}

export interface LocationStatusPayload {
  status: LocationStatus;
}

export interface EntityPayload {
  name: string;
  registeredAddress: string;
  pan?: string;
  tan?: string;
  gstin?: string;
  pfCode?: string;
  esicCode?: string;
}
