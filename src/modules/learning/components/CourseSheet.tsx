import { BellRing, UserPlus } from 'lucide-react';
import { useState } from 'react';

import { DetailList } from '@/components/common/DetailList';
import { PersonCell } from '@/components/common/PersonCell';
import { SheetSection, SideSheet } from '@/components/common/SideSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermission } from '@/hooks/auth/usePermission';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';

import {
  COURSE_CATEGORY_META,
  COURSE_FORMAT_LABELS,
  LEARNER_STATUS_META,
  LEARNER_STATUSES,
  type LearnerStatus,
} from '../constants/learning.constants';
import type { Course, CourseLearner } from '../types/learning.types';
import { courseStats, durationLabel, remindable } from '../utils/courseStats';

const ALL = 'ALL';
/** Most urgent first. */
const STATUS_ORDER: readonly LearnerStatus[] = [
  'OVERDUE',
  'NOT_STARTED',
  'IN_PROGRESS',
  'COMPLETED',
];

interface CourseSheetProps {
  course: Course | null;
  onOpenChange: (open: boolean) => void;
  onAssign: (course: Course) => void;
  onRemind: (course: Course) => void;
}

export function CourseSheet({ course, onOpenChange, onAssign, onRemind }: CourseSheetProps) {
  const format = useFormatters();
  const { can } = usePermission();
  const [status, setStatus] = useState<string>(ALL);
  const stats = course ? courseStats(course) : undefined;
  const pending = course ? remindable(course) : 0;

  const learners: CourseLearner[] = course
    ? course.learners
        .filter((learner) => status === ALL || learner.status === status)
        .sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status))
    : [];

  const dateLine = (learner: CourseLearner) => {
    if (learner.completedOn) return `Completed ${format.date(learner.completedOn)}`;
    if (learner.dueDate) return `Due ${format.date(learner.dueDate)}`;
    return `Assigned ${format.date(learner.assignedOn)}`;
  };

  return (
    <SideSheet
      open={course !== null}
      onOpenChange={(open) => {
        if (!open) setStatus(ALL);
        onOpenChange(open);
      }}
      width="lg"
      title={course?.title}
      description={course?.description}
      header={
        course && (
          <div className="flex flex-wrap gap-1.5">
            <StatusBadge
              tone={COURSE_CATEGORY_META[course.category].tone}
              label={COURSE_CATEGORY_META[course.category].label}
              dot={false}
            />
            {course.mandatory && <StatusBadge tone="danger" label="Mandatory" />}
          </div>
        )
      }
      footer={
        course &&
        can(PERMISSIONS.LEARNING.MANAGE) && (
          <>
            <Button variant="outline" disabled={!pending} onClick={() => onRemind(course)}>
              <BellRing aria-hidden />
              Remind {pending}
            </Button>
            <Button onClick={() => onAssign(course)}>
              <UserPlus aria-hidden />
              Assign
            </Button>
          </>
        )
      }
    >
      {course && stats && (
        <>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Assigned', value: stats.assigned },
              { label: 'Completed', value: `${stats.completion}%` },
              { label: 'In progress', value: stats.inProgress },
              { label: 'Overdue', value: stats.overdue },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border p-3">
                <dt className="text-xs text-muted-foreground">{item.label}</dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums">{item.value}</dd>
              </div>
            ))}
          </dl>

          <DetailList
            items={[
              { label: 'Format', value: COURSE_FORMAT_LABELS[course.format] },
              { label: 'Duration', value: durationLabel(course.durationMinutes) },
              { label: 'Owner', value: course.owner },
              { label: 'In catalogue since', value: format.date(course.createdAt) },
            ]}
          />

          <SheetSection title="Learners">
            <Tabs value={status} onValueChange={setStatus}>
              <TabsList className="h-auto w-full flex-wrap gap-0.5">
                {([ALL, ...LEARNER_STATUSES] as const).map((item) => (
                  <TabsTrigger key={item} value={item} className="h-8 flex-auto px-2.5 text-[13px]">
                    {item === ALL ? 'All' : LEARNER_STATUS_META[item].label}
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {item === ALL
                        ? stats.assigned
                        : course.learners.filter((learner) => learner.status === item).length}
                    </span>
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            {learners.length ? (
              <ul className="divide-y rounded-lg border">
                {learners.map((learner) => (
                  <li
                    key={learner.employee.id}
                    className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2.5"
                  >
                    <PersonCell
                      size="sm"
                      name={learner.employee.fullName}
                      avatarUrl={learner.employee.avatarUrl}
                      subtitle={`${learner.departmentName} · ${dateLine(learner)}`}
                    />
                    <div className="flex items-center gap-3">
                      {learner.status === 'IN_PROGRESS' && (
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {learner.progress}%
                        </span>
                      )}
                      <StatusBadge
                        tone={LEARNER_STATUS_META[learner.status].tone}
                        label={LEARNER_STATUS_META[learner.status].label}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-lg border border-dashed p-6 text-center text-[13px] text-muted-foreground">
                Nobody in this group.
              </p>
            )}
          </SheetSection>
        </>
      )}
    </SideSheet>
  );
}
