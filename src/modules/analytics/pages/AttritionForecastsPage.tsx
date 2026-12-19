import { Download, ShieldAlert, TrendingUp, Users, Wallet } from 'lucide-react';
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
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { exportCsv } from '@/utils/export/exportCsv';

import { AttritionRiskTable } from '../components/AttritionRiskTable';
import { DepartmentCostCard } from '../components/DepartmentCostCard';
import { FlightRiskCard } from '../components/FlightRiskCard';
import { ForecastChartCard } from '../components/ForecastChartCard';
import { SaveScenarioDialog } from '../components/SaveScenarioDialog';
import { ScenarioCompareCard } from '../components/ScenarioCompareCard';
import { ScenarioInputsCard } from '../components/ScenarioInputsCard';
import { ANALYTICS_ROUTES } from '../constants/analytics.constants';
import { useDeleteScenario, useForecastBaseline } from '../hooks/useAnalytics';
import type { SavedScenario, ScenarioInputs } from '../types/analytics.types';
import {
  countByRisk,
  projectDepartments,
  projectForecast,
  summariseForecast,
  type ForecastStart,
} from '../utils/forecast';

/** Cost growth above this share of the run rate is called out. */
const COST_WARNING_PCT = 12;
const EMPTY_START: ForecastStart = { month: '', headcount: 0, monthlyCost: 0 };

/** SA-12: what-if forecasts of headcount and people cost, and who is likely to leave. */
export default function AttritionForecastsPage() {
  const title = useNavItemLabel(ANALYTICS_ROUTES.forecasts, 'Attrition & Cost Forecasts');
  usePageTitle(title);

  const format = useFormatters();
  const baseline = useForecastBaseline();
  const deleteScenario = useDeleteScenario();
  const [edited, setEdited] = useState<ScenarioInputs | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<SavedScenario | null>(null);

  const data = baseline.data;
  const inputs = edited ?? data?.defaults;
  const lastActual = data?.actuals.at(-1);
  const start: ForecastStart = lastActual ?? EMPTY_START;
  const projection = inputs && lastActual ? projectForecast(start, inputs) : [];
  const summary = summariseForecast(start, projection);
  const risk = countByRisk(data?.risks ?? []);
  const headcountChange = summary.endHeadcount - start.headcount;

  const exportForecast = () =>
    exportCsv('people-cost-forecast.csv', projection, [
      { header: 'Month', value: (month) => month.month },
      { header: 'Headcount', value: (month) => Math.round(month.headcount) },
      { header: 'Hires', value: (month) => Math.round(month.hires * 10) / 10 },
      { header: 'Exits', value: (month) => Math.round(month.leavers * 10) / 10 },
      { header: 'Monthly cost', value: (month) => Math.round(month.monthlyCost) },
    ]);

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Model hiring, increments and attrition to see headcount and people cost for the next 12 months, and who is most likely to leave."
        actions={
          <Button variant="outline" disabled={!projection.length} onClick={exportForecast}>
            <Download aria-hidden />
            Export forecast
          </Button>
        }
      />

      <StatGrid>
        <KpiCard
          label="Projected headcount (12m)"
          value={format.number(summary.endHeadcount)}
          icon={Users}
          tone="primary"
          footnote={`${headcountChange >= 0 ? '+' : ''}${headcountChange} from ${start.headcount} today · ${summary.hires} hires, ${summary.leavers} exits`}
        />
        <KpiCard
          label="Projected annual cost"
          value={format.compactCurrency(summary.annualCost)}
          icon={Wallet}
          tone="info"
          footnote={`Run rate today ${format.compactCurrency(summary.runRate)} a year`}
        />
        <KpiCard
          label="Cost change"
          value={`${summary.costChangePct > 0 ? '+' : ''}${summary.costChangePct}%`}
          icon={TrendingUp}
          tone={summary.costChangePct > COST_WARNING_PCT ? 'warning' : 'success'}
          footnote="Next 12 months against today's run rate"
        />
        <KpiCard
          label="High-risk employees"
          value={String(risk.HIGH)}
          icon={ShieldAlert}
          tone={risk.HIGH ? 'danger' : 'success'}
          footnote={`${risk.MEDIUM} more at medium risk`}
        />
      </StatGrid>

      <QueryState query={baseline} loading={<LoadingState rows={6} />}>
        {(loaded) => {
          const current = inputs ?? loaded.defaults;
          return (
            <>
              <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[22rem_minmax(0,1fr)]">
                <ScenarioInputsCard
                  inputs={current}
                  baseline={loaded.defaults}
                  onChange={setEdited}
                />
                <ForecastChartCard actuals={loaded.actuals} projection={projection} />
              </div>
              <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
                <DepartmentCostCard
                  rows={projectDepartments(loaded.departments, start.month, current)}
                />
                <ScenarioCompareCard
                  start={start}
                  inputs={current}
                  baseline={loaded.defaults}
                  scenarios={loaded.scenarios}
                  onSave={() => setSaving(true)}
                  onLoad={(scenario) => setEdited(scenario.inputs)}
                  onDelete={setDeleting}
                />
              </div>
              <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
                <div className="min-w-0 space-y-3">
                  <div>
                    <h2 className="text-base font-semibold">Attrition risk</h2>
                    <p className="text-[13px] text-muted-foreground">
                      Scored on the server from promotion history, pay position, manager changes,
                      engagement pulse and overtime
                    </p>
                  </div>
                  <AttritionRiskTable risks={loaded.risks} />
                </div>
                <FlightRiskCard risks={loaded.risks} />
              </div>
            </>
          );
        }}
      </QueryState>

      {inputs && <SaveScenarioDialog open={saving} inputs={inputs} onOpenChange={setSaving} />}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete “${deleting?.name ?? ''}”?`}
        description="The saved scenario is removed for everyone who plans with it."
        confirmLabel="Delete scenario"
        destructive
        onConfirm={() => deleting && deleteScenario.mutateAsync(deleting)}
      />
    </PageTransition>
  );
}
