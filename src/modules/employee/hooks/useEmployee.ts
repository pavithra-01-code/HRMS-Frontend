import { useQuery } from '@tanstack/react-query';

import type { ID } from '@/types/common/common.types';

import { employeeQueries } from '../queries/employee.queries';

export function useEmployee(id: ID) {
  return useQuery(employeeQueries.detail(id));
}
