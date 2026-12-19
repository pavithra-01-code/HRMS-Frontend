import { apiClient } from '@/services/api/apiClient';
import type { ID } from '@/types/common/common.types';

import { RECRUITMENT_ENDPOINTS } from '../constants/recruitment.constants';
import type {
  Candidate,
  CandidatePayload,
  MoveCandidatePayload,
  Offer,
  OfferActionPayload,
  OfferList,
  OfferPayload,
  Pipeline,
  RejectCandidatePayload,
} from '../types/recruitment.types';

export const recruitmentService = {
  pipeline: () => apiClient.get<Pipeline>(RECRUITMENT_ENDPOINTS.pipeline).then((r) => r.data),

  addCandidate: (payload: CandidatePayload) =>
    apiClient.post<Candidate>(RECRUITMENT_ENDPOINTS.candidates, payload).then((r) => r.data),

  moveCandidate: (id: ID, payload: MoveCandidatePayload) =>
    apiClient
      .post<Candidate>(RECRUITMENT_ENDPOINTS.candidateStage(id), payload)
      .then((r) => r.data),

  rejectCandidate: (id: ID, payload: RejectCandidatePayload) =>
    apiClient.post(RECRUITMENT_ENDPOINTS.rejectCandidate(id), payload).then(() => undefined),

  offers: () => apiClient.get<OfferList>(RECRUITMENT_ENDPOINTS.offers).then((r) => r.data),

  createOffer: (payload: OfferPayload) =>
    apiClient.post<Offer>(RECRUITMENT_ENDPOINTS.offers, payload).then((r) => r.data),

  offerAction: (id: ID, payload: OfferActionPayload) =>
    apiClient.post<Offer>(RECRUITMENT_ENDPOINTS.offerAction(id), payload).then((r) => r.data),
};
