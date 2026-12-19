import { useQuery } from '@tanstack/react-query';

import type { Option } from '@/types/common/common.types';

import { employeeQueries } from '../queries/employee.queries';

export function useDepartmentOptions() {
  return useQuery({
    ...employeeQueries.departments(),
    select: (departments): Option[] =>
      departments.map((department) => ({ value: department.id, label: department.name })),
  });
}
