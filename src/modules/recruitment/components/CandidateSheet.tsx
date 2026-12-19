import { ArrowRight, CalendarClock, Mail, Phone, UserX } from 'lucide-react';

import { DetailList } from '@/components/common/DetailList';
import { SheetSection, SideSheet } from '@/components/common/SideSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Stepper } from '@/components/common/Stepper';
import { UserAvatar } from '@/components/common/UserAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useFormatters } from '@/hooks/ui/useFormatters';

import {
  CANDIDATE_SOURCE_LABELS,
  PIPELINE_STAGE_META,
  PIPELINE_STAGES,
  type PipelineStage,
} from '../constants/recruitment.constants';
import type { Candidate, Job } from '../types/recruitment.types';
import { RatingStars } from './RatingStars';

const STEPS = PIPELINE_STAGES.map((stage) => ({
  key: stage,
  label: PIPELINE_STAGE_META[stage].label,
}));

interface CandidateSheetProps {
  candidate: Candidate | null;
  job?: Job;
  onOpenChange: (open: boolean) => void;
  onMove: (candidate: Candidate, stage: PipelineStage) => void;
  onReject: (candidate: Candidate) => void;
}

export function CandidateSheet({
  candidate,
  job,
  onOpenChange,
  onMove,
  onReject,
}: CandidateSheetProps) {
  const format = useFormatters();
  const stageIndex = candidate ? PIPELINE_STAGES.indexOf(candidate.stage) : 0;
  const nextStage = PIPELINE_STAGES[stageIndex + 1];

  return (
    <SideSheet
      open={candidate !== null}
      onOpenChange={onOpenChange}
      width="lg"
      title={candidate?.fullName}
      description={
        candidate && [candidate.currentTitle, candidate.currentCompany].filter(Boolean).join(' at ')
      }
      header={
        candidate && (
          <div className="flex items-center gap-3">
            <UserAvatar name={candidate.fullName} src={candidate.avatarUrl} size="lg" />
            <div className="space-y-1.5">
              <StatusBadge
                tone={PIPELINE_STAGE_META[candidate.stage].tone}
                label={PIPELINE_STAGE_META[candidate.stage].label}
                className="w-fit"
              />
              <RatingStars value={candidate.rating} />
            </div>
          </div>
        )
      }
      footer={
        candidate && (
          <>
            <Button variant="outline" onClick={() => onReject(candidate)}>
              <UserX aria-hidden />
              Reject
            </Button>
            {nextStage && (
              <Button onClick={() => onMove(candidate, nextStage)}>
                {nextStage === 'HIRED'
                  ? 'Mark as hired'
                  : `Move to ${PIPELINE_STAGE_META[nextStage].label}`}
                <ArrowRight aria-hidden />
              </Button>
            )}
          </>
        )
      }
    >
      {candidate && (
        <>
          <Stepper steps={STEPS} current={stageIndex} variant="compact" />

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" asChild>
              <a href={`mailto:${candidate.email}`}>
                <Mail aria-hidden />
                {candidate.email}
              </a>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href={`tel:${candidate.phone.replace(/\s/g, '')}`}>
                <Phone aria-hidden />
                {candidate.phone}
              </a>
            </Button>
          </div>

          {candidate.nextInterview && (
            <div className="flex gap-3 rounded-lg border border-primary/30 bg-primary/5 p-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                <CalendarClock className="size-4" aria-hidden />
              </span>
              <div className="min-w-0 text-sm">
                <p className="font-semibold">{candidate.nextInterview.round}</p>
                <p className="text-muted-foreground">
                  {format.pattern(candidate.nextInterview.at, 'EEEE, d MMMM · h:mm a')}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Panel: {candidate.nextInterview.panel.join(', ')}
                </p>
              </div>
            </div>
          )}

          <SheetSection title="Application">
            <DetailList
              items={[
                { label: 'Job', value: job?.title ?? '—' },
                { label: 'Requisition', value: job ? `${job.code} · ${job.departmentName}` : '—' },
                { label: 'Hiring manager', value: job?.hiringManager.fullName ?? '—' },
                { label: 'Source', value: CANDIDATE_SOURCE_LABELS[candidate.source] },
                { label: 'Applied on', value: format.date(candidate.appliedOn) },
                { label: 'In stage since', value: format.date(candidate.stageChangedAt) },
              ]}
            />
          </SheetSection>

          <SheetSection title="Profile">
            <DetailList
              items={[
                { label: 'Experience', value: `${candidate.experienceYears} years` },
                { label: 'Location', value: candidate.location },
                {
                  label: 'Expected CTC',
                  value: candidate.expectedCtc ? format.currency(candidate.expectedCtc) : '—',
                },
                { label: 'Notice period', value: `${candidate.noticeDays} days` },
              ]}
            />
            {candidate.skills.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {candidate.skills.map((skill) => (
                  <Badge key={skill} variant="secondary" className="font-normal">
                    {skill}
                  </Badge>
                ))}
              </div>
            )}
          </SheetSection>

          <SheetSection title="Activity">
            <ol className="relative space-y-4 border-l pl-5">
              {[...candidate.events].reverse().map((event) => (
                <li key={`${event.at}-${event.label}`} className="relative">
                  <span
                    className="absolute top-1 -left-[25px] size-2.5 rounded-full border-2 border-card bg-primary"
                    aria-hidden
                  />
                  <p className="text-sm">{event.label}</p>
                  <p className="text-xs text-muted-foreground">{format.dateTime(event.at)}</p>
                </li>
              ))}
            </ol>
          </SheetSection>
        </>
      )}
    </SideSheet>
  );
}
