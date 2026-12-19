import { useQuery } from '@tanstack/react-query';

import { employeeQueries } from '../queries/employee.queries';
import type { EmployeeStatsParams } from '../types/employee.types';

export function useEmployeeStats(params: EmployeeStatsParams = {}) {
  return useQuery(employeeQueries.stats(params));
}
