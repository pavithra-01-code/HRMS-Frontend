import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';
import { exportCsv } from '@/utils/export/exportCsv';

import { FILING_TYPE_META, REPORT_SCHEDULE_META } from '../constants/reports.constants';
import { reportsKeys, reportsQueries } from '../queries/reports.queries';
import { reportsService } from '../services/reports.service';
import type {
  BuilderConfig,
  BuilderResult,
  CustomReport,
  CustomReportRun,
  FileFilingPayload,
  Filing,
  ReportDefinition,
  ReportResult,
  SaveCustomReportPayload,
} from '../types/reports.types';
import { reportFileName } from '../utils/reportBuilder';

export function useReportsOverview() {
  return useQuery(reportsQueries.overview());
}

function useInvalidateReports() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: reportsKeys.all });
}

export function useFileFiling() {
  const invalidate = useInvalidateReports();
  return useApiMutation<Filing, FileFilingPayload & { filing: Filing }>({
    mutationFn: ({ filing, ...payload }) => reportsService.file(filing.id, payload),
    successMessage: (filing) =>
      `${FILING_TYPE_META[filing.type].label} for ${filing.period} marked as filed`,
    errorTitle: 'Could not record the filing',
    onSuccess: invalidate,
  });
}

export function useBuilderSources() {
  return useQuery(reportsQueries.builderSources());
}

export function useReportPreview(config: BuilderConfig) {
  return useQuery({ ...reportsQueries.preview(config), enabled: config.columns.length > 0 });
}

export function useCustomReports() {
  return useQuery(reportsQueries.customReports());
}

function downloadResult(name: string, result: BuilderResult) {
  exportCsv(
    `${reportFileName(name)}.csv`,
    result.rows,
    result.columns.map((column) => ({ header: column.label, value: (row) => row[column.key] })),
  );
}

/** Runs the builder's report over every matching row and downloads it as CSV. */
export function useRunBuilderReport() {
  return useApiMutation<BuilderResult, { name: string; config: BuilderConfig }>({
    mutationFn: ({ config }) => reportsService.runBuilder(config),
    successMessage: (result) => `${result.rows.length} rows downloaded`,
    errorTitle: 'Could not run the report',
    onSuccess: (result, { name }) => downloadResult(name, result),
  });
}

export function useSaveCustomReport() {
  const invalidate = useInvalidateReports();
  return useApiMutation<CustomReport, SaveCustomReportPayload>({
    mutationFn: reportsService.saveCustomReport,
    successMessage: (report) =>
      report.schedule === 'NONE'
        ? `Saved “${report.name}”`
        : `Saved “${report.name}”, emailed ${REPORT_SCHEDULE_META[report.schedule].label.toLowerCase()}`,
    errorTitle: 'Could not save the report',
    onSuccess: invalidate,
  });
}

export function useDeleteCustomReport() {
  const invalidate = useInvalidateReports();
  return useApiMutation<undefined, CustomReport>({
    mutationFn: (report) => reportsService.deleteCustomReport(report.id),
    successMessage: (_, report) => `Deleted “${report.name}”`,
    errorTitle: 'Could not delete the report',
    onSuccess: invalidate,
  });
}

export function useRunCustomReport() {
  const invalidate = useInvalidateReports();
  return useApiMutation<CustomReportRun, CustomReport>({
    mutationFn: (report) => reportsService.runCustomReport(report.id),
    successMessage: (run) => `${run.name}: ${run.result.rows.length} rows downloaded`,
    errorTitle: 'Could not run the report',
    onSuccess: (run) => {
      downloadResult(run.name, run.result);
      return invalidate();
    },
  });
}

/** Runs a report on the server and downloads the result as CSV. */
export function useRunReport() {
  const invalidate = useInvalidateReports();
  return useApiMutation<ReportResult, ReportDefinition>({
    mutationFn: (report) => reportsService.run(report.key),
    successMessage: (result) => `${result.title}: ${result.rows.length} rows downloaded`,
    errorTitle: 'Could not run the report',
    onSuccess: (result, report) => {
      exportCsv(
        `${report.key}.csv`,
        result.rows,
        result.columns.map((header, index) => ({ header, value: (row) => row[index] ?? '' })),
      );
      return invalidate();
    },
  });
}
