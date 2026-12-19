import {
  BUILDER_SOURCES,
  PREVIEW_ROWS,
  REPORTS_ENDPOINTS,
  TREND_MONTHS,
} from '@/modules/reports/constants/reports.constants';
import type {
  BuilderConfig,
  BuilderResult,
  CustomReport,
  FileFilingPayload,
  Filing,
  SaveCustomReportPayload,
} from '@/modules/reports/types/reports.types';
import { buildReport } from '@/modules/reports/utils/reportBuilder';
import { PERMISSIONS } from '@/permissions/permissions';
import { toISODate } from '@/utils/date/parseDate';

import {
  REPORT_DEFINITIONS,
  createBuilderData,
  createCustomReports,
  createFilings,
  departmentAttrition,
  headcountTrend,
  initialLastRuns,
  runReport,
} from '../data/reports';
import { MockHttpError, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

const trend = headcountTrend(TREND_MONTHS);
const departments = departmentAttrition(trend);
let filings: Filing[] = createFilings();
const lastRuns = initialLastRuns();
const builder = createBuilderData();
let customReports: CustomReport[] = createCustomReports(builder);

function invalid(field: string, message: string): never {
  throw new MockHttpError(422, {
    code: 'VALIDATION',
    message: 'Validation failed',
    fieldErrors: { [field]: message },
  });
}

function runBuilder(config: BuilderConfig): BuilderResult {
  if (!BUILDER_SOURCES.includes(config.source)) {
    throw new MockHttpError(400, { code: 'BAD_REQUEST', message: 'Unknown data source' });
  }
  if (!config.columns.length) {
    throw new MockHttpError(400, { code: 'BAD_REQUEST', message: 'Pick at least one column' });
  }
  const result = buildReport(builder.rows[config.source], config, builder.fields[config.source]);
  return { ...result, total: result.rows.length };
}

function findCustomReport(id: string | undefined): CustomReport {
  const report = customReports.find((item) => item.id === id);
  if (!report) throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Report not found' });
  return report;
}

export const reportsHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: REPORTS_ENDPOINTS.overview,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.REPORT.VIEW);
      return {
        data: {
          trend,
          departments,
          filings,
          ops: {
            employees: trend.at(-1)?.headcount ?? 0,
            pendingExpenses: 0,
            openTickets: 0,
            openJobs: 0,
            activeSurveys: 0,
            trainingPrograms: 0,
          },
          reports: REPORT_DEFINITIONS.map((report) => ({
            ...report,
            lastRunAt: lastRuns[report.key],
          })),
        },
      };
    },
  },
  {
    method: 'POST',
    path: REPORTS_ENDPOINTS.file(':filingId'),
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.PAYROLL.PROCESS);
      const filing = filings.find((item) => item.id === request.params.filingId);
      if (!filing) {
        throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Filing not found' });
      }
      if (filing.filedOn) {
        throw new MockHttpError(409, { code: 'CONFLICT', message: 'Already marked as filed' });
      }
      const payload = request.body as FileFilingPayload;
      if (payload.filedOn > toISODate(new Date())) {
        throw new MockHttpError(422, {
          code: 'VALIDATION',
          message: 'Validation failed',
          fieldErrors: { filedOn: 'Cannot be in the future' },
        });
      }
      const filed: Filing = {
        ...filing,
        filedOn: payload.filedOn,
        reference: payload.reference.trim().toUpperCase(),
        filedBy: user.fullName,
      };
      filings = filings.map((item) => (item === filing ? filed : item));
      return { data: filed };
    },
  },
  {
    method: 'GET',
    path: REPORTS_ENDPOINTS.run(':reportKey'),
    handler: (request) => {
      requirePermission(request, PERMISSIONS.REPORT.VIEW);
      const key = request.params.reportKey ?? '';
      const result = runReport(key, filings);
      if (!result) {
        throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Report not found' });
      }
      lastRuns[key] = new Date().toISOString();
      return { data: result };
    },
  },
  {
    method: 'GET',
    path: REPORTS_ENDPOINTS.builderSources,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.REPORT.BUILD);
      return { data: builder.sources };
    },
  },
  {
    method: 'POST',
    path: REPORTS_ENDPOINTS.builderPreview,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.REPORT.BUILD);
      const result = runBuilder(request.body as BuilderConfig);
      return { data: { ...result, rows: result.rows.slice(0, PREVIEW_ROWS) } };
    },
  },
  {
    method: 'POST',
    path: REPORTS_ENDPOINTS.builderRun,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.REPORT.BUILD);
      return { data: runBuilder(request.body as BuilderConfig) };
    },
  },
  {
    method: 'GET',
    path: REPORTS_ENDPOINTS.customReports,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.REPORT.BUILD);
      return { data: customReports };
    },
  },
  {
    method: 'POST',
    path: REPORTS_ENDPOINTS.customReports,
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.REPORT.BUILD);
      const payload = request.body as SaveCustomReportPayload;
      const name = payload.name.trim();
      if (!name) invalid('name', 'Report name is required');
      if (customReports.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
        invalid('name', 'A report with this name already exists');
      }
      if (payload.schedule !== 'NONE' && payload.recipients.length === 0) {
        invalid('recipients', 'Add at least one email for a scheduled report');
      }
      runBuilder(payload.config);
      const report: CustomReport = {
        id: `custom-${Date.now()}`,
        name,
        config: payload.config,
        sharedWith: payload.sharedWith,
        schedule: payload.schedule,
        recipients: payload.recipients,
        owner: user.fullName,
        createdAt: new Date().toISOString(),
      };
      customReports = [report, ...customReports];
      return { status: 201, data: report };
    },
  },
  {
    method: 'DELETE',
    path: REPORTS_ENDPOINTS.customReport(':reportId'),
    handler: (request) => {
      requirePermission(request, PERMISSIONS.REPORT.BUILD);
      const report = findCustomReport(request.params.reportId);
      customReports = customReports.filter((item) => item !== report);
      return { status: 204 };
    },
  },
  {
    method: 'POST',
    path: REPORTS_ENDPOINTS.customReportRun(':reportId'),
    handler: (request) => {
      requirePermission(request, PERMISSIONS.REPORT.BUILD);
      const report = findCustomReport(request.params.reportId);
      const result = runBuilder(report.config);
      const updated: CustomReport = {
        ...report,
        lastRunAt: new Date().toISOString(),
        lastRunRows: result.total,
      };
      customReports = customReports.map((item) => (item === report ? updated : item));
      return { data: { name: report.name, result } };
    },
  },
];
