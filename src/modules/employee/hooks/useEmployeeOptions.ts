import { useQuery } from '@tanstack/react-query';

import type { Option } from '@/types/common/common.types';

import { employeeQueries } from '../queries/employee.queries';

const PICKER_PARAMS = { page: 1, pageSize: 500, sortBy: 'fullName' } as const;

/** Every employee the user can see, as select options ("Name · CODE"). */
export function useEmployeeOptions() {
  return useQuery({
    ...employeeQueries.list(PICKER_PARAMS),
    select: (page): Option[] =>
      page.items.map((employee) => ({
        value: employee.id,
        label: `${employee.fullName} · ${employee.code}`,
      })),
  });
}
