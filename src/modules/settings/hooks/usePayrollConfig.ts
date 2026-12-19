import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { settingsKeys, settingsQueries } from '../queries/settings.queries';
import { settingsService } from '../services/settings.service';
import type {
  PaySchedule,
  PayrollConfigMeta,
  SalaryComponent,
  SalaryComponentPayload,
  SalaryStructure,
  SalaryStructurePayload,
  StatutoryPayload,
  StatutorySettings,
} from '../types/payroll.types';

export function usePayrollConfig() {
  return useQuery(settingsQueries.payroll());
}

function useInvalidatePayroll() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: settingsKeys.payroll() });
}

export function useSaveComponent() {
  const invalidate = useInvalidatePayroll();
  return useApiMutation<SalaryComponent, SalaryComponentPayload & { componentId?: string }>({
    mutationFn: ({ componentId, ...payload }) =>
      componentId
        ? settingsService.updateComponent(componentId, payload)
        : settingsService.createComponent(payload),
    successMessage: (component, { componentId }) =>
      componentId ? `${component.name} updated` : `${component.name} added`,
    errorTitle: 'Could not save the salary component',
    onSuccess: invalidate,
  });
}

export function useSaveStructure() {
  const invalidate = useInvalidatePayroll();
  return useApiMutation<SalaryStructure, SalaryStructurePayload & { structureId?: string }>({
    mutationFn: ({ structureId, ...payload }) =>
      structureId
        ? settingsService.updateStructure(structureId, payload)
        : settingsService.createStructure(payload),
    successMessage: (structure, { structureId }) =>
      structureId ? `${structure.name} updated` : `${structure.name} created`,
    errorTitle: 'Could not save the salary structure',
    onSuccess: invalidate,
  });
}

export function useSaveStatutory() {
  const invalidate = useInvalidatePayroll();
  return useApiMutation<StatutorySettings & PayrollConfigMeta, StatutoryPayload>({
    mutationFn: settingsService.updateStatutory,
    successMessage: 'Statutory settings saved; they apply from the next payroll run',
    errorTitle: 'Could not save the statutory settings',
    onSuccess: invalidate,
  });
}

export function useSaveSchedule() {
  const invalidate = useInvalidatePayroll();
  return useApiMutation<PaySchedule & PayrollConfigMeta, PaySchedule>({
    mutationFn: settingsService.updateSchedule,
    successMessage: 'Pay schedule saved',
    errorTitle: 'Could not save the pay schedule',
    onSuccess: invalidate,
  });
}
