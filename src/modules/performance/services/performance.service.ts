import { apiClient } from '@/services/api/apiClient';
import type { ID } from '@/types/common/common.types';

import { PERFORMANCE_ENDPOINTS } from '../constants/performance.constants';
import type {
  CycleParticipant,
  NewCyclePayload,
  RatingPayload,
  RemindPayload,
  RemindResult,
  ReviewCycle,
} from '../types/performance.types';

export const performanceService = {
  cycles: () => apiClient.get<ReviewCycle[]>(PERFORMANCE_ENDPOINTS.cycles).then((r) => r.data),

  create: (payload: NewCyclePayload) =>
    apiClient.post<ReviewCycle>(PERFORMANCE_ENDPOINTS.cycles, payload).then((r) => r.data),

  advance: (cycleId: ID) =>
    apiClient.post<ReviewCycle>(PERFORMANCE_ENDPOINTS.advance(cycleId)).then((r) => r.data),

  remind: (cycleId: ID, payload: RemindPayload) =>
    apiClient
      .post<RemindResult>(PERFORMANCE_ENDPOINTS.remind(cycleId), payload)
      .then((r) => r.data),

  rate: (cycleId: ID, employeeId: ID, payload: RatingPayload) =>
    apiClient
      .put<CycleParticipant>(PERFORMANCE_ENDPOINTS.rating(cycleId, employeeId), payload)
      .then((r) => r.data),
};
