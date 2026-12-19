import { useAuth } from '@/hooks/auth/useAuth';

import { useEmployees } from './useEmployees';

/** Employee directory row linked to the signed-in user's work email, when present. */
export function useLinkedEmployee() {
  const { user } = useAuth();
  const email = user?.email?.trim();
  const query = useEmployees({
    page: 1,
    pageSize: 25,
    search: email || undefined,
  });

  const employee =
    email && query.data
      ? query.data.items.find(
          (item) => item.workEmail.toLowerCase() === email.toLowerCase(),
        )
      : undefined;

  return { query, employee };
}
