import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { systemKeys, systemQueries } from '../queries/system.queries';
import { systemService } from '../services/system.service';
import type { BackgroundJob } from '../types/system.types';

export function useSystemHealth() {
  return useQuery(systemQueries.health());
}

function useInvalidateSystem() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: systemKeys.all });
}

export function useRunJob() {
  const invalidate = useInvalidateSystem();
  return useApiMutation<BackgroundJob, BackgroundJob>({
    mutationFn: (job) => systemService.runJob(job.id),
    successMessage: (job) => `${job.name} started`,
    errorTitle: 'Could not start the job',
    onSuccess: invalidate,
  });
}

export function useRetryJob() {
  const invalidate = useInvalidateSystem();
  return useApiMutation<BackgroundJob, BackgroundJob>({
    mutationFn: (job) => systemService.retryJob(job.id),
    successMessage: (job) => `Retrying ${job.name}`,
    errorTitle: 'Could not retry the job',
    onSuccess: invalidate,
  });
}

export function useToggleJobPause() {
  const invalidate = useInvalidateSystem();
  return useApiMutation<BackgroundJob, BackgroundJob>({
    mutationFn: (job) => systemService.pauseJob(job.id, { paused: !job.paused }),
    successMessage: (job) =>
      job.paused ? `${job.name} paused; scheduled runs are skipped` : `${job.name} resumed`,
    errorTitle: 'Could not update the job',
    onSuccess: invalidate,
  });
}
