import { ProgressBar } from '@/components/common/ProgressBar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/utils/cn';

import type { Course } from '../types/learning.types';
import { courseStats } from '../utils/courseStats';

interface MandatoryComplianceCardProps {
  courses: readonly Course[];
  onOpen: (course: Course) => void;
}

export function MandatoryComplianceCard({ courses, onOpen }: MandatoryComplianceCardProps) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">Mandatory compliance</CardTitle>
        <CardDescription className="text-[13px]">
          Courses every assignee must finish
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-1">
          {courses.map((course) => {
            const stats = courseStats(course);
            return (
              <li key={course.id}>
                <button
                  type="button"
                  onClick={() => onOpen(course)}
                  className="w-full space-y-1.5 rounded-lg p-2 text-left transition-colors hover:bg-muted/60"
                >
                  <div className="flex items-baseline justify-between gap-2 text-[13px]">
                    <span className="truncate font-medium">{course.title}</span>
                    <span className="shrink-0 text-xs font-semibold tabular-nums">
                      {stats.completion}%
                    </span>
                  </div>
                  <ProgressBar
                    value={stats.completion}
                    label={`${course.title} completion`}
                    barClassName={stats.overdue ? 'bg-warning' : 'bg-success'}
                  />
                  <p
                    className={cn(
                      'text-xs',
                      stats.overdue ? 'text-destructive' : 'text-muted-foreground',
                    )}
                  >
                    {stats.overdue
                      ? `${stats.overdue} overdue · ${stats.assigned - stats.completed} still to finish`
                      : `${stats.assigned - stats.completed} still to finish`}
                  </p>
                </button>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
