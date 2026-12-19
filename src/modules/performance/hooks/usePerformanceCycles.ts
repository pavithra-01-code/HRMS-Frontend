import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { CYCLE_PHASE_META, RATING_META, type Rating } from '../constants/performance.constants';
import { performanceKeys, performanceQueries } from '../queries/performance.queries';
import { performanceService } from '../services/performance.service';
import type {
  CycleParticipant,
  NewCyclePayload,
  RemindResult,
  ReviewCycle,
} from '../types/performance.types';

export function useReviewCycles() {
  return useQuery(performanceQueries.cycles());
}

function useInvalidateCycles() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: performanceKeys.all });
}

export function useCreateCycle() {
  const invalidate = useInvalidateCycles();
  return useApiMutation<ReviewCycle, NewCyclePayload>({
    mutationFn: performanceService.create,
    successMessage: (cycle) => `${cycle.name} launched for ${cycle.participants.length} employees`,
    errorTitle: 'Could not create the cycle',
    onSuccess: invalidate,
  });
}

export function useAdvanceCycle() {
  const invalidate = useInvalidateCycles();
  return useApiMutation<ReviewCycle, ReviewCycle>({
    mutationFn: (cycle) => performanceService.advance(cycle.id),
    successMessage: (cycle) =>
      cycle.phase === 'CLOSED'
        ? `${cycle.name} closed · ratings shared with employees`
        : `${cycle.name} moved to ${CYCLE_PHASE_META[cycle.phase].label.toLowerCase()}`,
    errorTitle: 'Could not move the cycle on',
    onSuccess: invalidate,
  });
}

export function useRemindParticipants() {
  return useApiMutation<RemindResult, { cycle: ReviewCycle; employeeIds?: string[] }>({
    mutationFn: ({ cycle, employeeIds }) => performanceService.remind(cycle.id, { employeeIds }),
    successMessage: ({ reminded }, { cycle }) =>
      `Reminder sent to ${reminded} ${reminded === 1 ? 'person' : CYCLE_PHASE_META[cycle.phase].audience}`,
    errorTitle: 'Could not send the reminder',
  });
}

export function useCalibrateRating() {
  const invalidate = useInvalidateCycles();
  return useApiMutation<
    CycleParticipant,
    { cycle: ReviewCycle; participant: CycleParticipant; rating: Rating }
  >({
    mutationFn: ({ cycle, participant, rating }) =>
      performanceService.rate(cycle.id, participant.employee.id, { rating }),
    successMessage: (participant) =>
      `${participant.employee.fullName} calibrated to ${
        participant.calibratedRating ? RATING_META[participant.calibratedRating].label : ''
      }`,
    errorTitle: 'Could not save the rating',
    onSuccess: invalidate,
  });
}
