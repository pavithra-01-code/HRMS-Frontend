import { apiClient } from '@/services/api/apiClient';
import type { ID } from '@/types/common/common.types';

import { SYSTEM_ENDPOINTS } from '../constants/system.constants';
import type { BackgroundJob, PauseJobPayload, SystemHealth } from '../types/system.types';

export const systemService = {
  health: () => apiClient.get<SystemHealth>(SYSTEM_ENDPOINTS.health).then((r) => r.data),

  runJob: (jobId: ID) =>
    apiClient.post<BackgroundJob>(SYSTEM_ENDPOINTS.jobRun(jobId)).then((r) => r.data),

  retryJob: (jobId: ID) =>
    apiClient.post<BackgroundJob>(SYSTEM_ENDPOINTS.jobRetry(jobId)).then((r) => r.data),

  pauseJob: (jobId: ID, payload: PauseJobPayload) =>
    apiClient.patch<BackgroundJob>(SYSTEM_ENDPOINTS.jobPause(jobId), payload).then((r) => r.data),
};
