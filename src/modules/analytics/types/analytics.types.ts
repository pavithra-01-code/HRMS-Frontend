import type { EmployeeRef, ID } from '@/types/common/common.types';

import type {
  ChartType,
  Dimension,
  ExplorePeriod,
  InsightKind,
  Metric,
  RiskDriver,
} from '../constants/analytics.constants';

export interface ExploreQuery {
  metric: Metric;
  dimension: Dimension;
  months: ExplorePeriod;
}

export interface ExploreSlice {
  key: string;
  label: string;
  headcount: number;
  value: number;
  /** The same figure at the start of the period. */
  previous: number;
}

export interface ExplorePoint {
  /** yyyy-MM */
  month: string;
  total: number;
  /** Value per slice key. */
  slices: Record<string, number>;
}

export interface ExploreResult extends ExploreQuery {
  total: { value: number; previous: number };
  slices: ExploreSlice[];
  /** Oldest first. */
  points: ExplorePoint[];
}

export interface SavedView extends ExploreQuery {
  id: ID;
  name: string;
  chartType: ChartType;
  createdBy: string;
  createdAt: string;
}

export interface SaveViewPayload extends ExploreQuery {
  name: string;
  chartType: ChartType;
}

export interface CountRow {
  key: string;
  label: string;
  count: number;
}

export interface ManagerSpan {
  manager: EmployeeRef;
  designation: string;
  department: string;
  directs: number;
}

export interface StudioOverview {
  headcount: number;
  /** Annualised over the last 12 months, %. */
  attrition: number;
  leavers: number;
  /** Years. */
  averageTenure: number;
  /** Share of women, %. */
  femaleShare: number;
  gender: CountRow[];
  tenure: CountRow[];
  locations: CountRow[];
  span: { average: number; managers: ManagerSpan[] };
  views: SavedView[];
}

export interface Insight {
  id: ID;
  kind: InsightKind;
  title: string;
  detail: string;
}

export interface InsightsResult {
  generatedAt: string;
  insights: Insight[];
}

export interface ScenarioInputs {
  hiresPerQuarter: number;
  incrementPct: number;
  attritionPct: number;
  benefitsUpliftPct: number;
}

export interface ActualMonth {
  /** yyyy-MM */
  month: string;
  headcount: number;
  monthlyCost: number;
}

export interface DepartmentCost {
  id: ID;
  name: string;
  headcount: number;
  monthlyCost: number;
}

export interface AttritionRisk {
  id: ID;
  employee: EmployeeRef;
  designation: string;
  departmentId: ID;
  department: string;
  tenureYears: number;
  /** 0–100. */
  score: number;
  drivers: RiskDriver[];
}

export interface SavedScenario {
  id: ID;
  name: string;
  inputs: ScenarioInputs;
  createdBy: string;
  createdAt: string;
}

export interface ForecastBaseline {
  /** Oldest first; the last month is the current one. */
  actuals: ActualMonth[];
  departments: DepartmentCost[];
  defaults: ScenarioInputs;
  risks: AttritionRisk[];
  scenarios: SavedScenario[];
}

export interface SaveScenarioPayload {
  name: string;
  inputs: ScenarioInputs;
}
