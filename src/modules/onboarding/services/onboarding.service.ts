import { apiClient } from '@/services/api/apiClient';
import type { ID } from '@/types/common/common.types';

import { ONBOARDING_ENDPOINTS } from '../constants/onboarding.constants';
import type {
  Joiner,
  JoinerPayload,
  OnboardingOverview,
  TaskUpdatePayload,
} from '../types/onboarding.types';

export const onboardingService = {
  overview: () =>
    apiClient.get<OnboardingOverview>(ONBOARDING_ENDPOINTS.overview).then((r) => r.data),

  addJoiner: (payload: JoinerPayload) =>
    apiClient.post<Joiner>(ONBOARDING_ENDPOINTS.joiners, payload).then((r) => r.data),

  updateTask: (joinerId: ID, taskId: ID, payload: TaskUpdatePayload) =>
    apiClient
      .patch<Joiner>(ONBOARDING_ENDPOINTS.task(joinerId, taskId), payload)
      .then((r) => r.data),

  remind: (joinerId: ID) =>
    apiClient.post(ONBOARDING_ENDPOINTS.remind(joinerId)).then(() => undefined),
};
