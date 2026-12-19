import {
  AlertTriangle,
  Briefcase,
  CalendarClock,
  GraduationCap,
  MessageSquare,
  TrendingDown,
  Users,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';

import { MetricCard } from '@/components/common/MetricCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';

import { AttritionByDepartmentCard } from '../components/AttritionByDepartmentCard';
import { ComplianceCalendar } from '../components/ComplianceCalendar';
import { FileFilingDialog } from '../components/FileFilingDialog';
import { ReportLibrary } from '../components/ReportLibrary';
import { WorkforceTrendCard } from '../components/WorkforceTrendCard';
import { DUE_WINDOW_DAYS, FILING_TYPE_META, REPORTS_ROUTES } from '../constants/reports.constants';
import { useReportsOverview, useRunReport } from '../hooks/useReports';
import type { Filing } from '../types/reports.types';
import {
  annualisedAttrition,
  byFilingUrgency,
  daysUntil,
  filingState,
  netChange,
} from '../utils/reportStats';

/** HR-23: workforce analytics, statutory filings, standard library, and module report hub. */
export default function ReportsPage() {
  const title = useNavItemLabel(REPORTS_ROUTES.home, 'Reports');
  usePageTitle(title);

  const format = useFormatters();
  const overview = useReportsOverview();
  const run = useRunReport();
  const [filing, setFiling] = useState<Filing | null>(null);

  const today = new Date();
  const trend = overview.data?.trend ?? [];
  const filings = overview.data?.filings ?? [];
  const ops = overview.data?.ops;
  const headcount = trend.at(-1)?.headcount ?? ops?.employees ?? 0;
  const change = netChange(trend);
  const leavers = trend.reduce((total, month) => total + month.leavers, 0);
  const open = filings.filter((item) => !item.filedOn).sort(byFilingUrgency);
  const overdue = open.filter((item) => filingState(item, today) === 'OVERDUE');
  const dueSoon = open.filter((item) => {
    const days = daysUntil(item, today);
    return days >= 0 && days <= DUE_WINDOW_DAYS;
  });
  const next = dueSoon[0];

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Workforce snapshot, analytics, statutory filings and downloadable reports from live modules."
      />

      {ops ? (
        <StatGrid>
          <MetricCard label="Employees" value={ops.employees} tone="info" icon={Users} />
          <MetricCard
            label="Pending expenses"
            value={ops.pendingExpenses}
            tone="violet"
            icon={Wallet}
          />
          <MetricCard
            label="Open tickets"
            value={ops.openTickets}
            tone="warning"
            icon={MessageSquare}
          />
          <MetricCard label="Open jobs" value={ops.openJobs} tone="success" icon={Briefcase} />
          <MetricCard
            label="Surveys"
            value={ops.activeSurveys}
            tone="info"
            icon={MessageSquare}
          />
          <MetricCard
            label="Training"
            value={ops.trainingPrograms}
            tone="violet"
            icon={GraduationCap}
          />
        </StatGrid>
      ) : null}

      <StatGrid>
        <MetricCard
          label="Headcount"
          value={String(headcount)}
          tone="primary"
          icon={Users}
          footnote={`${change >= 0 ? '+' : ''}${change} over ${trend.length || 0} months`}
        />
        <MetricCard
          label="Attrition"
          value={`${annualisedAttrition(trend)}%`}
          tone="violet"
          icon={TrendingDown}
          footnote={`${leavers} leavers in ${trend.length || 0} months`}
        />
        <MetricCard
          label="Filings due"
          value={String(dueSoon.length)}
          tone="warning"
          icon={CalendarClock}
          footnote={
            next
              ? `Next: ${FILING_TYPE_META[next.type].label} on ${format.date(next.dueDate)}`
              : 'Nothing due'
          }
        />
        <MetricCard
          label="Overdue"
          value={String(overdue.length)}
          tone={overdue.length ? 'danger' : 'success'}
          icon={AlertTriangle}
          footnote={
            overdue[0] ? FILING_TYPE_META[overdue[0].type].label : 'Every filing is on time'
          }
        />
      </StatGrid>

      <QueryState query={overview} loading={<LoadingState variant="page" />}>
        {(loaded) => (
          <Tabs defaultValue="reports" className="min-w-0 gap-4">
            <TabsList className="w-full sm:w-fit">
              <TabsTrigger value="reports">Reports</TabsTrigger>
              <TabsTrigger value="compliance">Compliance</TabsTrigger>
            </TabsList>
            <TabsContent value="reports" className="min-w-0 space-y-5">
              <WorkforceTrendCard trend={loaded.trend} />
              <AttritionByDepartmentCard departments={loaded.departments} />
              <ReportLibrary
                reports={loaded.reports}
                runningKey={run.isPending ? run.variables.key : undefined}
                onRun={(report) => run.mutate(report)}
              />
            </TabsContent>
            <TabsContent value="compliance" className="min-w-0">
              <ComplianceCalendar filings={loaded.filings} onFile={setFiling} />
            </TabsContent>
          </Tabs>
        )}
      </QueryState>

      <FileFilingDialog filing={filing} onOpenChange={(isOpen) => !isOpen && setFiling(null)} />
    </PageTransition>
  );
}
