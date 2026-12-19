import { Gauge, MessageCircleHeart, Radio, Send, ThumbsUp } from 'lucide-react';
import { useCallback, useState } from 'react';

import { ChartCard } from '@/components/charts/ChartCard';
import { LineChart } from '@/components/charts/LineChart';
import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useDepartmentOptions } from '@/modules/employee';
import { PERMISSIONS } from '@/permissions/permissions';

import { CommentsCard } from '../components/CommentsCard';
import { DepartmentScoresCard } from '../components/DepartmentScoresCard';
import { DriversCard } from '../components/DriversCard';
import { EnpsCard } from '../components/EnpsCard';
import { LaunchSurveyDialog } from '../components/LaunchSurveyDialog';
import { SurveysTable } from '../components/SurveysTable';
import { ENGAGEMENT_ROUTES, HEALTHY_ENPS } from '../constants/engagement.constants';
import { useCloseSurvey, useEngagementOverview, useRemindSurvey } from '../hooks/useEngagement';
import type { Survey } from '../types/engagement.types';
import { enpsScore, percentOf, responsesOf, signed } from '../utils/enps';

const TREND_SERIES = [
  { key: 'score', label: 'eNPS', color: 'var(--primary)' },
  { key: 'responseRate', label: 'Response rate %', color: 'var(--muted-foreground)' },
];

/** HR-20: eNPS, engagement drivers, survey administration and anonymous comments. */
export default function SurveysPage() {
  const title = useNavItemLabel(ENGAGEMENT_ROUTES.surveys, 'Surveys & eNPS');
  usePageTitle(title);

  const { can } = usePermission();
  const overview = useEngagementOverview();
  const departments = useDepartmentOptions();
  const remind = useRemindSurvey();
  const close = useCloseSurvey();
  const [launching, setLaunching] = useState(false);
  const [closing, setClosing] = useState<Survey | null>(null);

  const data = overview.data;
  const score = data ? enpsScore(data.enps) : 0;
  const trend = data?.trend ?? [];
  const previous = trend.at(-2)?.score;
  const live = (data?.surveys ?? []).filter((survey) => survey.status === 'LIVE');
  const liveResponses = live.reduce((total, survey) => total + survey.responded, 0);
  const drivers = data?.drivers ?? [];
  const favourable = drivers.length
    ? Math.round(drivers.reduce((total, driver) => total + driver.favourable, 0) / drivers.length)
    : 0;

  const onRemind = useCallback((survey: Survey) => remind.mutate(survey), [remind]);

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Listen to employees: eNPS, engagement drivers, pulse surveys and anonymous feedback."
        actions={
          can(PERMISSIONS.ENGAGEMENT.MANAGE_SURVEYS) && (
            <Button onClick={() => setLaunching(true)}>
              <Send aria-hidden />
              Launch survey
            </Button>
          )
        }
      />

      <StatGrid>
        <KpiCard
          label="eNPS"
          value={signed(score)}
          icon={Gauge}
          tone={score >= HEALTHY_ENPS ? 'success' : 'warning'}
          footnote={
            previous === undefined
              ? 'First survey'
              : `${signed(score - previous)} points on last quarter`
          }
        />
        <KpiCard
          label="Response rate"
          value={`${data ? percentOf(responsesOf(data.enps), data.enps.invited) : 0}%`}
          icon={MessageCircleHeart}
          tone="info"
          footnote={data ? `${responsesOf(data.enps)} of ${data.enps.invited} invited` : ''}
        />
        <KpiCard
          label="Live surveys"
          value={String(live.length)}
          icon={Radio}
          tone="primary"
          footnote={`${liveResponses} responses so far`}
        />
        <KpiCard
          label="Favourable"
          value={`${favourable}%`}
          icon={ThumbsUp}
          tone="violet"
          footnote={`Average across ${drivers.length} drivers`}
        />
      </StatGrid>

      <QueryState query={overview} loading={<LoadingState variant="page" />}>
        {(loaded) => (
          <>
            <div className="grid min-w-0 grid-cols-1 gap-5">
              <ChartCard
                title="eNPS over time"
                description={`Quarterly score and response rate; ${HEALTHY_ENPS} or more is healthy`}
              >
                <LineChart
                  data={loaded.trend.map(({ label, score, responseRate }) => ({
                    label,
                    score,
                    responseRate,
                  }))}
                  xKey="label"
                  series={TREND_SERIES}
                  height={270}
                />
              </ChartCard>
              <EnpsCard breakdown={loaded.enps} survey={loaded.enps.survey} />
            </div>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <DriversCard drivers={loaded.drivers} />
              <DepartmentScoresCard departments={loaded.departments} />
            </div>
            <SurveysTable surveys={loaded.surveys} onRemind={onRemind} onClose={setClosing} />
            <CommentsCard comments={loaded.comments} />
          </>
        )}
      </QueryState>

      <LaunchSurveyDialog
        open={launching}
        departments={departments.data ?? []}
        onOpenChange={setLaunching}
      />
      <ConfirmDialog
        open={closing !== null}
        onOpenChange={(open) => !open && setClosing(null)}
        title={closing ? `Close ${closing.title}?` : ''}
        description={
          closing
            ? `${closing.responded} of ${closing.invited} have responded. Closing stops new responses and finalises the results.`
            : ''
        }
        confirmLabel="Close survey"
        destructive
        onConfirm={() => closing && close.mutateAsync(closing)}
      />
    </PageTransition>
  );
}
