import { useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';
import type { ID } from '@/types/common/common.types';

import type { EmployeeFormValues } from '../schemas/employee.schema';
import { employeeService } from '../services/employee.service';
import type { Employee } from '../types/employee.types';

import { employeeKeys } from './employee.queries';

export function useCreateEmployee() {
  const queryClient = useQueryClient();
  return useApiMutation<Employee, EmployeeFormValues>({
    mutationFn: employeeService.create,
    successMessage: (employee) => `${employee.fullName} was added`,
    errorTitle: 'Could not add employee',
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['employees'] });
      void queryClient.invalidateQueries({ queryKey: ['employees', 'org-chart'] });
      return queryClient.invalidateQueries({ queryKey: employeeKeys.all });
    },
  });
}

export function useUpdateEmployee(id: ID) {
  const queryClient = useQueryClient();
  return useApiMutation<Employee, EmployeeFormValues>({
    mutationFn: (payload) => employeeService.update(id, payload),
    successMessage: 'Employee updated',
    errorTitle: 'Could not update employee',
    onSuccess: (employee) => {
      queryClient.setQueryData(employeeKeys.detail(id), employee);
      void queryClient.invalidateQueries({ queryKey: ['employees'] });
      void queryClient.invalidateQueries({ queryKey: ['employees', 'org-chart'] });
      return queryClient.invalidateQueries({ queryKey: employeeKeys.lists() });
    },
  });
}

export function useDeleteEmployee() {
  const queryClient = useQueryClient();
  return useApiMutation({
    mutationFn: (employee: Employee) => employeeService.remove(employee.id),
    successMessage: (_, employee) => `${employee.fullName} was deleted`,
    errorTitle: 'Could not delete employee',
    onSuccess: (_, employee) => {
      queryClient.removeQueries({ queryKey: employeeKeys.detail(employee.id) });
      void queryClient.invalidateQueries({ queryKey: ['employees'] });
      void queryClient.invalidateQueries({ queryKey: ['employees', 'org-chart'] });
      return queryClient.invalidateQueries({ queryKey: employeeKeys.all });
    },
  });
}
