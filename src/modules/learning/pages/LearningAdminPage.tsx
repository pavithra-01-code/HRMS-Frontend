import { AlarmClock, BookOpen, CircleCheckBig, Plus, Users } from 'lucide-react';
import { useState } from 'react';

import { AreaChart } from '@/components/charts/AreaChart';
import { ChartCard } from '@/components/charts/ChartCard';
import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useDepartmentOptions } from '@/modules/employee';
import { PERMISSIONS } from '@/permissions/permissions';

import { AssignCourseDialog } from '../components/AssignCourseDialog';
import { CourseCatalogue } from '../components/CourseCatalogue';
import { CourseSheet } from '../components/CourseSheet';
import { MandatoryComplianceCard } from '../components/MandatoryComplianceCard';
import { NewCourseDialog } from '../components/NewCourseDialog';
import { LEARNING_ROUTES } from '../constants/learning.constants';
import { useLearningOverview, useRemindLearners } from '../hooks/useLearning';
import type { Course } from '../types/learning.types';
import { catalogueTotals, courseStats } from '../utils/courseStats';

const TREND_SERIES = [{ key: 'completions', label: 'Completions', color: 'var(--primary)' }];

/** HR-19: the course catalogue, assignments, mandatory compliance and completion trend. */
export default function LearningAdminPage() {
  const title = useNavItemLabel(LEARNING_ROUTES.admin, 'Learning Admin');
  usePageTitle(title);

  const format = useFormatters();
  const { can } = usePermission();
  const overview = useLearningOverview();
  const departments = useDepartmentOptions();
  const remind = useRemindLearners();
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [assigning, setAssigning] = useState<Course | null>(null);
  const [creating, setCreating] = useState(false);

  const courses = overview.data?.courses ?? [];
  const totals = catalogueTotals(courses);
  const mandatory = courses.filter((course) => course.mandatory);
  const mandatoryTotals = catalogueTotals(mandatory);
  const learners = new Set(
    courses.flatMap((course) => course.learners.map((learner) => learner.employee.id)),
  ).size;
  const opened = courses.find((course) => course.id === openedId) ?? null;
  const onOpen = (course: Course) => setOpenedId(course.id);
  const sorted = [...courses].sort(
    (a, b) => Number(b.mandatory) - Number(a.mandatory) || a.title.localeCompare(b.title),
  );
  const trend = (overview.data?.trend ?? []).map((month) => ({
    month: format.pattern(`${month.period}-01`, 'MMM'),
    completions: month.completions,
  }));

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Course catalogue, assignments and mandatory training compliance across the company."
        actions={
          can(PERMISSIONS.LEARNING.MANAGE) && (
            <Button onClick={() => setCreating(true)}>
              <Plus aria-hidden />
              New course
            </Button>
          )
        }
      />

      <StatGrid>
        <KpiCard
          label="Courses"
          value={String(courses.length)}
          icon={BookOpen}
          tone="primary"
          footnote={`${mandatory.length} mandatory`}
        />
        <KpiCard
          label="Learners"
          value={String(learners)}
          icon={Users}
          tone="info"
          footnote={`${format.number(totals.assigned)} enrolments`}
        />
        <KpiCard
          label="Completion rate"
          value={`${totals.completion}%`}
          icon={CircleCheckBig}
          tone="success"
          footnote={`Mandatory courses at ${mandatoryTotals.completion}%`}
        />
        <KpiCard
          label="Overdue"
          value={String(totals.overdue)}
          icon={AlarmClock}
          tone="danger"
          footnote={`${mandatoryTotals.overdue} on mandatory courses`}
        />
      </StatGrid>

      <QueryState query={overview} loading={<LoadingState variant="page" />}>
        {() => (
          <>
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
              <ChartCard
                title="Completions"
                description={`Courses finished each month, last ${trend.length} months`}
              >
                <div className="pt-3">
                  <AreaChart data={trend} xKey="month" series={TREND_SERIES} height={250} />
                </div>
              </ChartCard>
              <MandatoryComplianceCard
                courses={[...mandatory].sort(
                  (a, b) => courseStats(a).completion - courseStats(b).completion,
                )}
                onOpen={onOpen}
              />
            </div>
            <CourseCatalogue
              courses={sorted}
              onOpen={onOpen}
              onAssign={setAssigning}
              onRemind={(course) => remind.mutate(course)}
            />
          </>
        )}
      </QueryState>

      <CourseSheet
        course={opened}
        onOpenChange={(open) => !open && setOpenedId(null)}
        onAssign={setAssigning}
        onRemind={(course) => remind.mutate(course)}
      />
      <AssignCourseDialog
        course={assigning}
        departments={departments.data ?? []}
        onOpenChange={(open) => !open && setAssigning(null)}
      />
      <NewCourseDialog open={creating} onOpenChange={setCreating} />
    </PageTransition>
  );
}
