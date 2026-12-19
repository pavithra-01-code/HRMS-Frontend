import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import type { RunAction } from '../constants/payroll.constants';
import { payrollKeys, payrollQueries } from '../queries/payroll.queries';
import { payrollService } from '../services/payroll.service';
import type { PayrollEntry, PayrollRun } from '../types/payroll.types';

export function usePayrollOverview() {
  return useQuery(payrollQueries.overview());
}

const ACTION_DONE: Record<RunAction, string> = {
  PROCESS: 'Payroll calculated · ready for review',
  APPROVE: 'Payroll approved for payment',
  DISBURSE: 'Payments released · payslips published',
};

export function useRunAction() {
  const queryClient = useQueryClient();
  return useApiMutation<PayrollRun, RunAction>({
    mutationFn: (action) => payrollService.action({ action }),
    successMessage: (_, action) => ACTION_DONE[action],
    errorTitle: 'Could not update the payroll run',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: payrollKeys.all }),
  });
}

export function useHoldSalary() {
  const queryClient = useQueryClient();
  return useApiMutation<PayrollEntry, { entry: PayrollEntry; hold: boolean; reason?: string }>({
    mutationFn: ({ entry, hold, reason }) =>
      payrollService.hold(entry.employee.id, { hold, reason }),
    successMessage: (entry) =>
      entry.held
        ? `${entry.employee.fullName}'s salary is on hold`
        : `${entry.employee.fullName}'s salary is released`,
    errorTitle: 'Could not change the hold',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: payrollKeys.all }),
  });
}
