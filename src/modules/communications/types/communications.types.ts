import type { ID } from '@/types/common/common.types';

import type {
  AnnouncementCategory,
  AnnouncementStatus,
  PolicyCategory,
} from '../constants/communications.constants';

export interface Announcement {
  id: ID;
  title: string;
  body: string;
  category: AnnouncementCategory;
  status: AnnouncementStatus;
  audience: string;
  audienceSize: number;
  readCount: number;
  author: string;
  authorAvatarUrl?: string;
  /** When it went (or goes) live. */
  publishAt: string;
  pinned: boolean;
}

export interface PolicyVersion {
  version: string;
  effectiveFrom: string;
  summary: string;
}

export interface Policy {
  id: ID;
  title: string;
  category: PolicyCategory;
  owner: string;
  summary: string;
  version: string;
  effectiveFrom: string;
  requiresAck: boolean;
  assigned: number;
  acknowledged: number;
  /** Newest first, including the current version. */
  history: PolicyVersion[];
}

export interface CommunicationsOverview {
  announcements: Announcement[];
  policies: Policy[];
}

export interface NewAnnouncementPayload {
  title: string;
  body: string;
  category: AnnouncementCategory;
  audience: string;
  publishOn: string;
  pinned: boolean;
}

export interface PinPayload {
  pinned: boolean;
}

export interface PublishVersionPayload {
  summary: string;
  effectiveFrom: string;
  major: boolean;
  requiresAck: boolean;
}

export interface PolicyRemindResult {
  reminded: number;
}
