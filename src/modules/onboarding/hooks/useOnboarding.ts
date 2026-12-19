import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { onboardingKeys, onboardingQueries } from '../queries/onboarding.queries';
import { onboardingService } from '../services/onboarding.service';
import type {
  Joiner,
  JoinerPayload,
  OnboardingOverview,
  OnboardingTask,
} from '../types/onboarding.types';

export function useOnboardingOverview() {
  return useQuery(onboardingQueries.overview());
}

export function useAddJoiner() {
  const queryClient = useQueryClient();
  return useApiMutation<Joiner, JoinerPayload>({
    mutationFn: onboardingService.addJoiner,
    successMessage: (joiner) => `${joiner.fullName} added with the standard checklist`,
    errorTitle: 'Could not add the joiner',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: onboardingKeys.overview() }),
  });
}

interface TaskVariables {
  joiner: Joiner;
  task: OnboardingTask;
  done: boolean;
}

/** Ticks the box at once and rolls back if the server refuses. */
export function useToggleTask() {
  const queryClient = useQueryClient();
  const key = onboardingKeys.overview();
  return useApiMutation<Joiner, TaskVariables, { previous?: OnboardingOverview }>({
    mutationFn: ({ joiner, task, done }) =>
      onboardingService.updateTask(joiner.id, task.id, { done }),
    errorTitle: 'Could not update the task',
    onMutate: async ({ joiner, task, done }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<OnboardingOverview>(key);
      queryClient.setQueryData<OnboardingOverview>(
        key,
        (overview) =>
          overview && {
            ...overview,
            joiners: overview.joiners.map((item) =>
              item.id === joiner.id
                ? {
                    ...item,
                    tasks: item.tasks.map((t) => (t.id === task.id ? { ...t, done } : t)),
                  }
                : item,
            ),
          },
      );
      return { previous };
    },
    onError: (_, __, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

export function useRemindOwners() {
  return useApiMutation<undefined, Joiner>({
    mutationFn: (joiner) => onboardingService.remind(joiner.id),
    successMessage: (_, joiner) => `Owners of ${joiner.fullName}'s open tasks were reminded`,
    errorTitle: 'Could not send the reminders',
  });
}
