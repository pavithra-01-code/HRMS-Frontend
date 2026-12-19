import { CheckCircle2, Lock, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { ProgressRing } from '@/components/common/ProgressRing';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/utils/cn';

import {
  clockOf,
  loadYouTubeApi,
  REQUIRED_WATCH,
  type WatchLog,
  YOUTUBE_PLAYING,
  type YouTubePlayer,
} from './youtube';

interface VideoLessonProps {
  title: string;
  source: string;
  videoId: string;
  log: WatchLog;
  completed: boolean;
  onProgress: (percent: number, duration: number) => void;
  onComplete: () => void;
  onClose: () => void;
}

const REQUIRED_PERCENT = Math.round(REQUIRED_WATCH * 100);

/** A YouTube lesson that only counts the parts actually played. */
export function VideoLesson({
  title,
  source,
  videoId,
  log,
  completed,
  onProgress,
  onComplete,
  onClose,
}: VideoLessonProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(onProgress);
  const [percent, setPercent] = useState(log.percent);
  const [watched, setWatched] = useState(log.seconds);
  const [duration, setDuration] = useState(log.duration);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    progressRef.current = onProgress;
  }, [onProgress]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let created: YouTubePlayer | undefined;
    let player: YouTubePlayer | undefined;
    let timer: number | undefined;
    let cancelled = false;
    let reported = log.percent;

    const sample = () => {
      if (!player) return;
      log.advance(player.getCurrentTime(), player.getPlayerState() === YOUTUBE_PLAYING);
      setWatched(log.seconds);
      if (log.percent !== reported) {
        reported = log.percent;
        setPercent(reported);
        progressRef.current(reported, log.duration);
      }
    };

    loadYouTubeApi()
      .then((api) => {
        if (cancelled) return;
        const mount = document.createElement('div');
        host.replaceChildren(mount);
        created = new api.Player(mount, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: { start: Math.floor(log.position), rel: 0, modestbranding: 1 },
          events: {
            onReady: ({ target }) => {
              player = target;
              log.setDuration(target.getDuration());
              log.resumeAt(target.getCurrentTime());
              setDuration(log.duration);
              timer = window.setInterval(sample, 1000);
            },
          },
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      sample();
      created?.destroy();
      host.replaceChildren();
    };
  }, [log, videoId]);

  const cleared = completed || percent >= REQUIRED_PERCENT;

  return (
    <>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{source}</DialogDescription>
      </DialogHeader>

      <div className="relative aspect-video overflow-hidden rounded-lg bg-black">
        <div ref={hostRef} className="size-full [&_iframe]:size-full" />
        {failed && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-sm text-white">
            <TriangleAlert className="size-6" aria-hidden />
            YouTube could not be reached. Check your connection and open the lesson again.
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4 rounded-lg border bg-muted/40 px-4 py-3">
        <ProgressRing
          value={percent}
          label="Watched"
          className="size-12"
          indicatorClassName={cleared ? 'stroke-success' : 'stroke-primary'}
        >
          <span className="text-[11px] font-semibold tabular-nums">{percent}%</span>
        </ProgressRing>
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="text-sm font-medium tabular-nums">
            Watched {clockOf(watched)}
            {duration > 0 && ` of ${clockOf(duration)}`}
          </p>
          <div className="relative h-1.5 rounded-full bg-muted">
            <span
              className={cn(
                'absolute inset-y-0 left-0 rounded-full transition-[width]',
                cleared ? 'bg-success' : 'bg-primary',
              )}
              style={{ width: `${percent}%` }}
            />
            <span
              aria-hidden
              className="absolute -top-1 h-3.5 w-0.5 rounded-full bg-foreground/60"
              style={{ left: `${REQUIRED_PERCENT}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Watch at least {REQUIRED_PERCENT}% to clear this lesson. Skipped parts do not count.
          </p>
        </div>
        <StatusBadge
          label={
            completed ? 'Completed' : cleared ? 'Ready to clear' : `${REQUIRED_PERCENT}% required`
          }
          tone={cleared ? 'success' : 'primary'}
        />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Close
        </Button>
        {!completed && (
          <Button type="button" disabled={!cleared} onClick={onComplete}>
            {cleared ? <CheckCircle2 aria-hidden /> : <Lock aria-hidden />}
            Mark as complete
          </Button>
        )}
      </DialogFooter>
    </>
  );
}
