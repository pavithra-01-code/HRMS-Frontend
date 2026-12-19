import { apiClient } from '@/services/api/apiClient';
import type { ID } from '@/types/common/common.types';

import { REPORTS_ENDPOINTS } from '../constants/reports.constants';
import type {
  BuilderConfig,
  BuilderResult,
  BuilderSourceInfo,
  CustomReport,
  CustomReportRun,
  FileFilingPayload,
  Filing,
  ReportResult,
  ReportsOverview,
  SaveCustomReportPayload,
} from '../types/reports.types';

export const reportsService = {
  overview: () => apiClient.get<ReportsOverview>(REPORTS_ENDPOINTS.overview).then((r) => r.data),

  file: (filingId: ID, payload: FileFilingPayload) =>
    apiClient.post<Filing>(REPORTS_ENDPOINTS.file(filingId), payload).then((r) => r.data),

  run: (reportKey: string) =>
    apiClient.get<ReportResult>(REPORTS_ENDPOINTS.run(reportKey)).then((r) => r.data),

  builderSources: () =>
    apiClient.get<BuilderSourceInfo[]>(REPORTS_ENDPOINTS.builderSources).then((r) => r.data),

  preview: (config: BuilderConfig) =>
    apiClient.post<BuilderResult>(REPORTS_ENDPOINTS.builderPreview, config).then((r) => r.data),

  runBuilder: (config: BuilderConfig) =>
    apiClient.post<BuilderResult>(REPORTS_ENDPOINTS.builderRun, config).then((r) => r.data),

  customReports: () =>
    apiClient.get<CustomReport[]>(REPORTS_ENDPOINTS.customReports).then((r) => r.data),

  saveCustomReport: (payload: SaveCustomReportPayload) =>
    apiClient.post<CustomReport>(REPORTS_ENDPOINTS.customReports, payload).then((r) => r.data),

  deleteCustomReport: (reportId: ID) =>
    apiClient.delete(REPORTS_ENDPOINTS.customReport(reportId)).then(() => undefined),

  runCustomReport: (reportId: ID) =>
    apiClient
      .post<CustomReportRun>(REPORTS_ENDPOINTS.customReportRun(reportId))
      .then((r) => r.data),
};
