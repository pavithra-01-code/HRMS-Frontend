import { apiClient } from '@/services/api/apiClient';
import type { ID } from '@/types/common/common.types';

import {
  OFFBOARDING_ENDPOINTS,
  type ClearanceDepartment,
} from '../constants/offboarding.constants';
import type {
  ClearanceUpdatePayload,
  ExitCase,
  ExitList,
  InitiateExitPayload,
  SettlementActionPayload,
} from '../types/offboarding.types';

export const offboardingService = {
  exits: () => apiClient.get<ExitList>(OFFBOARDING_ENDPOINTS.exits).then((r) => r.data),

  initiate: (payload: InitiateExitPayload) =>
    apiClient.post<ExitCase>(OFFBOARDING_ENDPOINTS.exits, payload).then((r) => r.data),

  updateClearance: (id: ID, department: ClearanceDepartment, payload: ClearanceUpdatePayload) =>
    apiClient
      .patch<ExitCase>(OFFBOARDING_ENDPOINTS.clearance(id, department), payload)
      .then((r) => r.data),

  settlementAction: (id: ID, payload: SettlementActionPayload) =>
    apiClient.post<ExitCase>(OFFBOARDING_ENDPOINTS.settlement(id), payload).then((r) => r.data),
};
