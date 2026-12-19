import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { employeeKeys } from '../queries/employee.queries';
import { lifecycleQueries } from '../queries/lifecycle.queries';
import { lifecycleService } from '../services/lifecycle.service';
import type {
  ImportPayload,
  ImportRecord,
  Movement,
  MovementPayload,
  ProbationDecisionPayload,
} from '../types/lifecycle.types';

export function useImportHistory() {
  return useQuery(lifecycleQueries.imports());
}

export function useImportEmployees() {
  const queryClient = useQueryClient();
  return useApiMutation<ImportRecord, ImportPayload>({
    mutationFn: lifecycleService.importEmployees,
    successMessage: (record) => `${record.imported} employees imported`,
    errorTitle: 'Could not import employees',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: employeeKeys.all }),
  });
}

export function useProbation() {
  return useQuery(lifecycleQueries.probation());
}

export function useProbationDecision() {
  const queryClient = useQueryClient();
  return useApiMutation<undefined, ProbationDecisionPayload>({
    mutationFn: lifecycleService.decideProbation,
    successMessage: (_, { fullName, decision, months }) =>
      decision === 'CONFIRM'
        ? `${fullName} is confirmed`
        : `${fullName}’s probation is extended by ${months} month${months === 1 ? '' : 's'}`,
    errorTitle: 'Could not update probation',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: employeeKeys.all }),
  });
}

export function useMovements() {
  return useQuery(lifecycleQueries.movements());
}

export function useCreateMovement() {
  const queryClient = useQueryClient();
  return useApiMutation<Movement, MovementPayload>({
    mutationFn: lifecycleService.createMovement,
    successMessage: (movement) => `Movement for ${movement.employee.fullName} sent for approval`,
    errorTitle: 'Could not create the movement',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: employeeKeys.all }),
  });
}
