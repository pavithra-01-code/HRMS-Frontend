import { differenceInCalendarDays } from 'date-fns';
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarClock,
  Clock3,
  MoreHorizontal,
  UserX,
} from 'lucide-react';
import type { DragEvent, MouseEvent } from 'react';

import { UserAvatar } from '@/components/common/UserAvatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import {
  CANDIDATE_SOURCE_LABELS,
  PIPELINE_STAGE_META,
  PIPELINE_STAGES,
  STALE_STAGE_DAYS,
  type PipelineStage,
} from '../constants/recruitment.constants';
import type { Candidate, Job } from '../types/recruitment.types';
import { RatingStars } from './RatingStars';

/** The menu lives in a portal, but React still bubbles its clicks to the card. */
const stopCardClick = (event: MouseEvent) => event.stopPropagation();

export const CANDIDATE_DRAG_TYPE = 'application/x-hrms-candidate';

interface CandidateCardProps {
  candidate: Candidate;
  /** Shown when the board mixes several jobs. */
  job?: Job;
  dragging: boolean;
  onDragStart: (candidate: Candidate) => void;
  onDragEnd: () => void;
  onOpen: (candidate: Candidate) => void;
  onMove: (candidate: Candidate, stage: PipelineStage) => void;
  onReject: (candidate: Candidate) => void;
}

export function CandidateCard({
  candidate,
  job,
  dragging,
  onDragStart,
  onDragEnd,
  onOpen,
  onMove,
  onReject,
}: CandidateCardProps) {
  const format = useFormatters();
  const daysInStage = differenceInCalendarDays(new Date(), new Date(candidate.stageChangedAt));
  const stale = daysInStage > STALE_STAGE_DAYS && candidate.stage !== 'HIRED';
  const otherStages = PIPELINE_STAGES.filter((stage) => stage !== candidate.stage);

  const startDrag = (event: DragEvent) => {
    event.dataTransfer.setData(CANDIDATE_DRAG_TYPE, candidate.id);
    event.dataTransfer.effectAllowed = 'move';
    onDragStart(candidate);
  };

  return (
    <div
      draggable
      onDragStart={startDrag}
      onDragEnd={onDragEnd}
      onClick={() => onOpen(candidate)}
      className={cn(
        'group cursor-grab space-y-3 rounded-lg border bg-card p-3 shadow-xs transition hover:border-primary/40 hover:shadow-sm active:cursor-grabbing',
        dragging && 'opacity-40',
      )}
    >
      <div className="flex items-start gap-2.5">
        <UserAvatar name={candidate.fullName} src={candidate.avatarUrl} />
        <div className="min-w-0 flex-1">
          <button
            type="button"
            className="block max-w-full truncate text-left text-[13px] font-semibold hover:text-primary focus-visible:underline focus-visible:outline-none"
            onClick={(event) => {
              event.stopPropagation();
              onOpen(candidate);
            }}
          >
            {candidate.fullName}
          </button>
          <p className="truncate text-xs text-muted-foreground">
            {candidate.currentTitle ?? 'Candidate'}
            {candidate.currentCompany && ` · ${candidate.currentCompany}`}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-xs"
              className="-mr-1 shrink-0 text-muted-foreground"
              aria-label={`Actions for ${candidate.fullName}`}
              onClick={stopCardClick}
            >
              <MoreHorizontal aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48" onClick={stopCardClick}>
            <DropdownMenuLabel className="text-xs text-muted-foreground">Move to</DropdownMenuLabel>
            {otherStages.map((stage) => (
              <DropdownMenuItem key={stage} onSelect={() => onMove(candidate, stage)}>
                <ArrowRight aria-hidden />
                {PIPELINE_STAGE_META[stage].label}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => onReject(candidate)}>
              <UserX aria-hidden />
              Reject
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {job && (
        <p className="flex items-center gap-1.5 truncate text-xs font-medium text-foreground/80">
          <BriefcaseBusiness className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          <span className="truncate">{job.title}</span>
        </p>
      )}

      <div className="flex items-center justify-between gap-2">
        <RatingStars value={candidate.rating} />
        <span className="truncate text-[11px] text-muted-foreground">
          {candidate.experienceYears} yrs · {CANDIDATE_SOURCE_LABELS[candidate.source]}
        </span>
      </div>

      {candidate.nextInterview && (
        <div className="flex items-center gap-2 rounded-md bg-primary/8 px-2 py-1.5 text-[11px] text-primary">
          <CalendarClock className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">
            <span className="font-semibold">
              {format.pattern(candidate.nextInterview.at, 'EEE d MMM, h:mm a')}
            </span>
            {` · ${candidate.nextInterview.round}`}
          </span>
        </div>
      )}

      <p
        className={cn(
          'flex items-center gap-1.5 text-[11px] text-muted-foreground',
          stale && 'font-medium text-warning',
        )}
      >
        <Clock3 className="size-3.5" aria-hidden />
        {daysInStage === 0
          ? 'Moved here today'
          : `${daysInStage}d in ${PIPELINE_STAGE_META[candidate.stage].label.toLowerCase()}`}
      </p>
    </div>
  );
}
