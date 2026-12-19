import { useParams } from 'react-router';

import type { ID } from '@/types/common/common.types';

/** The `:employeeId` route param; the route definition guarantees it is present. */
export function useEmployeeIdParam(): ID {
  const { employeeId } = useParams<'employeeId'>();
  if (!employeeId) throw new Error('useEmployeeIdParam must be used under an :employeeId route');
  return employeeId;
}
