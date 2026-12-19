import { Inbox } from 'lucide-react';
import { useState, type DragEvent } from 'react';

import { TONE_STYLES } from '@/components/common/tones';
import { cn } from '@/utils/cn';

import {
  PIPELINE_STAGE_META,
  PIPELINE_STAGES,
  type PipelineStage,
} from '../constants/recruitment.constants';
import type { Candidate, Job } from '../types/recruitment.types';
import { CANDIDATE_DRAG_TYPE, CandidateCard } from './CandidateCard';

interface PipelineBoardProps {
  candidates: Candidate[];
  jobsById: ReadonlyMap<string, Job>;
  /** Show the job on each card, for the "all jobs" view. */
  showJob: boolean;
  onOpen: (candidate: Candidate) => void;
  onMove: (candidate: Candidate, stage: PipelineStage) => void;
  onReject: (candidate: Candidate) => void;
}

/** Kanban of hiring stages. Cards drag between columns; the card menu does the same by keyboard. */
export function PipelineBoard({
  candidates,
  jobsById,
  showJob,
  onOpen,
  onMove,
  onReject,
}: PipelineBoardProps) {
  const [dragging, setDragging] = useState<Candidate | null>(null);
  const [over, setOver] = useState<PipelineStage | null>(null);

  const endDrag = () => {
    setDragging(null);
    setOver(null);
  };

  const drop = (event: DragEvent, stage: PipelineStage) => {
    event.preventDefault();
    const id = event.dataTransfer.getData(CANDIDATE_DRAG_TYPE);
    const candidate = candidates.find((item) => item.id === id);
    if (candidate && candidate.stage !== stage) onMove(candidate, stage);
    endDrag();
  };

  return (
    <div
      className="grid snap-x snap-mandatory auto-cols-[minmax(16.5rem,1fr)] grid-flow-col gap-3 overflow-x-auto pb-2"
      aria-label="Hiring pipeline"
    >
      {PIPELINE_STAGES.map((stage) => {
        const meta = PIPELINE_STAGE_META[stage];
        const cards = candidates.filter((candidate) => candidate.stage === stage);
        const droppable = dragging !== null && dragging.stage !== stage;
        return (
          <section
            key={stage}
            aria-label={`${meta.label}: ${cards.length} candidates`}
            onDragOver={(event) => {
              if (!event.dataTransfer.types.includes(CANDIDATE_DRAG_TYPE)) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = 'move';
              setOver(stage);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(null);
            }}
            onDrop={(event) => drop(event, stage)}
            className={cn(
              'flex snap-start flex-col rounded-xl border bg-muted/40 transition-colors',
              droppable && 'border-dashed',
              over === stage && 'border-primary bg-primary/5',
            )}
          >
            <header className="flex items-center gap-2 border-b px-3 py-2.5">
              <span
                className={cn('size-2 rounded-full', TONE_STYLES[meta.tone].solid)}
                aria-hidden
              />
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-[13px] font-semibold">{meta.label}</h3>
                <p className="truncate text-[11px] text-muted-foreground">{meta.description}</p>
              </div>
              <span
                className={cn(
                  'flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-semibold',
                  TONE_STYLES[meta.tone].soft,
                )}
              >
                {cards.length}
              </span>
            </header>
            <div className="flex max-h-[42rem] min-h-40 flex-1 flex-col gap-2.5 overflow-y-auto p-2.5">
              {cards.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-8 text-center text-xs text-muted-foreground">
                  <Inbox className="size-5" aria-hidden />
                  {droppable ? 'Drop here' : 'No candidates'}
                </div>
              ) : (
                cards.map((candidate) => (
                  <CandidateCard
                    key={candidate.id}
                    candidate={candidate}
                    job={showJob ? jobsById.get(candidate.jobId) : undefined}
                    dragging={dragging?.id === candidate.id}
                    onDragStart={setDragging}
                    onDragEnd={endDrag}
                    onOpen={onOpen}
                    onMove={onMove}
                    onReject={onReject}
                  />
                ))
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
