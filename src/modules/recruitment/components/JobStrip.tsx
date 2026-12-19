import { ChevronDown, ChevronUp, Layers, MapPin, Users } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES, toneFor } from '@/components/common/tones';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';

import {
  JOB_STATUS_META,
  JOB_TILES_INITIAL,
  JOB_TILES_STEP,
} from '../constants/recruitment.constants';
import type { Job } from '../types/recruitment.types';

interface JobStripProps {
  jobs: Job[];
  /** Active candidates per job id. */
  counts: ReadonlyMap<string, number>;
  total: number;
  selected?: string;
  onSelect: (jobId: string | undefined) => void;
}

const tileClass = (active: boolean) =>
  cn(
    'flex min-w-0 flex-col gap-2 rounded-xl border bg-card p-3 text-left transition hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
    active && 'border-primary ring-1 ring-primary',
  );

/** Requisitions as selectable tiles; picking one narrows the board to that job. */
export function JobStrip({ jobs, counts, total, selected, onSelect }: JobStripProps) {
  const [limit, setLimit] = useState(JOB_TILES_INITIAL);
  const selectedIndex = jobs.findIndex((job) => job.id === selected);
  const shown = Math.max(limit, selectedIndex + 1);
  const remaining = jobs.length - shown;

  return (
    <div className="space-y-3">
      <div
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
        role="radiogroup"
        aria-label="Job"
      >
        <button
          type="button"
          role="radio"
          aria-checked={!selected}
          className={tileClass(!selected)}
          onClick={() => onSelect(undefined)}
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary/12 text-primary">
            <Layers className="size-4" aria-hidden />
          </span>
          <span>
            <span className="block text-[13px] font-semibold">All open jobs</span>
            <span className="block text-xs text-muted-foreground">{total} active candidates</span>
          </span>
        </button>
        {jobs.slice(0, shown).map((job) => {
          const tone = toneFor(job.departmentId);
          return (
            <button
              key={job.id}
              type="button"
              role="radio"
              aria-checked={selected === job.id}
              className={tileClass(selected === job.id)}
              onClick={() => onSelect(job.id)}
            >
              <span className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    'truncate rounded-md px-1.5 py-0.5 text-[11px] font-medium',
                    TONE_STYLES[tone].soft,
                  )}
                >
                  {job.departmentName}
                </span>
                {job.status !== 'OPEN' && (
                  <StatusBadge
                    tone={JOB_STATUS_META[job.status].tone}
                    label={JOB_STATUS_META[job.status].label}
                    className="h-5 px-2 text-[11px]"
                  />
                )}
              </span>
              <span className="block truncate text-[13px] font-semibold">{job.title}</span>
              <span className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Users className="size-3.5" aria-hidden />
                  {counts.get(job.id) ?? 0}
                </span>
                <span className="flex min-w-0 items-center gap-1">
                  <MapPin className="size-3.5 shrink-0" aria-hidden />
                  <span className="truncate">{job.location}</span>
                </span>
                <span className="ml-auto shrink-0">
                  {job.openings} {job.openings === 1 ? 'opening' : 'openings'}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {jobs.length > JOB_TILES_INITIAL && (
        <div className="flex justify-center">
          {remaining > 0 ? (
            <Button variant="outline" size="sm" onClick={() => setLimit(shown + JOB_TILES_STEP)}>
              <ChevronDown />
              Load more
            </Button>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setLimit(JOB_TILES_INITIAL)}>
              <ChevronUp />
              Show less
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
