import { Bookmark, Clock, Download, Scale, TrendingDown, Users } from 'lucide-react';
import { useState } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { exportCsv } from '@/utils/export/exportCsv';

import { BreakdownTable } from '../components/BreakdownTable';
import { DashboardTiles } from '../components/DashboardTiles';
import { ExplorerChartCard } from '../components/ExplorerChartCard';
import { ExplorerControls } from '../components/ExplorerControls';
import { InsightsCard } from '../components/InsightsCard';
import { SavedViewsCard } from '../components/SavedViewsCard';
import { SaveViewDialog } from '../components/SaveViewDialog';
import {
  ANALYTICS_ROUTES,
  DIMENSION_LABELS,
  METRIC_META,
  type ChartType,
} from '../constants/analytics.constants';
import { useDeleteView, useExplore, useStudioOverview } from '../hooks/useAnalytics';
import type { ExploreQuery, SavedView } from '../types/analytics.types';
import { formatChange, metricChange } from '../utils/analyticsStats';

const DEFAULT_QUERY: ExploreQuery = { metric: 'HEADCOUNT', dimension: 'DEPARTMENT', months: 12 };

/** SA-11: slice any workforce metric, keep useful views and read the server's AI insights. */
export default function PeopleAnalyticsStudioPage() {
  const title = useNavItemLabel(ANALYTICS_ROUTES.studio, 'People Analytics Studio');
  usePageTitle(title);

  const overview = useStudioOverview();
  const [query, setQuery] = useState<ExploreQuery>(DEFAULT_QUERY);
  const [chartType, setChartType] = useState<ChartType>('BAR');
  const [activeViewId, setActiveViewId] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<SavedView | null>(null);
  const explore = useExplore(query);
  const deleteView = useDeleteView();

  const stats = overview.data;
  const newJoiners = stats?.tenure[0]?.count ?? 0;
  const women = stats?.gender.find((row) => row.key === 'female')?.count ?? 0;
  const men = stats?.gender.find((row) => row.key === 'male')?.count ?? 0;

  const changeQuery = (next: ExploreQuery) => {
    setQuery(next);
    setActiveViewId(undefined);
  };
  const changeChart = (next: ChartType) => {
    setChartType(next);
    setActiveViewId(undefined);
  };
  const openView = (view: SavedView) => {
    setQuery({ metric: view.metric, dimension: view.dimension, months: view.months });
    setChartType(view.chartType);
    setActiveViewId(view.id);
  };

  const exportSlice = () => {
    const result = explore.data;
    if (!result) return;
    exportCsv(
      `${result.metric.toLowerCase()}-by-${result.dimension.toLowerCase()}.csv`,
      result.slices,
      [
        { header: DIMENSION_LABELS[result.dimension], value: (slice) => slice.label },
        { header: 'People', value: (slice) => slice.headcount },
        { header: METRIC_META[result.metric].label, value: (slice) => slice.value },
        { header: `${result.months} months ago`, value: (slice) => slice.previous },
        {
          header: 'Change',
          value: (slice) => formatChange(metricChange(result.metric, slice.value, slice.previous)),
        },
      ],
    );
  };

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Slice any workforce metric by department, location, grade or demographics, and keep the views you use."
        actions={
          <>
            <Button variant="outline" disabled={!explore.data} onClick={exportSlice}>
              <Download aria-hidden />
              Export CSV
            </Button>
            <Button onClick={() => setSaving(true)}>
              <Bookmark aria-hidden />
              Save view
            </Button>
          </>
        }
      />

      <StatGrid>
        <KpiCard
          label="Headcount"
          value={String(stats?.headcount ?? 0)}
          icon={Users}
          tone="primary"
          footnote={`Across ${stats?.locations.length ?? 0} locations`}
        />
        <KpiCard
          label="Attrition"
          value={`${stats?.attrition ?? 0}%`}
          suffix="annualised"
          icon={TrendingDown}
          tone="violet"
          footnote={`${stats?.leavers ?? 0} leavers in the last 12 months`}
        />
        <KpiCard
          label="Average tenure"
          value={String(stats?.averageTenure ?? 0)}
          suffix="yrs"
          icon={Clock}
          tone="info"
          footnote={`${newJoiners} joined in the last year`}
        />
        <KpiCard
          label="Diversity ratio"
          value={`${stats?.femaleShare ?? 0}%`}
          suffix="women"
          icon={Scale}
          tone="success"
          footnote={`${women} women · ${men} men`}
        />
      </StatGrid>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5">
          <ExplorerControls
            query={query}
            chartType={chartType}
            onQueryChange={changeQuery}
            onChartTypeChange={changeChart}
          />
          <QueryState query={explore} loading={<LoadingState rows={6} />}>
            {(result) => (
              <>
                <ExplorerChartCard
                  result={result}
                  chartType={chartType}
                  refreshing={explore.isPlaceholderData}
                />
                <BreakdownTable result={result} />
              </>
            )}
          </QueryState>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-1">
          <InsightsCard />
          <QueryState query={overview} loading={<LoadingState rows={3} />}>
            {(loaded) => (
              <SavedViewsCard
                views={loaded.views}
                activeId={activeViewId}
                onOpen={openView}
                onDelete={setDeleting}
              />
            )}
          </QueryState>
        </div>
      </div>

      <QueryState query={overview} loading={<LoadingState rows={4} />}>
        {(loaded) => <DashboardTiles overview={loaded} />}
      </QueryState>

      <SaveViewDialog
        open={saving}
        query={query}
        chartType={chartType}
        onOpenChange={setSaving}
        onSaved={(view) => setActiveViewId(view.id)}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete “${deleting?.name ?? ''}”?`}
        description="The saved view is removed for everyone. The underlying data is not affected."
        confirmLabel="Delete view"
        destructive
        onConfirm={() => deleting && deleteView.mutateAsync(deleting)}
      />
    </PageTransition>
  );
}
