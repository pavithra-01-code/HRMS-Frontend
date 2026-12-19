import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { organizationKeys, organizationQueries } from '../queries/organization.queries';
import { organizationService } from '../services/organization.service';
import type { Position, PositionPayload } from '../types/organization.types';

export function useOrgChart() {
  return useQuery(organizationQueries.chart());
}

export function usePositions() {
  return useQuery(organizationQueries.positions());
}

export function useCreatePosition() {
  const queryClient = useQueryClient();
  return useApiMutation<Position, PositionPayload>({
    mutationFn: organizationService.createPosition,
    successMessage: (position) => `${position.title} position created`,
    errorTitle: 'Could not create the position',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: organizationKeys.positions() }),
  });
}
