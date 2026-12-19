import type { StatusTone } from '@/components/common/StatusBadge';
import type { AccentTone } from '@/components/common/tones';
import type { Option } from '@/types/common/common.types';

export const ENTITY_TYPES = ['PRIVATE_LIMITED', 'LLP', 'FOREIGN_SUBSIDIARY'] as const;
export type EntityType = (typeof ENTITY_TYPES)[number];

export const ENTITY_TYPE_META: Record<
  EntityType,
  { label: string; tone: AccentTone; registrationLabel: string }
> = {
  PRIVATE_LIMITED: { label: 'Private limited company', tone: 'primary', registrationLabel: 'CIN' },
  LLP: { label: 'Limited liability partnership', tone: 'violet', registrationLabel: 'LLPIN' },
  FOREIGN_SUBSIDIARY: { label: 'Overseas subsidiary', tone: 'info', registrationLabel: 'EIN' },
};

/** PAN holder-type letter (4th character) expected for each Indian entity type. */
export const PAN_HOLDER_TYPE: Partial<Record<EntityType, { letter: string; label: string }>> = {
  PRIVATE_LIMITED: { letter: 'C', label: 'company' },
  LLP: { letter: 'F', label: 'firm / LLP' },
};

export const HOME_COUNTRY = 'IN';

export const LOCATION_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export type LocationStatus = (typeof LOCATION_STATUSES)[number];

export const LOCATION_STATUS_META: Record<LocationStatus, { label: string; tone: StatusTone }> = {
  ACTIVE: { label: 'Active', tone: 'success' },
  INACTIVE: { label: 'Inactive', tone: 'neutral' },
};

export const LOCATION_STATUS_OPTIONS: Option[] = LOCATION_STATUSES.map((status) => ({
  value: status,
  label: LOCATION_STATUS_META[status].label,
}));

export const WORK_WEEKS = ['FIVE_DAY', 'ALT_SATURDAY', 'SIX_DAY'] as const;
export type WorkWeek = (typeof WORK_WEEKS)[number];

export const WORK_WEEK_LABELS: Record<WorkWeek, string> = {
  FIVE_DAY: 'Mon–Fri',
  ALT_SATURDAY: 'Mon–Sat, 2nd & 4th Sat off',
  SIX_DAY: 'Mon–Sat',
};

export const WORK_WEEK_OPTIONS: Option[] = WORK_WEEKS.map((week) => ({
  value: week,
  label: WORK_WEEK_LABELS[week],
}));

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
] as const;
export type IndianState = (typeof INDIAN_STATES)[number];

export const INDIAN_STATE_OPTIONS: Option[] = INDIAN_STATES.map((state) => ({
  value: state,
  label: state,
}));

/** States that levy professional tax on salaries. */
export const PT_STATES: readonly IndianState[] = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Gujarat',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Tamil Nadu',
  'Telangana',
  'West Bengal',
];

/** States with a Labour Welfare Fund contribution. */
export const LWF_STATES: readonly IndianState[] = [
  'Andhra Pradesh',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Tamil Nadu',
  'Telangana',
  'West Bengal',
];

export const TIMEZONE_OPTIONS: Option[] = [
  { value: 'Asia/Kolkata', label: 'India (IST, UTC+5:30)' },
  { value: 'Asia/Dubai', label: 'Dubai (GST, UTC+4)' },
  { value: 'Asia/Singapore', label: 'Singapore (SGT, UTC+8)' },
  { value: 'Europe/London', label: 'London (GMT/BST)' },
  { value: 'America/New_York', label: 'New York (ET)' },
  { value: 'America/Los_Angeles', label: 'California (PT)' },
];

export const HOLIDAY_CALENDARS = [
  'Karnataka',
  'Maharashtra',
  'Telangana',
  'Tamil Nadu',
  'National',
  'United States',
] as const;
export type HolidayCalendarName = (typeof HOLIDAY_CALENDARS)[number];

export const HOLIDAY_CALENDAR_OPTIONS: Option[] = HOLIDAY_CALENDARS.map((calendar) => ({
  value: calendar,
  label: `${calendar} calendar`,
}));

/** Attendance geo-fence around an office, in metres. */
export const GEOFENCE_LIMITS = { min: 50, max: 2000, default: 200 } as const;

export const LOCATION_LIMITS = { nameMax: 60, cityMax: 60, addressMax: 300 } as const;
