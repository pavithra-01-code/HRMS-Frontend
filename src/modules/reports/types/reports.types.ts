import type { ID } from '@/types/common/common.types';

import type {
  BuilderSource,
  FieldType,
  FilingType,
  FilterOperator,
  ReportCategory,
  ReportSchedule,
  ShareableRole,
  SortDirection,
} from '../constants/reports.constants';

export interface HeadcountMonth {
  /** yyyy-MM */
  month: string;
  headcount: number;
  joiners: number;
  leavers: number;
}

export interface DepartmentAttrition {
  department: string;
  headcount: number;
  leavers: number;
  /** Annualised, %. */
  attrition: number;
}

export interface Filing {
  id: ID;
  type: FilingType;
  /** Human label for the period covered, e.g. "September 2026" or "Jul–Sep 2026". */
  period: string;
  dueDate: string;
  amount?: number;
  filedOn?: string;
  reference?: string;
  filedBy?: string;
}

export interface ReportDefinition {
  key: string;
  title: string;
  description: string;
  category: ReportCategory;
  lastRunAt?: string;
  /** Deep-link to the module desk when the report is also maintained there. */
  href?: string;
}

export interface ReportsOpsSnapshot {
  employees: number;
  pendingExpenses: number;
  openTickets: number;
  openJobs: number;
  activeSurveys: number;
  trainingPrograms: number;
}

export interface ReportsOverview {
  trend: HeadcountMonth[];
  departments: DepartmentAttrition[];
  filings: Filing[];
  reports: ReportDefinition[];
  ops?: ReportsOpsSnapshot;
}

export interface FileFilingPayload {
  filedOn: string;
  reference: string;
}

export interface ReportResult {
  title: string;
  columns: string[];
  rows: Array<Array<string | number>>;
}

export interface ReportField {
  key: string;
  label: string;
  type: FieldType;
  /** Choices for ENUM fields. */
  options?: string[];
  /** How a NUMBER field is summarised when rows are grouped; defaults to SUM. */
  aggregate?: 'SUM' | 'AVG';
}

export interface BuilderSourceInfo {
  source: BuilderSource;
  fields: ReportField[];
  /** Columns a new report starts with. */
  defaultColumns: string[];
  rowCount: number;
}

export interface ReportFilter {
  id: string;
  field: string;
  operator: FilterOperator;
  value: string;
}

export interface ReportSort {
  field: string;
  direction: SortDirection;
}

export interface BuilderConfig {
  source: BuilderSource;
  /** Field keys in display order. */
  columns: string[];
  filters: ReportFilter[];
  groupBy?: string;
  sort?: ReportSort;
}

export type ReportRow = Record<string, string | number>;

export interface ReportColumn {
  key: string;
  label: string;
  type: FieldType;
}

export interface BuilderResult {
  columns: ReportColumn[];
  rows: ReportRow[];
  /** Matching rows before the preview limit. */
  total: number;
}

export interface CustomReport {
  id: ID;
  name: string;
  config: BuilderConfig;
  sharedWith: ShareableRole[];
  schedule: ReportSchedule;
  recipients: string[];
  owner: string;
  createdAt: string;
  lastRunAt?: string;
  lastRunRows?: number;
}

export interface SaveCustomReportPayload {
  name: string;
  config: BuilderConfig;
  sharedWith: ShareableRole[];
  schedule: ReportSchedule;
  recipients: string[];
}

export interface CustomReportRun {
  name: string;
  result: BuilderResult;
}
