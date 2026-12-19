import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { aiPoliciesKeys, aiPoliciesQueries } from '../queries/aiPolicies.queries';
import { aiPoliciesService } from '../services/aiPolicies.service';
import type { AiOverview, AiPolicy, FlaggedConversation } from '../types/aiPolicies.types';

export function useAiOverview() {
  return useQuery(aiPoliciesQueries.overview());
}

export function useSaveAiPolicy() {
  const queryClient = useQueryClient();
  return useApiMutation<AiOverview, AiPolicy>({
    mutationFn: aiPoliciesService.savePolicy,
    successMessage: ({ history }) => `AI policies saved as version ${history[0]?.version ?? ''}`,
    errorTitle: 'Could not save the AI policies',
    onSuccess: (overview) => queryClient.setQueryData(aiPoliciesKeys.overview(), overview),
  });
}

export function useReviewFlag() {
  const queryClient = useQueryClient();
  return useApiMutation<FlaggedConversation, FlaggedConversation>({
    mutationFn: (flag) => aiPoliciesService.reviewFlag(flag.id),
    successMessage: (flag) => `Conversation from ${flag.user.fullName} marked as reviewed`,
    errorTitle: 'Could not update the conversation',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: aiPoliciesKeys.all }),
  });
}
