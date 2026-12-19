import { GraduationCap } from 'lucide-react';
import { useState } from 'react';

import { ProgressBar } from '@/components/common/ProgressBar';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { notify } from '@/services/notification/toast.service';

import { TeamLeadScreen } from '../components/TeamLeadScreen';
import { TeamLeadStat } from '../components/TeamLeadStat';
import { SectionCard } from '../components/SectionCard';

interface Course {
  id: string;
  title: string;
  kind: 'Mandatory' | 'Suggested';
  due: string;
  progress: number;
}

const INITIAL: Course[] = [];

/** E-15 · Learning. */
export default function Learning() {
  const [courses, setCourses] = useState(INITIAL);
  const done = courses.filter((course) => course.progress === 100).length;

  const advance = (id: string) => {
    setCourses((current) =>
      current.map((course) =>
        course.id === id ? { ...course, progress: Math.min(100, course.progress + 20) } : course,
      ),
    );
    notify.success('Progress saved');
  };

  return (
    <TeamLeadScreen title="Learning" description="Required courses and a few picks for team leads.">
      <div className="grid gap-3 sm:grid-cols-3">
        <TeamLeadStat
          label="Assigned"
          value={String(courses.length)}
          footnote="This quarter"
          icon={GraduationCap}
        />
        <TeamLeadStat
          label="Finished"
          value={String(done)}
          footnote="Including POSH"
          icon={GraduationCap}
          tone="success"
        />
        <TeamLeadStat
          label="Due soon"
          value="1"
          footnote="Security · 31 Oct"
          icon={GraduationCap}
          tone="warning"
        />
      </div>

      <SectionCard title="Courses">
        <ul className="space-y-4">
          {courses.map((course) => (
            <li key={course.id} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium">{course.title}</p>
                  <p className="text-xs text-muted-foreground">{course.due}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge
                    label={course.kind}
                    tone={course.kind === 'Mandatory' ? 'primary' : 'info'}
                  />
                  {course.progress < 100 && (
                    <Button size="sm" variant="outline" onClick={() => advance(course.id)}>
                      {course.progress === 0 ? 'Start' : 'Continue'}
                    </Button>
                  )}
                </div>
              </div>
              <ProgressBar value={course.progress} label={course.title} />
            </li>
          ))}
        </ul>
      </SectionCard>
    </TeamLeadScreen>
  );
}
