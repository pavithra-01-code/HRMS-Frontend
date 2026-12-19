import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { LOCATION_STATUS_META } from '../constants/entities.constants';
import { organizationKeys, organizationQueries } from '../queries/organization.queries';
import { organizationService } from '../services/organization.service';
import type {
  EntityPayload,
  LegalEntity,
  LocationPayload,
  WorkLocation,
} from '../types/entities.types';

export function useEntitiesOverview() {
  return useQuery(organizationQueries.entities());
}

function useInvalidateEntities() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: organizationKeys.entities() });
}

export function useUpdateEntity() {
  const invalidate = useInvalidateEntities();
  return useApiMutation<LegalEntity, EntityPayload & { entityId: string }>({
    mutationFn: ({ entityId, ...payload }) => organizationService.updateEntity(entityId, payload),
    successMessage: (entity) => `${entity.name} updated`,
    errorTitle: 'Could not update the entity',
    onSuccess: invalidate,
  });
}

export function useSaveLocation() {
  const invalidate = useInvalidateEntities();
  return useApiMutation<WorkLocation, LocationPayload & { locationId?: string }>({
    mutationFn: ({ locationId, ...payload }) =>
      locationId
        ? organizationService.updateLocation(locationId, payload)
        : organizationService.createLocation(payload),
    successMessage: (location, { locationId }) =>
      locationId ? `${location.name} updated` : `${location.name} added`,
    errorTitle: 'Could not save the location',
    onSuccess: invalidate,
  });
}

export function useToggleLocationStatus() {
  const invalidate = useInvalidateEntities();
  return useApiMutation<WorkLocation, WorkLocation>({
    mutationFn: (location) =>
      organizationService.setLocationStatus(location.id, {
        status: location.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
      }),
    successMessage: (location) =>
      `${location.name} is now ${LOCATION_STATUS_META[location.status].label.toLowerCase()}`,
    errorTitle: 'Could not change the location status',
    onSuccess: invalidate,
  });
}
