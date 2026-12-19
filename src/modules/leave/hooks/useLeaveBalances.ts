import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { leaveKeys, leaveQueries } from '../queries/leave.queries';
import { leaveService } from '../services/leave.service';
import type { AccrualRun, AdjustBalancePayload, EmployeeBalances } from '../types/leave.types';
import { formatDays } from '../utils/leaveBalances';

export function useLeaveBalances() {
  return useQuery(leaveQueries.balances());
}

export function useAdjustBalance() {
  const queryClient = useQueryClient();
  return useApiMutation<EmployeeBalances, { employeeId: string } & AdjustBalancePayload>({
    mutationFn: ({ employeeId, ...payload }) => leaveService.adjust(employeeId, payload),
    successMessage: (result, { kind, days }) =>
      `${formatDays(days)} ${kind === 'CREDIT' ? 'credited to' : 'debited from'} ${result.employee.fullName}`,
    errorTitle: 'Could not adjust the balance',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: leaveKeys.balances() }),
  });
}

export function useRunAccrual() {
  const queryClient = useQueryClient();
  return useApiMutation<AccrualRun, string>({
    mutationFn: (period) => leaveService.runAccrual({ period }),
    successMessage: (run) =>
      `${formatDays(run.daysCredited)} credited to ${run.employees} employees`,
    errorTitle: 'Could not run the accrual',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: leaveKeys.balances() }),
  });
}
