import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { accessControlKeys, accessControlQueries } from '../queries/accessControl.queries';
import { fieldSecurityService } from '../services/accessControl.service';
import type { FieldSecurityOverview, SaveFieldRulesPayload } from '../types/fieldSecurity.types';

export function useFieldSecurity() {
  return useQuery(accessControlQueries.fieldSecurity());
}

export function useSaveFieldRules() {
  const queryClient = useQueryClient();
  return useApiMutation<FieldSecurityOverview, SaveFieldRulesPayload>({
    mutationFn: fieldSecurityService.save,
    successMessage: (_overview, { rules }) =>
      `Field access saved for ${rules.length} ${rules.length === 1 ? 'field' : 'fields'} and recorded in the audit trail`,
    errorTitle: 'Could not save field access',
    onSuccess: (overview) => queryClient.setQueryData(accessControlKeys.fieldSecurity(), overview),
  });
}
