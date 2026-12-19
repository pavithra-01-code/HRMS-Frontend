import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { engagementKeys, engagementQueries } from '../queries/engagement.queries';
import { engagementService } from '../services/engagement.service';
import type { LaunchSurveyPayload, Survey, SurveyRemindResult } from '../types/engagement.types';

export function useEngagementOverview() {
  return useQuery(engagementQueries.overview());
}

function useInvalidateEngagement() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: engagementKeys.all });
}

export function useLaunchSurvey() {
  const invalidate = useInvalidateEngagement();
  return useApiMutation<Survey, LaunchSurveyPayload>({
    mutationFn: engagementService.launch,
    successMessage: (survey) => `${survey.title} is live for ${survey.invited} people`,
    errorTitle: 'Could not launch the survey',
    onSuccess: invalidate,
  });
}

export function useCloseSurvey() {
  const invalidate = useInvalidateEngagement();
  return useApiMutation<Survey, Survey>({
    mutationFn: (survey) => engagementService.close(survey.id),
    successMessage: (survey) => `${survey.title} closed with ${survey.responded} responses`,
    errorTitle: 'Could not close the survey',
    onSuccess: invalidate,
  });
}

export function useRemindSurvey() {
  return useApiMutation<SurveyRemindResult, Survey>({
    mutationFn: (survey) => engagementService.remind(survey.id),
    successMessage: ({ reminded }, survey) =>
      `Reminder sent to ${reminded} ${reminded === 1 ? 'person' : 'people'} for ${survey.title}`,
    errorTitle: 'Could not send the reminder',
  });
}
