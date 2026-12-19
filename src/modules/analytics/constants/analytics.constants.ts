import type { StatusTone } from '@/components/common/StatusBadge';
import type { AccentTone } from '@/components/common/tones';
import type { ID, Option } from '@/types/common/common.types';

export const ANALYTICS_ENDPOINTS = {
  studio: '/analytics/studio',
  explore: '/analytics/explore',
  insights: '/analytics/insights',
  views: '/analytics/views',
  view: (viewId: ID) => `/analytics/views/${viewId}`,
  forecast: '/analytics/forecast',
  scenarios: '/analytics/scenarios',
  scenario: (scenarioId: ID) => `/analytics/scenarios/${scenarioId}`,
} as const;

export const ANALYTICS_ROUTES = {
  studio: '/analytics/studio',
  forecasts: '/analytics/forecasts',
} as const;

export const METRIC_UNITS = ['COUNT', 'PERCENT', 'YEARS', 'CURRENCY'] as const;
export type MetricUnit = (typeof METRIC_UNITS)[number];

export const METRICS = [
  'HEADCOUNT',
  'ATTRITION',
  'AVG_TENURE',
  'GENDER_DIVERSITY',
  'AVG_CTC',
  'ABSENTEEISM',
  'OFFER_ACCEPTANCE',
] as const;
export type Metric = (typeof METRICS)[number];

export const METRIC_META: Record<
  Metric,
  { label: string; unit: MetricUnit; description: string; higherIsBetter: boolean }
> = {
  HEADCOUNT: {
    label: 'Headcount',
    unit: 'COUNT',
    description: 'Active people at month end',
    higherIsBetter: true,
  },
  ATTRITION: {
    label: 'Attrition %',
    unit: 'PERCENT',
    description: 'Leavers against average headcount, annualised',
    higherIsBetter: false,
  },
  AVG_TENURE: {
    label: 'Average tenure',
    unit: 'YEARS',
    description: 'Years since joining, averaged',
    higherIsBetter: true,
  },
  GENDER_DIVERSITY: {
    label: 'Gender diversity %',
    unit: 'PERCENT',
    description: 'Share of women',
    higherIsBetter: true,
  },
  AVG_CTC: {
    label: 'Average CTC',
    unit: 'CURRENCY',
    description: 'Annual cost to company, averaged',
    higherIsBetter: false,
  },
  ABSENTEEISM: {
    label: 'Absenteeism %',
    unit: 'PERCENT',
    description: 'Unplanned absence days against working days',
    higherIsBetter: false,
  },
  OFFER_ACCEPTANCE: {
    label: 'Offer acceptance %',
    unit: 'PERCENT',
    description: 'Offers accepted against offers released',
    higherIsBetter: true,
  },
};

export const METRIC_OPTIONS: Option[] = METRICS.map((metric) => ({
  value: metric,
  label: METRIC_META[metric].label,
}));

export const DIMENSIONS = [
  'DEPARTMENT',
  'LOCATION',
  'GRADE',
  'GENDER',
  'TENURE_BAND',
  'AGE_BAND',
] as const;
export type Dimension = (typeof DIMENSIONS)[number];

export const DIMENSION_LABELS: Record<Dimension, string> = {
  DEPARTMENT: 'Department',
  LOCATION: 'Location',
  GRADE: 'Grade / level',
  GENDER: 'Gender',
  TENURE_BAND: 'Tenure band',
  AGE_BAND: 'Age band',
};

export const DIMENSION_OPTIONS: Option[] = DIMENSIONS.map((dimension) => ({
  value: dimension,
  label: DIMENSION_LABELS[dimension],
}));

export const EXPLORE_PERIODS = [6, 12, 24] as const;
export type ExplorePeriod = (typeof EXPLORE_PERIODS)[number];

export const EXPLORE_PERIOD_OPTIONS: Option[] = EXPLORE_PERIODS.map((months) => ({
  value: String(months),
  label: `Last ${months} months`,
}));

export const CHART_TYPES = ['BAR', 'LINE', 'AREA'] as const;
export type ChartType = (typeof CHART_TYPES)[number];

export const CHART_TYPE_LABELS: Record<ChartType, string> = {
  BAR: 'Bar',
  LINE: 'Line',
  AREA: 'Area',
};

/** Line and area charts draw one series per slice, so only the largest slices are plotted. */
export const MAX_CHART_SLICES = 5;

export const GENDERS = ['FEMALE', 'MALE'] as const;
export type Gender = (typeof GENDERS)[number];

export const GENDER_LABELS: Record<Gender, string> = { FEMALE: 'Women', MALE: 'Men' };

export interface Band {
  key: string;
  label: string;
  /** Exclusive upper bound in years. */
  below: number;
}

export const TENURE_BANDS: readonly Band[] = [
  { key: 'tenure-0', label: 'Under 1 yr', below: 1 },
  { key: 'tenure-1', label: '1–2 yrs', below: 2 },
  { key: 'tenure-2', label: '2–3 yrs', below: 3 },
  { key: 'tenure-3', label: '3–5 yrs', below: 5 },
  { key: 'tenure-5', label: '5+ yrs', below: Number.POSITIVE_INFINITY },
];

export const AGE_BANDS: readonly Band[] = [
  { key: 'age-0', label: 'Under 25', below: 25 },
  { key: 'age-25', label: '25–30', below: 31 },
  { key: 'age-31', label: '31–35', below: 36 },
  { key: 'age-36', label: '36–40', below: 41 },
  { key: 'age-41', label: 'Over 40', below: Number.POSITIVE_INFINITY },
];

export const INSIGHT_KINDS = ['RISK', 'OPPORTUNITY', 'TREND'] as const;
export type InsightKind = (typeof INSIGHT_KINDS)[number];

export const INSIGHT_KIND_META: Record<InsightKind, { label: string; tone: AccentTone }> = {
  RISK: { label: 'Risk', tone: 'danger' },
  OPPORTUNITY: { label: 'Opportunity', tone: 'success' },
  TREND: { label: 'Trend', tone: 'info' },
};

export const VIEW_NAME_MAX = 60;

/** Forecast horizon and the actual months shown before it. */
export const FORECAST_MONTHS = 12;
export const ACTUAL_MONTHS = 6;
/** Increments take effect in April, the start of the Indian financial year (0 = January). */
export const APPRAISAL_MONTH = 3;

export const SCENARIO_INPUTS = [
  'hiresPerQuarter',
  'incrementPct',
  'attritionPct',
  'benefitsUpliftPct',
] as const;
export type ScenarioInput = (typeof SCENARIO_INPUTS)[number];

export const SCENARIO_INPUT_META: Record<
  ScenarioInput,
  { label: string; description: string; min: number; max: number; step: number; suffix: string }
> = {
  hiresPerQuarter: {
    label: 'Planned hiring',
    description: 'New joiners per quarter',
    min: 0,
    max: 30,
    step: 1,
    suffix: 'per qtr',
  },
  incrementPct: {
    label: 'Annual increment',
    description: 'Average merit increase, effective April',
    min: 0,
    max: 20,
    step: 0.5,
    suffix: '%',
  },
  attritionPct: {
    label: 'Attrition assumption',
    description: 'Annualised voluntary and involuntary exits',
    min: 0,
    max: 40,
    step: 0.5,
    suffix: '%',
  },
  benefitsUpliftPct: {
    label: 'Inflation & benefits uplift',
    description: 'Insurance, allowances and statutory cost growth per year',
    min: 0,
    max: 15,
    step: 0.5,
    suffix: '%',
  },
};

export const RISK_LEVELS = ['HIGH', 'MEDIUM', 'LOW'] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const RISK_LEVEL_META: Record<RiskLevel, { label: string; tone: StatusTone }> = {
  HIGH: { label: 'High', tone: 'danger' },
  MEDIUM: { label: 'Medium', tone: 'warning' },
  LOW: { label: 'Low', tone: 'success' },
};

export const RISK_LEVEL_OPTIONS: Option[] = RISK_LEVELS.map((level) => ({
  value: level,
  label: `${RISK_LEVEL_META[level].label} risk`,
}));

/** Lowest score for each level, out of 100. */
export const RISK_THRESHOLDS = { HIGH: 70, MEDIUM: 40 } as const;

export const RISK_DRIVERS = [
  'NO_PROMOTION',
  'BELOW_BAND_PAY',
  'MANAGER_CHANGE',
  'LOW_ENGAGEMENT',
  'OVERTIME',
] as const;
export type RiskDriver = (typeof RISK_DRIVERS)[number];

export const RISK_DRIVER_LABELS: Record<RiskDriver, string> = {
  NO_PROMOTION: 'No promotion in 3 yrs',
  BELOW_BAND_PAY: 'Below-band pay',
  MANAGER_CHANGE: 'Manager change',
  LOW_ENGAGEMENT: 'Low engagement',
  OVERTIME: 'Sustained overtime',
};

export const BASELINE_SCENARIO_ID = 'baseline';
export const SCENARIO_NAME_MAX = 60;
