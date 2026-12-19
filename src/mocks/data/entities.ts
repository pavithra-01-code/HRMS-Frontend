import type { Employee } from '@/modules/employee/types/employee.types';
import type { LegalEntity, WorkLocation } from '@/modules/organization/types/entities.types';

import { locationOf } from './organization';
import { rosterEmployees } from './shifts';

export const PARENT_ENTITY_ID = 'ent-aetram-tech';
const LLP_ENTITY_ID = 'ent-aetram-llp';
const US_ENTITY_ID = 'ent-aetram-inc';

/** Every fifth remote employee is on the US subsidiary's payroll. */
const US_REMOTE_EVERY = 5;

export function createEntities(): Omit<LegalEntity, 'headcount'>[] {
  return [
    {
      id: PARENT_ENTITY_ID,
      name: 'Aetram Technologies Pvt Ltd',
      shortName: 'Aetram Technologies',
      type: 'PRIVATE_LIMITED',
      country: 'IN',
      registrationNumber: 'U72900KA2019PTC124518',
      pan: 'AAKCA4518M',
      tan: 'BLRA21874E',
      gstin: '29AAKCA4518M1Z7',
      registeredAddress:
        '4th Floor, Prestige Tech Park, Outer Ring Road, Marathahalli, Bengaluru, Karnataka 560103',
      incorporatedOn: '2019-04-01',
      pfCode: 'KRBNG2158746000',
      esicCode: '53000412870001001',
      ptRegistrations: [
        { state: 'Karnataka', number: '288154912' },
        { state: 'Maharashtra', number: '27581230456P' },
      ],
      lwfRegistrations: [
        { state: 'Karnataka', number: 'KA/LWF/0412871' },
        { state: 'Maharashtra', number: 'MH/LWF/2045619' },
      ],
    },
    {
      id: LLP_ENTITY_ID,
      name: 'Aetram Solutions LLP',
      shortName: 'Aetram Solutions',
      type: 'LLP',
      country: 'IN',
      parentId: PARENT_ENTITY_ID,
      registrationNumber: 'AAX-4127',
      pan: 'ABKFA7731Q',
      tan: 'PNEA09412D',
      gstin: '27ABKFA7731Q1Z2',
      registeredAddress:
        'Office 702, Panchshil Tech Park, Hinjewadi Phase 1, Pune, Maharashtra 411057',
      incorporatedOn: '2021-08-16',
      pfCode: 'PUPUN2245871000',
      esicCode: '33000523410001002',
      ptRegistrations: [{ state: 'Maharashtra', number: '27991340672P' }],
      lwfRegistrations: [{ state: 'Maharashtra', number: 'MH/LWF/3150877' }],
    },
    {
      id: US_ENTITY_ID,
      name: 'Aetram Inc',
      shortName: 'Aetram US',
      type: 'FOREIGN_SUBSIDIARY',
      country: 'US',
      parentId: PARENT_ENTITY_ID,
      registrationNumber: '88-4127365',
      registeredAddress: '1177 Avenue of the Americas, 5th Floor, New York, NY 10036, USA',
      incorporatedOn: '2023-02-01',
      ptRegistrations: [],
      lwfRegistrations: [],
    },
  ];
}

type LocationSeed = Omit<WorkLocation, 'headcount'> & { matches: (employee: Employee) => boolean };

const employeeNumber = (employee: Employee) => Number(employee.id.replace(/\D/g, '')) || 0;
const isUsRemote = (employee: Employee) =>
  locationOf(employee) === 'Remote' && employeeNumber(employee) % US_REMOTE_EVERY === 0;
const at = (office: string) => (employee: Employee) => locationOf(employee) === office;

const LOCATION_SEEDS: LocationSeed[] = [
  {
    id: 'loc-blr',
    entityId: PARENT_ENTITY_ID,
    name: 'Bengaluru HQ',
    code: 'BEN-HQ',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560103',
    address: 'Prestige Tech Park, Outer Ring Road, Marathahalli',
    timezone: 'Asia/Kolkata',
    geofenceRadius: 250,
    workWeek: 'FIVE_DAY',
    holidayCalendar: 'Karnataka',
    status: 'ACTIVE',
    remote: false,
    matches: at('Bengaluru'),
  },
  {
    id: 'loc-mum',
    entityId: PARENT_ENTITY_ID,
    name: 'Mumbai BKC',
    code: 'MUM-BKC',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400051',
    address: 'Level 9, One BKC, Bandra Kurla Complex, Bandra East',
    timezone: 'Asia/Kolkata',
    geofenceRadius: 150,
    workWeek: 'FIVE_DAY',
    holidayCalendar: 'Maharashtra',
    status: 'ACTIVE',
    remote: false,
    matches: at('Mumbai'),
  },
  {
    id: 'loc-hyd',
    entityId: PARENT_ENTITY_ID,
    name: 'Hyderabad HITEC City',
    code: 'HYD-HC',
    city: 'Hyderabad',
    state: 'Telangana',
    pincode: '500081',
    address: 'Building 12B, Mindspace, HITEC City, Madhapur',
    timezone: 'Asia/Kolkata',
    geofenceRadius: 200,
    workWeek: 'ALT_SATURDAY',
    holidayCalendar: 'Telangana',
    status: 'ACTIVE',
    remote: false,
    matches: at('Hyderabad'),
  },
  {
    id: 'loc-remote-in',
    entityId: PARENT_ENTITY_ID,
    name: 'Remote — India',
    code: 'REM-IN',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560103',
    address: 'Payroll registered at the Bengaluru HQ address',
    timezone: 'Asia/Kolkata',
    geofenceRadius: 200,
    workWeek: 'FIVE_DAY',
    holidayCalendar: 'National',
    status: 'ACTIVE',
    remote: true,
    matches: (employee) => locationOf(employee) === 'Remote' && !isUsRemote(employee),
  },
  {
    id: 'loc-pune',
    entityId: LLP_ENTITY_ID,
    name: 'Pune Hinjewadi',
    code: 'PUN-H',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411057',
    address: 'Office 702, Panchshil Tech Park, Hinjewadi Phase 1',
    timezone: 'Asia/Kolkata',
    geofenceRadius: 300,
    workWeek: 'ALT_SATURDAY',
    holidayCalendar: 'Maharashtra',
    status: 'ACTIVE',
    remote: false,
    matches: at('Pune'),
  },
  {
    id: 'loc-chn',
    entityId: LLP_ENTITY_ID,
    name: 'Chennai Guindy',
    code: 'CHE-G',
    city: 'Chennai',
    state: 'Tamil Nadu',
    pincode: '600032',
    address: 'Olympia Tech Park, SIDCO Industrial Estate, Guindy',
    timezone: 'Asia/Kolkata',
    geofenceRadius: 200,
    workWeek: 'FIVE_DAY',
    holidayCalendar: 'Tamil Nadu',
    status: 'INACTIVE',
    remote: false,
    matches: () => false,
  },
  {
    id: 'loc-nyc',
    entityId: US_ENTITY_ID,
    name: 'New York (remote)',
    code: 'NYC',
    city: 'New York',
    state: 'New York',
    pincode: '10036',
    address: '1177 Avenue of the Americas, 5th Floor',
    timezone: 'America/New_York',
    geofenceRadius: 200,
    workWeek: 'FIVE_DAY',
    holidayCalendar: 'United States',
    status: 'ACTIVE',
    remote: true,
    matches: isUsRemote,
  },
];

export function createLocations(): WorkLocation[] {
  const roster = rosterEmployees();
  return LOCATION_SEEDS.map(({ matches, ...location }) => ({
    ...location,
    headcount: roster.filter(matches).length,
  }));
}

/** Entity headcount is the sum of its locations. */
export function withHeadcount(
  entity: Omit<LegalEntity, 'headcount'>,
  locations: readonly WorkLocation[],
): LegalEntity {
  return {
    ...entity,
    headcount: locations
      .filter((location) => location.entityId === entity.id)
      .reduce((total, location) => total + location.headcount, 0),
  };
}
