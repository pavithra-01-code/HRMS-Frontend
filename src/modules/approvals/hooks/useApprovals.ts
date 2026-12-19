import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';
import { companyLoanKeys } from '@/services/hrms/companyLoans';

import { approvalKeys, approvalQueries } from '../queries/approvals.queries';
import { approvalsService } from '../services/approvals.service';
import type { ApprovalDecisionPayload, ApprovalInbox } from '../types/approvals.types';

export function useApprovalInbox() {
  return useQuery(approvalQueries.inbox());
}

export function useApprovalDecision() {
  const queryClient = useQueryClient();
  return useApiMutation<undefined, ApprovalDecisionPayload>({
    mutationFn: approvalsService.decide,
    successMessage: (_, { decision, title }) =>
      `${title} ${decision === 'APPROVED' ? 'approved' : 'rejected'}`,
    errorTitle: 'Could not record the decision',
    onSuccess: (_, { id }) => {
      queryClient.setQueryData<ApprovalInbox>(approvalKeys.inbox(), (inbox) =>
        inbox
          ? {
              items: inbox.items.filter((item) => item.id !== id),
              completedThisWeek: inbox.completedThisWeek + 1,
            }
          : inbox,
      );
      // Refresh loan disbursement queue + employee "My Applications" status.
      void queryClient.invalidateQueries({ queryKey: companyLoanKeys.all });
    },
  });
}
