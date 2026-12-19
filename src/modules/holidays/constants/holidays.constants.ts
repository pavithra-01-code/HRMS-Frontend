import type { StatusTone } from '@/components/common/StatusBadge';
import type { ID, Option } from '@/types/common/common.types';

export const HOLIDAY_ENDPOINTS = {
  calendars: '/holidays/calendars',
  holidays: (calendarId: ID) => `/holidays/calendars/${calendarId}/holidays`,
  holiday: (calendarId: ID, holidayId: ID) =>
    `/holidays/calendars/${calendarId}/holidays/${holidayId}`,
  publish: (calendarId: ID) => `/holidays/calendars/${calendarId}/publish`,
} as const;

export const HOLIDAY_ROUTES = { calendars: '/holidays/calendars' } as const;

export const HOLIDAY_TYPES = ['PUBLIC', 'RESTRICTED', 'COMPANY'] as const;
export type HolidayType = (typeof HOLIDAY_TYPES)[number];

export const HOLIDAY_TYPE_META: Record<
  HolidayType,
  { label: string; description: string; tone: StatusTone; cell: string }
> = {
  PUBLIC: {
    label: 'Public',
    description: 'Office closed for everyone at the location',
    tone: 'primary',
    cell: 'bg-primary text-primary-foreground',
  },
  RESTRICTED: {
    label: 'Optional',
    description: 'Employees may pick from these against their optional holiday quota',
    tone: 'warning',
    cell: 'bg-warning/20 text-warning ring-1 ring-warning/50 ring-inset',
  },
  COMPANY: {
    label: 'Company',
    description: 'Company-wide day off, across all locations',
    tone: 'violet',
    cell: 'bg-violet text-white',
  },
};

export const HOLIDAY_TYPE_OPTIONS: Option[] = HOLIDAY_TYPES.map((type) => ({
  value: type,
  label: HOLIDAY_TYPE_META[type].label,
}));

export const HOLIDAY_SORTS = ['DATE', 'NAME', 'TYPE'] as const;
export type HolidaySort = (typeof HOLIDAY_SORTS)[number];

export const HOLIDAY_SORT_OPTIONS: Option<HolidaySort>[] = [
  { value: 'DATE', label: 'Sort by date' },
  { value: 'NAME', label: 'Sort by name' },
  { value: 'TYPE', label: 'Sort by type' },
];
