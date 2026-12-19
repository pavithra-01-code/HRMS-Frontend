import { apiClient } from '@/services/api/apiClient';
import type { ID } from '@/types/common/common.types';

import { PRIVACY_ENDPOINTS } from '../constants/privacy.constants';
import type {
  DataRequest,
  LegalHoldPayload,
  PrivacyOverview,
  RejectRequestPayload,
  RequestStepsPayload,
  RetentionPolicy,
  UpdatePolicyPayload,
} from '../types/privacy.types';

export const privacyService = {
  overview: () => apiClient.get<PrivacyOverview>(PRIVACY_ENDPOINTS.overview).then((r) => r.data),

  updateSteps: (requestId: ID, payload: RequestStepsPayload) =>
    apiClient
      .put<DataRequest>(PRIVACY_ENDPOINTS.requestSteps(requestId), payload)
      .then((r) => r.data),

  complete: (requestId: ID) =>
    apiClient.post<DataRequest>(PRIVACY_ENDPOINTS.completeRequest(requestId)).then((r) => r.data),

  reject: (requestId: ID, payload: RejectRequestPayload) =>
    apiClient
      .post<DataRequest>(PRIVACY_ENDPOINTS.rejectRequest(requestId), payload)
      .then((r) => r.data),

  updatePolicy: (policyId: ID, payload: UpdatePolicyPayload) =>
    apiClient.put<RetentionPolicy>(PRIVACY_ENDPOINTS.policy(policyId), payload).then((r) => r.data),

  setLegalHold: (policyId: ID, payload: LegalHoldPayload) =>
    apiClient
      .put<RetentionPolicy>(PRIVACY_ENDPOINTS.legalHold(policyId), payload)
      .then((r) => r.data),
};
