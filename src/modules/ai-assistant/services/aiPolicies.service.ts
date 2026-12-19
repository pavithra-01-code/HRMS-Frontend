import { apiClient } from '@/services/api/apiClient';
import type { ID } from '@/types/common/common.types';

import { AI_ENDPOINTS } from '../constants/aiPolicies.constants';
import type { AiOverview, AiPolicy, FlaggedConversation } from '../types/aiPolicies.types';

export const aiPoliciesService = {
  overview: () => apiClient.get<AiOverview>(AI_ENDPOINTS.overview).then((r) => r.data),

  savePolicy: (policy: AiPolicy) =>
    apiClient.put<AiOverview>(AI_ENDPOINTS.policy, policy).then((r) => r.data),

  reviewFlag: (flagId: ID) =>
    apiClient.post<FlaggedConversation>(AI_ENDPOINTS.reviewFlag(flagId)).then((r) => r.data),
};
