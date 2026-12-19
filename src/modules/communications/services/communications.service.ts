import { apiClient } from '@/services/api/apiClient';
import type { ID } from '@/types/common/common.types';

import { COMMUNICATIONS_ENDPOINTS } from '../constants/communications.constants';
import type {
  Announcement,
  CommunicationsOverview,
  NewAnnouncementPayload,
  PinPayload,
  Policy,
  PolicyRemindResult,
  PublishVersionPayload,
} from '../types/communications.types';

export const communicationsService = {
  overview: () =>
    apiClient.get<CommunicationsOverview>(COMMUNICATIONS_ENDPOINTS.overview).then((r) => r.data),

  publish: (payload: NewAnnouncementPayload) =>
    apiClient
      .post<Announcement>(COMMUNICATIONS_ENDPOINTS.announcements, payload)
      .then((r) => r.data),

  pin: (announcementId: ID, payload: PinPayload) =>
    apiClient
      .patch<Announcement>(COMMUNICATIONS_ENDPOINTS.announcement(announcementId), payload)
      .then((r) => r.data),

  publishVersion: (policyId: ID, payload: PublishVersionPayload) =>
    apiClient
      .post<Policy>(COMMUNICATIONS_ENDPOINTS.policyVersions(policyId), payload)
      .then((r) => r.data),

  remind: (policyId: ID) =>
    apiClient
      .post<PolicyRemindResult>(COMMUNICATIONS_ENDPOINTS.policyRemind(policyId))
      .then((r) => r.data),
};
