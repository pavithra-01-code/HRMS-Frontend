import type { StatusTone } from '@/components/common/StatusBadge';
import type { AccentTone } from '@/components/common/tones';
import { ROLES } from '@/constants/role.constants';
import type { ID, Option } from '@/types/common/common.types';

export const REPORTS_ENDPOINTS = {
  overview: '/api/v1/reports/overview',
  file: (filingId: ID) => `/api/v1/reports/filings/${filingId}/file`,
  run: (reportKey: string) => `/api/v1/reports/library/${reportKey}/run`,
  builderSources: '/api/v1/reports/builder/sources',
  builderPreview: '/api/v1/reports/builder/preview',
  builderRun: '/api/v1/reports/builder/run',
  customReports: '/api/v1/reports/custom',
  customReport: (reportId: ID) => `/api/v1/reports/custom/${reportId}`,
  customReportRun: (reportId: ID) => `/api/v1/reports/custom/${reportId}/run`,
} as const;

export const REPORTS_ROUTES = {
  home: '/ops/insights/reports',
  builder: '/reports/builder',
} as const;

export const FILING_TYPES = [
  'TDS_CHALLAN',
  'PF_ECR',
  'ESI',
  'PT',
  'TDS_24Q',
  'FORM_16',
  'LWF',
  'SHOPS_RENEWAL',
] as const;
export type FilingType = (typeof FILING_TYPES)[number];

export const FILING_TYPE_META: Record<
  FilingType,
  { label: string; authority: string; form: string }
> = {
  TDS_CHALLAN: { label: 'TDS deposit', authority: 'Income Tax Dept', form: 'Challan 281' },
  PF_ECR: { label: 'Provident fund', authority: 'EPFO', form: 'ECR' },
  ESI: { label: 'ESI contribution', authority: 'ESIC', form: 'Monthly challan' },
  PT: { label: 'Professional tax', authority: 'State tax dept', form: 'Form 5A' },
  TDS_24Q: { label: 'Quarterly TDS return', authority: 'Income Tax Dept', form: 'Form 24Q' },
  FORM_16: { label: 'Form 16 to employees', authority: 'Income Tax Dept', form: 'Form 16' },
  LWF: { label: 'Labour welfare fund', authority: 'Labour Welfare Board', form: 'Form D' },
  SHOPS_RENEWAL: {
    label: 'Shops & establishments renewal',
    authority: 'Labour Dept',
    form: 'Renewal',
  },
};

export const FILING_STATES = ['OVERDUE', 'DUE_SOON', 'UPCOMING', 'FILED'] as const;
export type FilingState = (typeof FILING_STATES)[number];

export const FILING_STATE_META: Record<FilingState, { label: string; tone: StatusTone }> = {
  OVERDUE: { label: 'Overdue', tone: 'danger' },
  DUE_SOON: { label: 'Due soon', tone: 'warning' },
  UPCOMING: { label: 'Upcoming', tone: 'info' },
  FILED: { label: 'Filed', tone: 'success' },
};

export const FILING_VIEWS = ['ALL', 'OPEN', 'FILED'] as const;
export type FilingView = (typeof FILING_VIEWS)[number];

export const FILING_VIEW_LABELS: Record<FilingView, string> = {
  OPEN: 'To file',
  FILED: 'Filed',
  ALL: 'All',
};

/** Filings due within this many days are flagged. */
export const DUE_SOON_DAYS = 7;
/** The "due" KPI looks this far ahead. */
export const DUE_WINDOW_DAYS = 30;

export const REPORT_CATEGORIES = ['WORKFORCE', 'PAYROLL', 'TIME', 'COMPLIANCE'] as const;
export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

export const REPORT_CATEGORY_META: Record<ReportCategory, { label: string; tone: AccentTone }> = {
  WORKFORCE: { label: 'Workforce', tone: 'primary' },
  PAYROLL: { label: 'Payroll', tone: 'success' },
  TIME: { label: 'Time & leave', tone: 'info' },
  COMPLIANCE: { label: 'Compliance', tone: 'danger' },
};

export const REPORT_CATEGORY_OPTIONS: Option[] = REPORT_CATEGORIES.map((category) => ({
  value: category,
  label: REPORT_CATEGORY_META[category].label,
}));

export const TREND_MONTHS = 12;

export const BUILDER_SOURCES = [
  'EMPLOYEES',
  'ATTENDANCE',
  'LEAVE',
  'PAYROLL',
  'RECRUITMENT',
] as const;
export type BuilderSource = (typeof BUILDER_SOURCES)[number];

export const BUILDER_SOURCE_META: Record<
  BuilderSource,
  { label: string; description: string; tone: AccentTone }
> = {
  EMPLOYEES: {
    label: 'Employees',
    description: 'Everyone on the roll with job, location and pay details',
    tone: 'primary',
  },
  ATTENDANCE: {
    label: 'Attendance',
    description: 'Month-to-date presence, absences and late marks per person',
    tone: 'info',
  },
  LEAVE: {
    label: 'Leave',
    description: 'Leave balances by person and leave type this year',
    tone: 'success',
  },
  PAYROLL: {
    label: 'Payroll',
    description: "This month's payroll run, earnings and deductions",
    tone: 'warning',
  },
  RECRUITMENT: {
    label: 'Recruitment',
    description: 'Candidates across open jobs with stage and source',
    tone: 'violet',
  },
};

export const FIELD_TYPES = ['TEXT', 'NUMBER', 'DATE', 'ENUM'] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export const FILTER_OPERATORS = [
  'IS',
  'IS_NOT',
  'CONTAINS',
  'EQUALS',
  'GT',
  'LT',
  'ON',
  'BEFORE',
  'AFTER',
] as const;
export type FilterOperator = (typeof FILTER_OPERATORS)[number];

export const FILTER_OPERATOR_META: Record<
  FilterOperator,
  { label: string; types: readonly FieldType[] }
> = {
  IS: { label: 'is', types: ['TEXT', 'ENUM'] },
  IS_NOT: { label: 'is not', types: ['TEXT', 'ENUM'] },
  CONTAINS: { label: 'contains', types: ['TEXT'] },
  EQUALS: { label: '=', types: ['NUMBER'] },
  GT: { label: '>', types: ['NUMBER'] },
  LT: { label: '<', types: ['NUMBER'] },
  ON: { label: 'on', types: ['DATE'] },
  BEFORE: { label: 'before', types: ['DATE'] },
  AFTER: { label: 'after', types: ['DATE'] },
};

export const SORT_DIRECTIONS = ['ASC', 'DESC'] as const;
export type SortDirection = (typeof SORT_DIRECTIONS)[number];

export const SORT_DIRECTION_LABELS: Record<SortDirection, string> = {
  ASC: 'Ascending',
  DESC: 'Descending',
};

/** Grouped reports add a record count under this key. */
export const GROUP_COUNT_KEY = 'records';

export const BUILDER_STEPS = [
  { key: 'source', label: 'Data source', description: 'What to report on' },
  { key: 'columns', label: 'Columns', description: 'Fields and their order' },
  { key: 'filters', label: 'Filters', description: 'Which rows to keep' },
  { key: 'group', label: 'Group & sort', description: 'Summarise and order' },
] as const;

export const PREVIEW_ROWS = 20;

export const REPORT_SCHEDULES = ['NONE', 'DAILY', 'WEEKLY', 'MONTHLY'] as const;
export type ReportSchedule = (typeof REPORT_SCHEDULES)[number];

export const REPORT_SCHEDULE_META: Record<ReportSchedule, { label: string; tone: StatusTone }> = {
  NONE: { label: 'On demand', tone: 'neutral' },
  DAILY: { label: 'Daily, 7:00 am', tone: 'info' },
  WEEKLY: { label: 'Mondays, 7:00 am', tone: 'primary' },
  MONTHLY: { label: '1st of the month', tone: 'violet' },
};

export const REPORT_SCHEDULE_OPTIONS: Option[] = REPORT_SCHEDULES.map((schedule) => ({
  value: schedule,
  label: REPORT_SCHEDULE_META[schedule].label,
}));

export const SHAREABLE_ROLES = [
  ROLES.SUPER_ADMIN,
  ROLES.HR_ADMIN,
  ROLES.MANAGER,
  ROLES.TEAM_LEAD,
] as const;
export type ShareableRole = (typeof SHAREABLE_ROLES)[number];

export const SHAREABLE_ROLE_LABELS: Record<ShareableRole, string> = {
  SUPER_ADMIN: 'Super admins',
  HR_ADMIN: 'HR admins',
  MANAGER: 'Managers',
  TEAM_LEAD: 'Team leads',
};

export const CUSTOM_REPORT_LIMITS = { nameMax: 80, recipientsMax: 10 } as const;
