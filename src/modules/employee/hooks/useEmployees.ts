import { useQuery } from '@tanstack/react-query';

import { employeeQueries } from '../queries/employee.queries';
import type { EmployeeListParams } from '../types/employee.types';

export function useEmployees(params: EmployeeListParams) {
  return useQuery(employeeQueries.list(params));
}
