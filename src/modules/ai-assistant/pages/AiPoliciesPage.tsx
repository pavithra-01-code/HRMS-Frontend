import { Coins, MessageSquareWarning, MessagesSquare, Users } from 'lucide-react';
import { useCallback } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';

import { AiPolicyForm } from '../components/AiPolicyForm';
import { FlaggedConversationsTable } from '../components/FlaggedConversationsTable';
import { ProviderCard } from '../components/ProviderCard';
import { UsageChartCard } from '../components/UsageChartCard';
import { VersionHistoryCard } from '../components/VersionHistoryCard';
import { AI_ROUTES, BUDGET_WARNING_PERCENT } from '../constants/aiPolicies.constants';
import { useAiOverview, useReviewFlag } from '../hooks/useAiPolicies';
import type { FlaggedConversation } from '../types/aiPolicies.types';
import { forecastMonthEnd, formatTokens } from '../utils/aiBudget';

/** SA-9: AI features per role, data access, guardrails, budget and flagged conversations. */
export default function AiPoliciesPage() {
  const title = useNavItemLabel(AI_ROUTES.policies, 'AI Agent Policies');
  usePageTitle(title);

  const format = useFormatters();
  const { can } = usePermission();
  const canManage = can(PERMISSIONS.AI.MANAGE_POLICIES);
  const overview = useAiOverview();
  const reviewFlag = useReviewFlag();

  const usage = overview.data?.usage;
  const budget = overview.data?.policy.limits.monthlyTokenBudget ?? 0;
  const flags = overview.data?.flags ?? [];
  const openFlags = flags.filter((flag) => flag.status === 'OPEN').length;
  const forecast = forecastMonthEnd(usage?.tokensUsedThisMonth ?? 0, budget);
  const activeShare =
    usage && usage.eligibleUsers
      ? Math.round((usage.activeUsers30d / usage.eligibleUsers) * 100)
      : 0;
  const perUser =
    usage && usage.activeUsers30d ? Math.round(usage.messagesThisMonth / usage.activeUsers30d) : 0;

  const onReview = useCallback(
    (flag: FlaggedConversation) => reviewFlag.mutate(flag),
    [reviewFlag],
  );

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Decide which AI features run, for whom, on what data and within what budget. Requests go through the HRMS backend; this browser never holds model keys."
      />

      <StatGrid>
        <KpiCard
          label="Active users (30 days)"
          value={String(usage?.activeUsers30d ?? 0)}
          suffix={`/ ${usage?.eligibleUsers ?? 0}`}
          icon={Users}
          tone="primary"
          footnote={`${activeShare}% of eligible employees`}
        />
        <KpiCard
          label="Messages this month"
          value={format.number(usage?.messagesThisMonth ?? 0)}
          icon={MessagesSquare}
          tone="info"
          trend={usage?.daily.map((day) => day.messages)}
          footnote={`About ${perUser} per active user`}
        />
        <KpiCard
          label="Budget used"
          value={`${forecast.usedPercent}%`}
          icon={Coins}
          tone={
            forecast.usedPercent >= BUDGET_WARNING_PERCENT || forecast.projectedPercent > 100
              ? 'warning'
              : 'success'
          }
          footnote={`${formatTokens(usage?.tokensUsedThisMonth ?? 0)} of ${formatTokens(budget)} tokens · ${forecast.projectedPercent}% forecast`}
        />
        <KpiCard
          label="Flagged for review"
          value={String(openFlags)}
          icon={MessageSquareWarning}
          tone={openFlags ? 'danger' : 'success'}
          footnote={`${flags.length - openFlags} reviewed in the last 30 days`}
        />
      </StatGrid>

      <QueryState query={overview} loading={<LoadingState rows={8} />}>
        {(loaded) => (
          <>
            <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
              <AiPolicyForm
                key={loaded.history[0]?.version ?? 0}
                policy={loaded.policy}
                current={loaded.history[0]}
                tokensUsed={loaded.usage.tokensUsedThisMonth}
                canManage={canManage}
              />
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-1">
                <ProviderCard provider={loaded.provider} />
                <UsageChartCard usage={loaded.usage} />
                <VersionHistoryCard history={loaded.history} />
              </div>
            </div>
            <section className="space-y-3">
              <div>
                <h2 className="text-base font-semibold">Flagged conversations</h2>
                <p className="text-[13px] text-muted-foreground">
                  Excerpts are shown with personal data redacted. Reviewing does not reveal the full
                  conversation.
                </p>
              </div>
              <FlaggedConversationsTable flags={loaded.flags} onReview={onReview} />
            </section>
          </>
        )}
      </QueryState>
    </PageTransition>
  );
}
