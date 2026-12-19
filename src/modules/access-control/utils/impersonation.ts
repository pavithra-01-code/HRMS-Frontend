import { addMinutes, differenceInSeconds, isSameMonth, parseISO } from 'date-fns';

import type { SessionStatus } from '../constants/impersonation.constants';
import type { ImpersonationSession } from '../types/impersonation.types';

type SessionTiming = Pick<ImpersonationSession, 'startedAt' | 'durationMinutes' | 'endedAt'>;

const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;

export const sessionExpiresAt = (session: SessionTiming) =>
  addMinutes(parseISO(session.startedAt), session.durationMinutes);

/** Ended by the admin, timed out at the end of its duration, or still running. */
export function sessionStatus(session: SessionTiming, now: Date): SessionStatus {
  if (session.endedAt) return 'ENDED';
  return now >= sessionExpiresAt(session) ? 'EXPIRED' : 'ACTIVE';
}

/** Seconds left before an active session expires; 0 once it is over. */
export function remainingSeconds(session: SessionTiming, now: Date): number {
  if (sessionStatus(session, now) !== 'ACTIVE') return 0;
  return Math.max(0, differenceInSeconds(sessionExpiresAt(session), now));
}

/** How long the session ran (so far, for an active one), in whole minutes. */
export function sessionMinutes(session: SessionTiming, now: Date): number {
  const expiry = sessionExpiresAt(session);
  const end = session.endedAt ? parseISO(session.endedAt) : now < expiry ? now : expiry;
  const seconds = Math.max(0, differenceInSeconds(end, parseISO(session.startedAt)));
  return Math.round(seconds / SECONDS_PER_MINUTE);
}

/** "45m", "1h", "1h 05m". */
export function formatDuration(minutes: number): string {
  const whole = Math.max(0, Math.round(minutes));
  const hours = Math.floor(whole / MINUTES_PER_HOUR);
  const rest = whole % MINUTES_PER_HOUR;
  if (!hours) return `${rest}m`;
  return rest ? `${hours}h ${String(rest).padStart(2, '0')}m` : `${hours}h`;
}

/** "14:05" for a countdown. */
export function formatCountdown(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / SECONDS_PER_MINUTE);
  return `${minutes}:${String(whole % SECONDS_PER_MINUTE).padStart(2, '0')}`;
}

/** Average length of finished (ended or expired) sessions, in minutes; 0 when there are none. */
export function averageSessionMinutes(sessions: readonly SessionTiming[], now: Date): number {
  const finished = sessions.filter((session) => sessionStatus(session, now) !== 'ACTIVE');
  if (!finished.length) return 0;
  const total = finished.reduce((sum, session) => sum + sessionMinutes(session, now), 0);
  return Math.round(total / finished.length);
}

export const startedThisMonth = (session: SessionTiming, now: Date) =>
  isSameMonth(parseISO(session.startedAt), now);
