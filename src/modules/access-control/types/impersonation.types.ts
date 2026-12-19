import type { ID } from '@/types/common/common.types';

export interface ImpersonationTarget {
  id: ID;
  fullName: string;
  email: string;
  avatarUrl?: string;
  roleName: string;
  department: string | null;
  designation: string | null;
}

export interface ImpersonationSession {
  id: ID;
  adminId: ID;
  adminName: string;
  adminAvatarUrl?: string;
  target: Pick<ImpersonationTarget, 'id' | 'fullName' | 'avatarUrl' | 'roleName'>;
  reason: string;
  ticketRef: string | null;
  startedAt: string;
  durationMinutes: number;
  /** Null until the admin ends it; a session past its duration without one has expired. */
  endedAt: string | null;
  /** Pages viewed and actions attempted, all recorded. */
  actionsCount: number;
}

export interface ImpersonationOverview {
  targets: ImpersonationTarget[];
  sessions: ImpersonationSession[];
}

export interface StartSessionPayload {
  targetUserId: ID;
  reason: string;
  ticketRef?: string;
  durationMinutes: number;
  acknowledged: boolean;
}
