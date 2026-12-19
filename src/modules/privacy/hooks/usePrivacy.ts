import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { DATA_CATEGORY_META } from '../constants/privacy.constants';
import { privacyKeys, privacyQueries } from '../queries/privacy.queries';
import { privacyService } from '../services/privacy.service';
import type {
  DataRequest,
  LegalHoldPayload,
  RejectRequestPayload,
  RequestStepsPayload,
  RetentionPolicy,
  UpdatePolicyPayload,
} from '../types/privacy.types';

export function usePrivacyOverview() {
  return useQuery(privacyQueries.overview());
}

function useInvalidatePrivacy() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: privacyKeys.all });
}

export function useUpdateRequestSteps() {
  const invalidate = useInvalidatePrivacy();
  return useApiMutation<DataRequest, RequestStepsPayload & { request: DataRequest }>({
    mutationFn: ({ request, ...payload }) => privacyService.updateSteps(request.id, payload),
    errorTitle: 'Could not update the checklist',
    onSuccess: invalidate,
  });
}

export function useCompleteRequest() {
  const invalidate = useInvalidatePrivacy();
  return useApiMutation<DataRequest, DataRequest>({
    mutationFn: (request) => privacyService.complete(request.id),
    successMessage: (request) =>
      `${request.reference} completed; ${request.requester.fullName} has been notified`,
    errorTitle: 'Could not complete the request',
    onSuccess: invalidate,
  });
}

export function useRejectRequest() {
  const invalidate = useInvalidatePrivacy();
  return useApiMutation<DataRequest, RejectRequestPayload & { request: DataRequest }>({
    mutationFn: ({ request, ...payload }) => privacyService.reject(request.id, payload),
    successMessage: (request) => `${request.reference} rejected; the requester has been told why`,
    errorTitle: 'Could not reject the request',
    onSuccess: invalidate,
  });
}

export function useUpdateRetentionPolicy() {
  const invalidate = useInvalidatePrivacy();
  return useApiMutation<RetentionPolicy, UpdatePolicyPayload & { policy: RetentionPolicy }>({
    mutationFn: ({ policy, ...payload }) => privacyService.updatePolicy(policy.id, payload),
    successMessage: (policy) => `${DATA_CATEGORY_META[policy.category].label} policy saved`,
    errorTitle: 'Could not save the retention policy',
    onSuccess: invalidate,
  });
}

export function useSetLegalHold() {
  const invalidate = useInvalidatePrivacy();
  return useApiMutation<RetentionPolicy, LegalHoldPayload & { policy: RetentionPolicy }>({
    mutationFn: ({ policy, ...payload }) => privacyService.setLegalHold(policy.id, payload),
    successMessage: (policy) =>
      policy.legalHold
        ? `Legal hold placed on ${DATA_CATEGORY_META[policy.category].label.toLowerCase()}; purges are paused`
        : `Legal hold lifted on ${DATA_CATEGORY_META[policy.category].label.toLowerCase()}`,
    errorTitle: 'Could not change the legal hold',
    onSuccess: invalidate,
  });
}
