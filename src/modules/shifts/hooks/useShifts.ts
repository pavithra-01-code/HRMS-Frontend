import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { shiftKeys, shiftQueries } from '../queries/shifts.queries';
import { shiftsService } from '../services/shifts.service';
import type { Roster, RosterRow } from '../types/shifts.types';

export function useRoster(weekStart: string) {
  return useQuery(shiftQueries.roster(weekStart));
}

interface AssignVariables {
  weekStart: string;
  row: RosterRow;
  date: string;
  shiftCode: string;
}

/** Changes one cell; the grid updates at once and rolls back if the server refuses. */
export function useAssignShift() {
  const queryClient = useQueryClient();
  return useApiMutation<RosterRow, AssignVariables, { previous?: Roster }>({
    mutationFn: ({ row, date, shiftCode }) =>
      shiftsService.assign(row.employee.id, date, { shiftCode }),
    errorTitle: 'Could not change the shift',
    onMutate: async ({ weekStart, row, date, shiftCode }) => {
      const key = shiftKeys.roster(weekStart);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Roster>(key);
      queryClient.setQueryData<Roster>(
        key,
        (roster) =>
          roster && {
            ...roster,
            rows: roster.rows.map((item) =>
              item.employee.id === row.employee.id
                ? { ...item, days: { ...item.days, [date]: shiftCode } }
                : item,
            ),
          },
      );
      return { previous };
    },
    onError: (_, { weekStart }, context) => {
      if (context?.previous)
        queryClient.setQueryData(shiftKeys.roster(weekStart), context.previous);
    },
    onSettled: (_, __, { weekStart }) =>
      queryClient.invalidateQueries({ queryKey: shiftKeys.roster(weekStart) }),
  });
}

export function usePublishRoster() {
  const queryClient = useQueryClient();
  return useApiMutation<Roster, string>({
    mutationFn: (weekStart) => shiftsService.publish({ weekStart }),
    successMessage: () => 'Roster published · everyone on it has been notified',
    errorTitle: 'Could not publish the roster',
    onSuccess: (roster) => queryClient.setQueryData(shiftKeys.roster(roster.weekStart), roster),
  });
}

export function useCopyPreviousWeek() {
  const queryClient = useQueryClient();
  return useApiMutation<Roster, string>({
    mutationFn: (weekStart) => shiftsService.copyPrevious({ weekStart }),
    successMessage: () => "Last week's shifts copied into this week",
    errorTitle: 'Could not copy last week',
    onSuccess: (roster) => queryClient.setQueryData(shiftKeys.roster(roster.weekStart), roster),
  });
}
