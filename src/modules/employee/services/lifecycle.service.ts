import { apiClient } from '@/services/api/apiClient';

import { LIFECYCLE_ENDPOINTS } from '../constants/lifecycle.constants';
import type {
  ImportPayload,
  ImportRecord,
  Movement,
  MovementPayload,
  ProbationDecisionPayload,
  ProbationOverview,
} from '../types/lifecycle.types';

export const lifecycleService = {
  imports: () => apiClient.get<ImportRecord[]>(LIFECYCLE_ENDPOINTS.imports).then((r) => r.data),

  importEmployees: (payload: ImportPayload) =>
    apiClient.post<ImportRecord>(LIFECYCLE_ENDPOINTS.imports, payload).then((r) => r.data),

  probation: () =>
    apiClient.get<ProbationOverview>(LIFECYCLE_ENDPOINTS.probation).then((r) => r.data),

  decideProbation: ({ employeeId, decision, months, comment }: ProbationDecisionPayload) =>
    apiClient
      .post(LIFECYCLE_ENDPOINTS.probationDecision(employeeId), { decision, months, comment })
      .then(() => undefined),

  movements: () => apiClient.get<Movement[]>(LIFECYCLE_ENDPOINTS.movements).then((r) => r.data),

  createMovement: (payload: MovementPayload) =>
    apiClient.post<Movement>(LIFECYCLE_ENDPOINTS.movements, payload).then((r) => r.data),
};
