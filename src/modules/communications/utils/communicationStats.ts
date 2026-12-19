import { ACK_TARGET, type AckState } from '../constants/communications.constants';
import type { Announcement, Policy } from '../types/communications.types';

const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

export const readRate = (announcement: Announcement) =>
  percent(announcement.readCount, announcement.audienceSize);

export const ackRate = (policy: Policy) => percent(policy.acknowledged, policy.assigned);

export const pendingAcks = (policy: Policy) =>
  policy.requiresAck ? policy.assigned - policy.acknowledged : 0;

export function ackState(policy: Policy): AckState {
  if (!policy.requiresAck) return 'INFO_ONLY';
  if (pendingAcks(policy) === 0) return 'COMPLETE';
  return ackRate(policy) >= ACK_TARGET ? 'ON_TRACK' : 'BEHIND';
}

/** Overall acknowledgement across every policy that needs one. */
export function overallAckRate(policies: Policy[]): number {
  const tracked = policies.filter((policy) => policy.requiresAck);
  return percent(
    tracked.reduce((total, policy) => total + policy.acknowledged, 0),
    tracked.reduce((total, policy) => total + policy.assigned, 0),
  );
}

/** "2.3" becomes "2.4", or "3.0" for a major change. */
export function nextVersion(version: string, major: boolean): string {
  const [majorPart = 1, minorPart = 0] = version.split('.').map(Number);
  return major ? `${majorPart + 1}.0` : `${majorPart}.${minorPart + 1}`;
}

/** Pinned first, then newest first. */
export const byPinnedThenNewest = (a: Announcement, b: Announcement) =>
  Number(b.pinned) - Number(a.pinned) || b.publishAt.localeCompare(a.publishAt);
