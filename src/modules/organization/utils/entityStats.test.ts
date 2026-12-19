import { describe, expect, it } from 'vitest';

import type { LegalEntity, WorkLocation } from '../types/entities.types';

import {
  calendarForState,
  missingPtRegistrations,
  ptApplicableStates,
  statesWithPresence,
  totalHeadcount,
} from './entityStats';

const entity = (overrides: Partial<LegalEntity>): LegalEntity => ({
  id: 'ent-1',
  name: 'Aetram Technologies Pvt Ltd',
  shortName: 'Aetram Tech',
  type: 'PRIVATE_LIMITED',
  country: 'IN',
  registrationNumber: 'U72200KA2019PTC123456',
  registeredAddress: 'Bengaluru',
  incorporatedOn: '2019-04-01',
  ptRegistrations: [],
  lwfRegistrations: [],
  headcount: 10,
  ...overrides,
});

const location = (overrides: Partial<WorkLocation>): WorkLocation => ({
  id: 'loc',
  entityId: 'ent-1',
  name: 'Office',
  code: 'OFF',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560103',
  address: '',
  timezone: 'Asia/Kolkata',
  geofenceRadius: 200,
  workWeek: 'FIVE_DAY',
  holidayCalendar: 'Karnataka',
  headcount: 5,
  status: 'ACTIVE',
  remote: false,
  ...overrides,
});

describe('entity stats', () => {
  const entities = [entity({}), entity({ id: 'ent-us', country: 'US', headcount: 3 })];
  const locations = [
    location({ id: 'a' }),
    location({ id: 'b', state: 'Maharashtra' }),
    location({ id: 'c', state: 'Delhi' }),
    location({ id: 'd', state: 'Tamil Nadu', status: 'INACTIVE' }),
    location({ id: 'e', state: 'Goa', remote: true }),
    location({ id: 'f', entityId: 'ent-us', state: 'New York' }),
  ];

  it('counts Indian states with an active office', () => {
    expect(statesWithPresence(locations, entities)).toEqual(['Delhi', 'Karnataka', 'Maharashtra']);
  });

  it('keeps only states that levy professional tax', () => {
    expect(ptApplicableStates(['Delhi', 'Karnataka', 'Maharashtra'])).toEqual([
      'Karnataka',
      'Maharashtra',
    ]);
  });

  it('finds PT states without a registration', () => {
    const registered = entity({ ptRegistrations: [{ state: 'Karnataka', number: 'PT-1' }] });
    expect(missingPtRegistrations(registered, locations)).toEqual(['Maharashtra']);
  });

  it('sums headcount across entities', () => {
    expect(totalHeadcount(entities)).toBe(13);
  });

  it('picks the state holiday calendar, else the national one', () => {
    expect(calendarForState('Karnataka')).toBe('Karnataka');
    expect(calendarForState('Delhi')).toBe('National');
  });
});
