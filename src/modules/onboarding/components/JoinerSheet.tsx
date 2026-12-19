import { BellRing } from 'lucide-react';

import { DetailList } from '@/components/common/DetailList';
import { ProgressBar } from '@/components/common/ProgressBar';
import { SheetSection, SideSheet } from '@/components/common/SideSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import {
  ONBOARDING_PHASE_META,
  ONBOARDING_PHASES,
  ONBOARDING_STAGE_META,
  TASK_OWNER_META,
} from '../constants/onboarding.constants';
import type { Joiner, OnboardingTask } from '../types/onboarding.types';
import { isOverdue, joinerProgress, joiningLabel } from '../utils/onboardingProgress';

interface JoinerSheetProps {
  joiner: Joiner | null;
  onOpenChange: (open: boolean) => void;
  onToggle: (joiner: Joiner, task: OnboardingTask, done: boolean) => void;
  onRemind: (joiner: Joiner) => void;
  reminding: boolean;
}

/** The joiner's checklist by phase; ticking a task saves it straight away. */
export function JoinerSheet({
  joiner,
  onOpenChange,
  onToggle,
  onRemind,
  reminding,
}: JoinerSheetProps) {
  const format = useFormatters();
  const today = new Date();
  const progress = joiner && joinerProgress(joiner, today);

  return (
    <SideSheet
      open={joiner !== null}
      onOpenChange={onOpenChange}
      width="lg"
      title={joiner?.fullName}
      description={joiner && `${joiner.designation} · ${joiner.departmentName}`}
      header={
        joiner &&
        progress && (
          <div className="flex items-center gap-3">
            <PreviewableEmployeeAvatar
              name={joiner.fullName}
              src={joiner.avatarUrl}
              size="lg"
              designation={joiner.designation}
            />
            <div className="space-y-1">
              <StatusBadge
                tone={ONBOARDING_STAGE_META[progress.stage].tone}
                label={ONBOARDING_STAGE_META[progress.stage].label}
                className="w-fit"
              />
              <p className="text-xs text-muted-foreground">{joiningLabel(progress.daysToJoin)}</p>
            </div>
          </div>
        )
      }
      footer={
        progress &&
        progress.stage !== 'COMPLETED' && (
          <Button variant="outline" onClick={() => joiner && onRemind(joiner)} disabled={reminding}>
            <BellRing aria-hidden />
            Remind task owners
          </Button>
        )
      }
    >
      {joiner && progress && (
        <>
          <DetailList
            items={[
              { label: 'Joining date', value: format.date(joiner.joiningDate) },
              { label: 'Location', value: joiner.location },
              { label: 'Reporting manager', value: joiner.manager?.fullName ?? '—' },
              { label: 'Onboarding buddy', value: joiner.buddy?.fullName ?? 'Not assigned' },
              { label: 'Email', value: joiner.email },
              {
                label: 'Overdue tasks',
                value: (
                  <span className={cn(progress.overdue > 0 && 'font-medium text-destructive')}>
                    {progress.overdue}
                  </span>
                ),
              },
            ]}
          />

          <div className="space-y-2 rounded-lg border p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">Checklist progress</span>
              <span className="text-muted-foreground">
                <span className="font-semibold text-foreground">{progress.done}</span> of{' '}
                {progress.total} done
              </span>
            </div>
            <ProgressBar
              value={progress.percent}
              label="Checklist progress"
              barClassName={progress.stage === 'COMPLETED' ? 'bg-success' : undefined}
            />
          </div>

          {ONBOARDING_PHASES.map((phase) => {
            const tasks = joiner.tasks.filter((task) => task.phase === phase);
            const done = tasks.filter((task) => task.done).length;
            return (
              <SheetSection
                key={phase}
                title={ONBOARDING_PHASE_META[phase].label}
                action={
                  <span className="text-xs text-muted-foreground">
                    {done}/{tasks.length}
                  </span>
                }
              >
                <ul className="divide-y rounded-lg border">
                  {tasks.map((task) => {
                    const overdue = isOverdue(task, today);
                    const owner = TASK_OWNER_META[task.owner];
                    const id = `task-${task.id}`;
                    return (
                      <li key={task.id} className="flex items-start gap-3 p-3">
                        <Checkbox
                          id={id}
                          checked={task.done}
                          onCheckedChange={(checked) => onToggle(joiner, task, checked === true)}
                          className="mt-0.5"
                        />
                        <div className="min-w-0 flex-1">
                          <label
                            htmlFor={id}
                            className={cn(
                              'block cursor-pointer text-[13px] font-medium',
                              task.done && 'text-muted-foreground line-through',
                            )}
                          >
                            {task.title}
                          </label>
                          <p
                            className={cn(
                              'text-xs text-muted-foreground',
                              overdue && 'font-medium text-destructive',
                            )}
                          >
                            {task.done && task.completedBy
                              ? `Done by ${task.completedBy}`
                              : `${overdue ? 'Overdue · was due' : 'Due'} ${format.date(task.dueOn)}`}
                          </p>
                        </div>
                        <span
                          className={cn(
                            'shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-medium',
                            TONE_STYLES[owner.tone].soft,
                          )}
                        >
                          {owner.label}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </SheetSection>
            );
          })}
        </>
      )}
    </SideSheet>
  );
}
