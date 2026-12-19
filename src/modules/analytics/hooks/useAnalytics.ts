import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { analyticsKeys, analyticsQueries } from '../queries/analytics.queries';
import { analyticsService } from '../services/analytics.service';
import type {
  ExploreQuery,
  SavedScenario,
  SavedView,
  SaveScenarioPayload,
  SaveViewPayload,
} from '../types/analytics.types';

export function useStudioOverview() {
  return useQuery(analyticsQueries.studio());
}

export function useExplore(query: ExploreQuery) {
  return useQuery(analyticsQueries.explore(query));
}

export function useInsights() {
  return useQuery(analyticsQueries.insights());
}

export function useForecastBaseline() {
  return useQuery(analyticsQueries.forecast());
}

function useInvalidate(queryKey: readonly unknown[]) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey });
}

export function useSaveView() {
  const invalidate = useInvalidate(analyticsKeys.studio());
  return useApiMutation<SavedView, SaveViewPayload>({
    mutationFn: analyticsService.saveView,
    successMessage: (view) => `Saved view “${view.name}”`,
    errorTitle: 'Could not save the view',
    onSuccess: invalidate,
  });
}

export function useDeleteView() {
  const invalidate = useInvalidate(analyticsKeys.studio());
  return useApiMutation<undefined, SavedView>({
    mutationFn: (view) => analyticsService.deleteView(view.id),
    successMessage: (_, view) => `Deleted view “${view.name}”`,
    errorTitle: 'Could not delete the view',
    onSuccess: invalidate,
  });
}

export function useSaveScenario() {
  const invalidate = useInvalidate(analyticsKeys.forecast());
  return useApiMutation<SavedScenario, SaveScenarioPayload>({
    mutationFn: analyticsService.saveScenario,
    successMessage: (scenario) => `Saved scenario “${scenario.name}”`,
    errorTitle: 'Could not save the scenario',
    onSuccess: invalidate,
  });
}

export function useDeleteScenario() {
  const invalidate = useInvalidate(analyticsKeys.forecast());
  return useApiMutation<undefined, SavedScenario>({
    mutationFn: (scenario) => analyticsService.deleteScenario(scenario.id),
    successMessage: (_, scenario) => `Deleted scenario “${scenario.name}”`,
    errorTitle: 'Could not delete the scenario',
    onSuccess: invalidate,
  });
}
