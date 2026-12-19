import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import {
  CLEARANCE_META,
  SETTLEMENT_ACTION_META,
  type ClearanceDepartment,
  type SettlementAction,
} from '../constants/offboarding.constants';
import { offboardingKeys, offboardingQueries } from '../queries/offboarding.queries';
import { offboardingService } from '../services/offboarding.service';
import type { ExitCase, InitiateExitPayload } from '../types/offboarding.types';

export function useExits() {
  return useQuery(offboardingQueries.exits());
}

export function useInitiateExit() {
  const queryClient = useQueryClient();
  return useApiMutation<ExitCase, InitiateExitPayload>({
    mutationFn: offboardingService.initiate,
    successMessage: (exit) => `Exit initiated for ${exit.employee.fullName}`,
    errorTitle: 'Could not initiate the exit',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: offboardingKeys.exits() }),
  });
}

interface ClearanceVariables {
  exit: ExitCase;
  department: ClearanceDepartment;
  cleared: boolean;
}

export function useUpdateClearance() {
  const queryClient = useQueryClient();
  return useApiMutation<ExitCase, ClearanceVariables>({
    mutationFn: ({ exit, department, cleared }) =>
      offboardingService.updateClearance(exit.id, department, { cleared }),
    successMessage: (_, { department, cleared }) =>
      `${CLEARANCE_META[department].label} clearance ${cleared ? 'recorded' : 'reopened'}`,
    errorTitle: 'Could not update the clearance',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: offboardingKeys.exits() }),
  });
}

export function useSettlementAction() {
  const queryClient = useQueryClient();
  return useApiMutation<ExitCase, { exit: ExitCase; action: SettlementAction }>({
    mutationFn: ({ exit, action }) => offboardingService.settlementAction(exit.id, { action }),
    successMessage: (exit, { action }) =>
      `${SETTLEMENT_ACTION_META[action].label} · ${exit.employee.fullName}`,
    errorTitle: 'Could not update the settlement',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: offboardingKeys.exits() }),
  });
}
