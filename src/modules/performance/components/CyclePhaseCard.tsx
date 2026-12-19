import { differenceInCalendarDays, parseISO } from 'date-fns';
import { ArrowRight, BellRing, Lock } from 'lucide-react';

import { ProgressBar } from '@/components/common/ProgressBar';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Stepper } from '@/components/common/Stepper';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';

import {
  CYCLE_PHASE_META,
  CYCLE_PHASES,
  CYCLE_TYPE_LABELS,
} from '../constants/performance.constants';
import type { ReviewCycle } from '../types/performance.types';
import { nextPhase, phaseCompletion } from '../utils/cycleProgress';

interface CyclePhaseCardProps {
  cycle: ReviewCycle;
  canManage: boolean;
  onRemind: () => void;
  onAdvance: () => void;
}

export function CyclePhaseCard({ cycle, canManage, onRemind, onAdvance }: CyclePhaseCardProps) {
  const format = useFormatters();
  const { phase } = cycle;
  const closed = phase === 'CLOSED';
  const next = nextPhase(phase);
  const completion = phaseCompletion(phase, cycle.participants);
  const deadline = phase === 'CLOSED' ? undefined : cycle.deadlines[phase];
  const daysLeft = deadline ? differenceInCalendarDays(parseISO(deadline), new Date()) : undefined;

  const steps = CYCLE_PHASES.map((phase) => ({
    key: phase,
    label: CYCLE_PHASE_META[phase].label,
    description:
      phase === 'CLOSED'
        ? cycle.closedAt
          ? `Closed ${format.date(cycle.closedAt)}`
          : CYCLE_PHASE_META.CLOSED.description
        : `Due ${format.date(cycle.deadlines[phase])}`,
  }));

  return (
    <Card>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold">{cycle.name}</h2>
              <StatusBadge
                tone={CYCLE_PHASE_META[cycle.phase].tone}
                label={CYCLE_PHASE_META[cycle.phase].label}
              />
            </div>
            <p className="text-[13px] text-muted-foreground">
              {CYCLE_TYPE_LABELS[cycle.type]} · {format.date(cycle.periodStart)} –{' '}
              {format.date(cycle.periodEnd)} · {cycle.participants.length} participants
            </p>
          </div>
          {canManage && !closed && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={onRemind} disabled={completion.pending === 0}>
                <BellRing aria-hidden />
                Remind {completion.pending} pending
              </Button>
              {next && (
                <Button onClick={onAdvance}>
                  {next === 'CLOSED' ? <Lock aria-hidden /> : <ArrowRight aria-hidden />}
                  {next === 'CLOSED'
                    ? 'Close cycle'
                    : `Start ${CYCLE_PHASE_META[next].label.toLowerCase()}`}
                </Button>
              )}
            </div>
          )}
        </div>

        <Stepper
          steps={steps}
          current={closed ? CYCLE_PHASES.length : CYCLE_PHASES.indexOf(cycle.phase)}
        />

        {!closed && (
          <div className="space-y-2 rounded-lg bg-muted/50 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
              <p>
                <span className="font-medium">{CYCLE_PHASE_META[cycle.phase].label}</span>
                <span className="text-muted-foreground">
                  {' '}
                  · {completion.done} of {cycle.participants.length} done
                </span>
              </p>
              {daysLeft !== undefined && (
                <p
                  className={
                    daysLeft < 0 ? 'font-medium text-destructive' : 'text-muted-foreground'
                  }
                >
                  {daysLeft < 0
                    ? `${-daysLeft} days past the deadline`
                    : daysLeft === 0
                      ? 'Due today'
                      : `${daysLeft} days left`}
                </p>
              )}
            </div>
            <ProgressBar
              value={completion.percent}
              label={`${CYCLE_PHASE_META[cycle.phase].label} completion`}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
