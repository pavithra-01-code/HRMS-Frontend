import type { HolidayType } from '@/modules/holidays/constants/holidays.constants';
import type { HolidayCalendar } from '@/modules/holidays/types/holidays.types';

import { OFFICE_BY_DEPARTMENT } from './attendance';
import { rosterEmployees } from './shifts';

interface HolidayTemplate {
  /** MM-dd */
  day: string;
  name: string;
  type: HolidayType;
  /** Regions that observe it; every region when omitted. */
  regions?: string[];
  /** Carried into next year's draft, which starts from the fixed-date holidays. */
  fixed?: boolean;
}

const KARNATAKA = 'Karnataka';
const MAHARASHTRA = 'Maharashtra';
const TELANGANA = 'Telangana';
const INDIA = 'IN';

const CALENDARS = [
  {
    key: 'blr',
    name: 'Bengaluru',
    region: KARNATAKA,
    country: INDIA,
    locations: ['Bengaluru HQ'],
  },
  { key: 'mum', name: 'Mumbai', region: MAHARASHTRA, country: INDIA, locations: ['Mumbai'] },
  { key: 'hyd', name: 'Hyderabad', region: TELANGANA, country: INDIA, locations: ['Hyderabad'] },
];

const TEMPLATES: HolidayTemplate[] = [
  { day: '01-01', name: "New Year's Day", type: 'RESTRICTED', fixed: true },
  { day: '01-14', name: 'Makar Sankranti / Pongal', type: 'RESTRICTED' },
  { day: '01-26', name: 'Republic Day', type: 'PUBLIC', fixed: true },
  { day: '03-04', name: 'Holi', type: 'PUBLIC' },
  { day: '03-19', name: 'Ugadi', type: 'PUBLIC', regions: [KARNATAKA, TELANGANA] },
  { day: '03-19', name: 'Gudi Padwa', type: 'PUBLIC', regions: [MAHARASHTRA] },
  { day: '03-20', name: 'Eid al-Fitr', type: 'RESTRICTED' },
  { day: '04-03', name: 'Good Friday', type: 'PUBLIC' },
  { day: '04-14', name: 'Ambedkar Jayanti', type: 'RESTRICTED', fixed: true },
  { day: '05-01', name: 'Maharashtra Day', type: 'PUBLIC', regions: [MAHARASHTRA], fixed: true },
  { day: '05-01', name: 'May Day', type: 'PUBLIC', regions: [KARNATAKA], fixed: true },
  { day: '05-27', name: 'Bakrid', type: 'RESTRICTED' },
  {
    day: '06-02',
    name: 'Telangana Formation Day',
    type: 'PUBLIC',
    regions: [TELANGANA],
    fixed: true,
  },
  { day: '07-17', name: 'Company Foundation Day', type: 'COMPANY', fixed: true },
  { day: '08-15', name: 'Independence Day', type: 'PUBLIC', fixed: true },
  { day: '08-28', name: 'Raksha Bandhan', type: 'RESTRICTED' },
  { day: '09-14', name: 'Ganesh Chaturthi', type: 'PUBLIC', regions: [KARNATAKA, MAHARASHTRA] },
  { day: '10-02', name: 'Gandhi Jayanti', type: 'PUBLIC', fixed: true },
  { day: '10-19', name: 'Bathukamma', type: 'PUBLIC', regions: [TELANGANA] },
  { day: '10-20', name: 'Dussehra', type: 'PUBLIC' },
  { day: '11-01', name: 'Karnataka Rajyotsava', type: 'PUBLIC', regions: [KARNATAKA], fixed: true },
  { day: '11-09', name: 'Diwali', type: 'PUBLIC' },
  { day: '11-10', name: 'Diwali (Balipadyami)', type: 'RESTRICTED' },
  { day: '12-25', name: 'Christmas Day', type: 'PUBLIC', fixed: true },
  { day: '12-31', name: 'Year-end wellness day', type: 'COMPANY', fixed: true },
];

function employeesAt(locations: readonly string[]): number {
  return rosterEmployees().filter((employee) =>
    locations.includes(OFFICE_BY_DEPARTMENT[employee.departmentId] ?? ''),
  ).length;
}

/**
 * This year's calendars are published; next year's are drafts holding only the fixed-date
 * holidays, as HR prepares them before the festival dates are announced.
 */
export function createHolidayCalendars(year: number, today = new Date()): HolidayCalendar[] {
  const draft = year > today.getFullYear();
  return CALENDARS.map((calendar) => ({
    id: `cal-${calendar.key}-${year}`,
    name: calendar.name,
    region: calendar.region,
    country: calendar.country,
    locations: calendar.locations,
    employees: employeesAt(calendar.locations),
    year,
    published: !draft,
    publishedAt: draft ? undefined : new Date(year - 1, 11, 15).toISOString(),
    holidays: TEMPLATES.filter(
      (template) =>
        (!template.regions || template.regions.includes(calendar.region)) &&
        (!draft || template.fixed),
    ).map((template) => ({
      id: `hol-${calendar.key}-${year}-${template.day}-${template.type}`,
      date: `${year}-${template.day}`,
      name: template.name,
      type: template.type,
    })),
  }));
}
