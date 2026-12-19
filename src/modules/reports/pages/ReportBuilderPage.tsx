import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Database,
  Download,
  FilePlus2,
  FileSpreadsheet,
  Rows3,
  Save,
} from 'lucide-react';
import { useState } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Stepper } from '@/components/common/Stepper';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { useIsMobile } from '@/hooks/ui/useIsMobile';
import { usePageTitle } from '@/hooks/ui/usePageTitle';

import { ColumnsStep } from '../components/builder/ColumnsStep';
import { FiltersStep } from '../components/builder/FiltersStep';
import { GroupSortStep } from '../components/builder/GroupSortStep';
import { PreviewTable } from '../components/builder/PreviewTable';
import { SavedReportsTable } from '../components/builder/SavedReportsTable';
import { SaveReportDialog } from '../components/builder/SaveReportDialog';
import { SourceStep } from '../components/builder/SourceStep';
import {
  BUILDER_SOURCE_META,
  BUILDER_STEPS,
  PREVIEW_ROWS,
  REPORTS_ROUTES,
} from '../constants/reports.constants';
import {
  useBuilderSources,
  useCustomReports,
  useDeleteCustomReport,
  useReportPreview,
  useRunBuilderReport,
  useRunCustomReport,
} from '../hooks/useReports';
import type { BuilderConfig, BuilderSourceInfo, CustomReport } from '../types/reports.types';
import { isCompleteFilter } from '../utils/reportBuilder';

const EMPTY_CONFIG: BuilderConfig = { source: 'EMPLOYEES', columns: [], filters: [] };

const startConfig = (info: BuilderSourceInfo): BuilderConfig => ({
  source: info.source,
  columns: [...info.defaultColumns],
  filters: [],
});

/** SA-13: build a custom report step by step, preview it live, then run, save or schedule it. */
export default function ReportBuilderPage() {
  const title = useNavItemLabel(REPORTS_ROUTES.builder, 'Report Builder');
  usePageTitle(title);

  const format = useFormatters();
  const isMobile = useIsMobile();
  const sources = useBuilderSources();
  const customReports = useCustomReports();
  const runBuilder = useRunBuilderReport();
  const runCustom = useRunCustomReport();
  const deleteReport = useDeleteCustomReport();
  const [draft, setDraft] = useState<BuilderConfig | null>(null);
  const [loaded, setLoaded] = useState<CustomReport | null>(null);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<CustomReport | null>(null);

  const firstSource = sources.data?.[0];
  const config = draft ?? (firstSource ? startConfig(firstSource) : EMPTY_CONFIG);
  const preview = useReportPreview(config);
  const sourceInfo = sources.data?.find((info) => info.source === config.source);
  const fields = sourceInfo?.fields ?? [];
  const activeFilters = config.filters.filter((filter) => isCompleteFilter(filter, fields)).length;

  const reports = customReports.data ?? [];
  const scheduled = reports.filter((report) => report.schedule !== 'NONE');
  const recipients = new Set(scheduled.flatMap((report) => report.recipients)).size;
  const shared = reports.filter((report) => report.sharedWith.length > 0).length;
  const totalRows = (sources.data ?? []).reduce((total, info) => total + info.rowCount, 0);
  const reportName = loaded?.name ?? `${BUILDER_SOURCE_META[config.source].label} report`;
  const lastStep = BUILDER_STEPS.length - 1;
  const current = BUILDER_STEPS[step] ?? BUILDER_STEPS[0];

  const update = (patch: Partial<BuilderConfig>) => setDraft({ ...config, ...patch });
  const reset = () => {
    setDraft(null);
    setLoaded(null);
    setStep(0);
  };
  const openReport = (report: CustomReport) => {
    setDraft(report.config);
    setLoaded(report);
    setStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Pick a data source, choose columns and filters, and preview the result before you run, save or schedule it."
        actions={
          <Button variant="outline" onClick={reset}>
            <FilePlus2 aria-hidden />
            New report
          </Button>
        }
      />

      <StatGrid>
        <KpiCard
          label="Saved reports"
          value={String(reports.length)}
          icon={FileSpreadsheet}
          tone="primary"
          footnote={`${shared} shared with other roles`}
        />
        <KpiCard
          label="Scheduled"
          value={String(scheduled.length)}
          icon={CalendarClock}
          tone="violet"
          footnote={`Emailed to ${recipients} ${recipients === 1 ? 'recipient' : 'recipients'}`}
        />
        <KpiCard
          label="Data sources"
          value={String(sources.data?.length ?? 0)}
          icon={Database}
          tone="info"
          footnote={`${format.number(totalRows)} rows available`}
        />
        <KpiCard
          label="Matching rows"
          value={format.number(preview.data?.total ?? 0)}
          icon={Rows3}
          tone="success"
          footnote={`${BUILDER_SOURCE_META[config.source].label} · ${activeFilters} ${activeFilters === 1 ? 'filter' : 'filters'}`}
        />
      </StatGrid>

      <QueryState query={sources} loading={<LoadingState rows={5} />}>
        {(loadedSources) => (
          <Card>
            <CardHeader className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">
                  {loaded ? `Editing a copy of “${loaded.name}”` : 'New report'}
                </p>
                {loaded && (
                  <StatusBadge tone="info" label="Saving creates a new report" dot={false} />
                )}
              </div>
              {isMobile ? (
                <p className="text-[13px]">
                  <span className="text-muted-foreground">
                    Step {step + 1} of {BUILDER_STEPS.length} ·
                  </span>{' '}
                  <span className="font-semibold">{current.label}</span>
                </p>
              ) : (
                <Stepper steps={BUILDER_STEPS} current={step} />
              )}
            </CardHeader>
            <CardContent>
              {step === 0 && (
                <SourceStep
                  sources={loadedSources}
                  value={config.source}
                  onChange={(info) => {
                    if (info.source === config.source) return;
                    setDraft(startConfig(info));
                    setLoaded(null);
                  }}
                />
              )}
              {step === 1 && (
                <ColumnsStep
                  fields={fields}
                  columns={config.columns}
                  onChange={(columns) => update({ columns })}
                />
              )}
              {step === 2 && (
                <FiltersStep
                  fields={fields}
                  filters={config.filters}
                  onChange={(filters) => update({ filters })}
                />
              )}
              {step === 3 && (
                <GroupSortStep
                  config={config}
                  fields={fields}
                  onChange={(patch) => update(patch)}
                />
              )}
            </CardContent>
            <CardFooter className="flex flex-wrap justify-between gap-2 border-t">
              <Button
                variant="outline"
                disabled={step === 0}
                onClick={() => setStep((value) => Math.max(0, value - 1))}
              >
                <ArrowLeft aria-hidden />
                Back
              </Button>
              {step < lastStep ? (
                <Button onClick={() => setStep((value) => Math.min(lastStep, value + 1))}>
                  Next: {BUILDER_STEPS[step + 1]?.label}
                  <ArrowRight aria-hidden />
                </Button>
              ) : (
                <Button disabled={!config.columns.length} onClick={() => setSaving(true)}>
                  <Save aria-hidden />
                  Save report
                </Button>
              )}
            </CardFooter>
          </Card>
        )}
      </QueryState>

      <PreviewTable
        query={preview}
        hasColumns={config.columns.length > 0}
        header={
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-semibold">Live preview</h2>
              <p className="text-[13px] text-muted-foreground">
                {preview.data
                  ? `First ${Math.min(PREVIEW_ROWS, preview.data.total)} of ${format.number(preview.data.total)} matching rows`
                  : 'Updates as you change the report'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                disabled={!config.columns.length || runBuilder.isPending}
                onClick={() => runBuilder.mutate({ name: reportName, config })}
              >
                <Download aria-hidden />
                Run & download CSV
              </Button>
              <Button disabled={!config.columns.length} onClick={() => setSaving(true)}>
                <Save aria-hidden />
                Save report
              </Button>
            </div>
          </div>
        }
      />

      <section className="space-y-3">
        <div>
          <h2 className="text-base font-semibold">Saved custom reports</h2>
          <p className="text-[13px] text-muted-foreground">
            Open one to edit a copy, or run it to download the latest data
          </p>
        </div>
        <QueryState query={customReports} loading={<LoadingState rows={4} />}>
          {(list) => (
            <SavedReportsTable
              reports={list}
              runningId={runCustom.isPending ? runCustom.variables.id : undefined}
              onOpen={openReport}
              onRun={(report) => runCustom.mutate(report)}
              onDelete={setDeleting}
            />
          )}
        </QueryState>
      </section>

      <SaveReportDialog
        open={saving}
        config={config}
        onOpenChange={setSaving}
        onSaved={(report) => setLoaded(report)}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete “${deleting?.name ?? ''}”?`}
        description={
          deleting?.schedule !== 'NONE'
            ? 'Scheduled emails stop and people it was shared with lose access.'
            : 'People it was shared with lose access to it.'
        }
        confirmLabel="Delete report"
        destructive
        onConfirm={() => deleting && deleteReport.mutateAsync(deleting)}
      />
    </PageTransition>
  );
}
