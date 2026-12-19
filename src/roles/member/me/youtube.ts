/** The parts of the YouTube IFrame Player API the video lessons use. */
export interface YouTubePlayer {
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  pauseVideo: () => void;
  destroy: () => void;
}

interface YouTubePlayerOptions {
  videoId: string;
  width?: string;
  height?: string;
  playerVars?: Record<string, number | string>;
  events?: {
    onReady?: (event: { target: YouTubePlayer }) => void;
    onStateChange?: (event: { data: number; target: YouTubePlayer }) => void;
  };
}

interface YouTubeApi {
  Player: new (element: HTMLElement, options: YouTubePlayerOptions) => YouTubePlayer;
}

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export const YOUTUBE_PLAYING = 1;

/** Share of a video that must be watched before a lesson can be cleared. */
export const REQUIRED_WATCH = 0.8;

let pending: Promise<YouTubeApi> | undefined;

/** Loads https://www.youtube.com/iframe_api once and resolves with `window.YT`. */
export function loadYouTubeApi(): Promise<YouTubeApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  pending ??= new Promise<YouTubeApi>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (window.YT) resolve(window.YT);
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => {
      pending = undefined;
      script.remove();
      reject(new Error('YouTube could not be reached'));
    };
    document.head.append(script);
  });
  return pending;
}

/**
 * Adds the whole seconds played between two samples. Jumps longer than `maxStep` are seeks,
 * so skipped parts never count as watched.
 */
export function recordPlayback(watched: Set<number>, from: number, to: number, maxStep = 2.5) {
  if (to <= from || to - from > maxStep) return;
  for (let second = Math.floor(from); second < Math.floor(to); second += 1) watched.add(second);
}

/** Share of a video watched, 0–100. */
export function watchedPercent(watched: ReadonlySet<number>, duration: number) {
  const total = Math.floor(duration);
  return total > 0 ? Math.min(100, Math.round((watched.size / total) * 100)) : 0;
}

/** Seconds watched and where to resume; outlives the player between openings. */
export class WatchLog {
  readonly watched = new Set<number>();
  position = 0;
  duration = 0;

  /** Records playback from the last sample to `now`. */
  advance(now: number, playing: boolean) {
    if (playing) recordPlayback(this.watched, this.position, now);
    this.position = now;
  }

  resumeAt(now: number) {
    this.position = now;
  }

  setDuration(seconds: number) {
    this.duration = seconds;
  }

  get percent() {
    return watchedPercent(this.watched, this.duration);
  }

  get seconds() {
    return this.watched.size;
  }
}

/** 754 → "12:34". */
export function clockOf(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const rest = String(whole % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
}
