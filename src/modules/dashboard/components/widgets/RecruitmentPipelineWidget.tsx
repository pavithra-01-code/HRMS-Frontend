import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';

import { ChartCard } from '@/components/charts/ChartCard';
import { ProgressBar } from '@/components/common/ProgressBar';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { UserAvatar } from '@/components/common/UserAvatar';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { Button } from '@/components/ui/button';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { DASHBOARD_LINKS, PIPELINE_STAGE_TONES } from '../../constants/dashboard.constants';
import { useOrganisationOverview } from '../../hooks/useDashboardData';

const AVATARS_SHOWN = 3;
const AVATAR_RING = 'bg-card ring-2 ring-card';

export default function RecruitmentPipelineWidget() {
  const overview = useOrganisationOverview();
  const format = useFormatters();
  const pipeline = overview.data?.pipeline;
  const applied = pipeline?.stages[0]?.count ?? 0;

  return (
    <ChartCard
      title="Recruitment Pipeline"
      description={
        pipeline
          ? `${format.number(applied)} candidates across ${format.number(pipeline.openRoles)} open roles`
          : 'Candidates at each hiring stage'
      }
      action={pipeline && <StatusBadge tone="primary" label={`${pipeline.openRoles} open roles`} />}
    >
      <QueryState query={overview} loading={<LoadingState rows={5} />}>
        {({ pipeline: { stages, newApplicants, newApplicantsThisWeek } }) => {
          const extra = newApplicantsThisWeek - Math.min(newApplicants.length, AVATARS_SHOWN);
          return (
            <div className="flex flex-1 flex-col gap-5">
              <ul className="flex flex-1 flex-col justify-between gap-3.5">
                {stages.map((stage) => {
                  const share = applied === 0 ? 0 : (stage.count / applied) * 100;
                  const tone = PIPELINE_STAGE_TONES[stage.key];
                  return (
                    <li key={stage.key} className="space-y-2">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-medium">{stage.label}</span>
                        <span className="tabular-nums">
                          <span className="font-semibold">{format.number(stage.count)}</span>
                          <span className="ml-1.5 text-xs text-muted-foreground">
                            · {share.toFixed(1)}%
                          </span>
                        </span>
                      </div>
                      <ProgressBar
                        value={share}
                        minVisible={2}
                        label={stage.label}
                        barClassName={tone ? TONE_STYLES[tone].solid : undefined}
                      />
                    </li>
                  );
                })}
              </ul>
              <div className="flex items-center justify-between gap-2 border-t pt-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex -space-x-1.5">
                    {newApplicants.slice(0, AVATARS_SHOWN).map((person) => (
                      <UserAvatar
                        key={person.id}
                        name={person.fullName}
                        src={person.avatarUrl}
                        size="sm"
                        className={AVATAR_RING}
                      />
                    ))}
                    {extra > 0 && (
                      <span
                        className={`flex size-7 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground ${AVATAR_RING}`}
                      >
                        +{extra}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">new applicants this week</span>
                </div>
                <Button asChild variant="link" size="sm" className="h-auto p-0 font-semibold">
                  <Link to={DASHBOARD_LINKS.recruitment}>
                    View all <ArrowRight />
                  </Link>
                </Button>
              </div>
            </div>
          );
        }}
      </QueryState>
    </ChartCard>
  );
}
