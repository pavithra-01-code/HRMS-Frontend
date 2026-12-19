import { ClipboardCheck, Plus, Star, Target, Users } from 'lucide-react';
import { useCallback, useState } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useDepartmentOptions } from '@/modules/employee';
import { PERMISSIONS } from '@/permissions/permissions';

import { CalibrateDialog } from '../components/CalibrateDialog';
import { CyclePhaseCard } from '../components/CyclePhaseCard';
import { DepartmentProgressCard } from '../components/DepartmentProgressCard';
import { NewCycleDialog } from '../components/NewCycleDialog';
import { ParticipantsTable } from '../components/ParticipantsTable';
import { RatingDistributionCard } from '../components/RatingDistributionCard';
import {
  CYCLE_PHASE_META,
  MIN_GOALS,
  PERFORMANCE_ROUTES,
} from '../constants/performance.constants';
import {
  useAdvanceCycle,
  useRemindParticipants,
  useReviewCycles,
} from '../hooks/usePerformanceCycles';
import type { CycleParticipant } from '../types/performance.types';
import {
  averageScore,
  finalRating,
  nextPhase,
  phaseCompletion,
  progressByDepartment,
  ratingDistribution,
} from '../utils/cycleProgress';

const percentOf = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

/** HR-18: review cycles from goal setting through calibration, with completion tracking. */
export default function PerformanceCyclesPage() {
  const title = useNavItemLabel(PERFORMANCE_ROUTES.cycles, 'Performance Cycles');
  usePageTitle(title);

  const { can } = usePermission();
  const canManage = can(PERMISSIONS.PERFORMANCE.MANAGE_CYCLES);
  const cycles = useReviewCycles();
  const departments = useDepartmentOptions();
  const advance = useAdvanceCycle();
  const remind = useRemindParticipants();
  const [selectedId, setSelectedId] = useState<string>();
  const [creating, setCreating] = useState(false);
  const [confirmingAdvance, setConfirmingAdvance] = useState(false);
  const [calibrating, setCalibrating] = useState<CycleParticipant | null>(null);

  const all = cycles.data ?? [];
  const cycle =
    all.find((item) => item.id === selectedId) ??
    all.find((item) => item.phase !== 'CLOSED') ??
    all[0];
  const participants = cycle?.participants ?? [];
  const next = cycle ? nextPhase(cycle.phase) : undefined;
  const pending = cycle ? phaseCompletion(cycle.phase, participants).pending : 0;
  const withGoals = participants.filter((item) => item.goals >= MIN_GOALS).length;
  const selfDone = participants.filter((item) => item.selfReview === 'SUBMITTED').length;
  const managerDone = participants.filter((item) => item.managerReview === 'SUBMITTED').length;
  const rated = participants.filter((item) => finalRating(item)).length;
  const average = averageScore(participants);

  const onRemind = useCallback(
    (participant: CycleParticipant) =>
      cycle && remind.mutate({ cycle, employeeIds: [participant.employee.id] }),
    [cycle, remind],
  );

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Run review cycles end to end: goals, self and manager reviews, calibration and results."
        actions={
          <>
            {all.length > 0 && cycle && (
              <Select value={cycle.id} onValueChange={setSelectedId}>
                <SelectTrigger className="min-w-56" aria-label="Review cycle">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {all.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {canManage && (
              <Button onClick={() => setCreating(true)}>
                <Plus aria-hidden />
                New cycle
              </Button>
            )}
          </>
        }
      />

      {cycle && (
        <CyclePhaseCard
          cycle={cycle}
          canManage={canManage}
          onRemind={() => remind.mutate({ cycle })}
          onAdvance={() => setConfirmingAdvance(true)}
        />
      )}

      <StatGrid>
        <KpiCard
          label="Participants"
          value={String(participants.length)}
          icon={Users}
          tone="primary"
          footnote={`${new Set(participants.map((item) => item.manager.id)).size} reviewers`}
        />
        <KpiCard
          label="Goals agreed"
          value={`${percentOf(withGoals, participants.length)}%`}
          icon={Target}
          tone="info"
          footnote={`${withGoals} people with ${MIN_GOALS} or more goals`}
        />
        <KpiCard
          label="Reviews submitted"
          value={`${percentOf(managerDone, participants.length)}%`}
          icon={ClipboardCheck}
          tone="success"
          footnote={`${selfDone} self reviews · ${managerDone} manager reviews`}
        />
        <KpiCard
          label="Average rating"
          value={average ? average.toFixed(2) : '—'}
          suffix={average ? '/ 5' : undefined}
          icon={Star}
          tone="violet"
          footnote={`${rated} of ${participants.length} rated`}
        />
      </StatGrid>

      <QueryState query={cycles} loading={<LoadingState rows={6} />}>
        {() =>
          cycle && (
            <>
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
                <RatingDistributionCard shares={ratingDistribution(participants)} rated={rated} />
                <DepartmentProgressCard
                  phase={cycle.phase}
                  rows={progressByDepartment(cycle.phase, participants)}
                />
              </div>
              <ParticipantsTable
                phase={cycle.phase}
                participants={participants}
                departments={departments.data ?? []}
                onRemind={onRemind}
                onCalibrate={setCalibrating}
              />
            </>
          )
        }
      </QueryState>

      <NewCycleDialog
        open={creating}
        onOpenChange={setCreating}
        onCreated={(created) => setSelectedId(created.id)}
      />
      {cycle && (
        <CalibrateDialog
          cycle={cycle}
          participant={calibrating}
          onOpenChange={(open) => !open && setCalibrating(null)}
        />
      )}
      {cycle && next && (
        <ConfirmDialog
          open={confirmingAdvance}
          onOpenChange={setConfirmingAdvance}
          title={
            next === 'CLOSED'
              ? `Close ${cycle.name}?`
              : `Start ${CYCLE_PHASE_META[next].label.toLowerCase()}?`
          }
          description={
            next === 'CLOSED'
              ? 'Final ratings are shared with every participant and the cycle becomes read-only.'
              : `${CYCLE_PHASE_META[next].description}.${
                  pending
                    ? ` ${pending} people have not finished ${CYCLE_PHASE_META[cycle.phase].label.toLowerCase()}; they can still catch up, but will be flagged as late.`
                    : ''
                }`
          }
          confirmLabel={next === 'CLOSED' ? 'Close cycle' : 'Move on'}
          onConfirm={() => advance.mutateAsync(cycle)}
        />
      )}
    </PageTransition>
  );
}
