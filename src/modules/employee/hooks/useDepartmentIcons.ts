import { useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';

import type { DepartmentIcon } from '@/components/common/departmentIcons';
import type { ID } from '@/types/common/common.types';

import { employeeQueries } from '../queries/employee.queries';
import type { Department } from '../types/employee.types';

const iconsById = (departments: Department[]) =>
  new Map(departments.map((department) => [department.id, department.icon]));

/** Looks up each department's configured icon from the cached department list. */
export function useDepartmentIcons() {
  const { data } = useQuery({ ...employeeQueries.departments(), select: iconsById });
  return useCallback(
    (departmentId: ID): DepartmentIcon | undefined => data?.get(departmentId),
    [data],
  );
}
