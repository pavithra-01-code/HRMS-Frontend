import {
  HOLIDAY_CALENDARS,
  HOME_COUNTRY,
  PT_STATES,
  type HolidayCalendarName,
} from '../constants/entities.constants';
import type { LegalEntity, WorkLocation } from '../types/entities.types';

const NATIONAL_CALENDAR: HolidayCalendarName = 'National';

/** The state's own holiday calendar when there is one, else the national list. */
export function calendarForState(state: string): HolidayCalendarName {
  return HOLIDAY_CALENDARS.find((calendar) => calendar === state) ?? NATIONAL_CALENDAR;
}

const isActiveOffice = (location: WorkLocation) => location.status === 'ACTIVE' && !location.remote;

/** Indian states with at least one active office, alphabetically. */
export function statesWithPresence(
  locations: readonly WorkLocation[],
  entities: readonly LegalEntity[],
): string[] {
  const domestic = new Set(
    entities.filter((entity) => entity.country === HOME_COUNTRY).map((entity) => entity.id),
  );
  return [
    ...new Set(
      locations
        .filter((location) => isActiveOffice(location) && domestic.has(location.entityId))
        .map((location) => location.state),
    ),
  ].sort((a, b) => a.localeCompare(b));
}

/** Of `states`, those that levy professional tax. */
export function ptApplicableStates(states: readonly string[]): string[] {
  return states.filter((state) => PT_STATES.some((ptState) => ptState === state));
}

/** States where an entity has offices but no PT registration on file. */
export function missingPtRegistrations(
  entity: LegalEntity,
  locations: readonly WorkLocation[],
): string[] {
  const states = ptApplicableStates(
    statesWithPresence(
      locations.filter((location) => location.entityId === entity.id),
      [entity],
    ),
  );
  const registered = new Set(entity.ptRegistrations.map((registration) => registration.state));
  return states.filter((state) => !registered.has(state));
}

export function locationsOf(entityId: string, locations: readonly WorkLocation[]) {
  return locations.filter((location) => location.entityId === entityId);
}

export const totalHeadcount = (entities: readonly LegalEntity[]) =>
  entities.reduce((total, entity) => total + entity.headcount, 0);
