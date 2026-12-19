import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { communicationsKeys, communicationsQueries } from '../queries/communications.queries';
import { communicationsService } from '../services/communications.service';
import type {
  Announcement,
  NewAnnouncementPayload,
  Policy,
  PolicyRemindResult,
  PublishVersionPayload,
} from '../types/communications.types';

export function useCommunicationsOverview() {
  return useQuery(communicationsQueries.overview());
}

function useInvalidateCommunications() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: communicationsKeys.all });
}

export function usePublishAnnouncement() {
  const invalidate = useInvalidateCommunications();
  return useApiMutation<Announcement, NewAnnouncementPayload>({
    mutationFn: communicationsService.publish,
    successMessage: (announcement) =>
      announcement.status === 'SCHEDULED'
        ? `${announcement.title} is scheduled`
        : `${announcement.title} sent to ${announcement.audienceSize} people`,
    errorTitle: 'Could not publish the announcement',
    onSuccess: invalidate,
  });
}

export function useTogglePin() {
  const invalidate = useInvalidateCommunications();
  return useApiMutation<Announcement, Announcement>({
    mutationFn: (announcement) =>
      communicationsService.pin(announcement.id, { pinned: !announcement.pinned }),
    successMessage: (announcement) =>
      announcement.pinned ? `Pinned ${announcement.title}` : `Unpinned ${announcement.title}`,
    errorTitle: 'Could not update the announcement',
    onSuccess: invalidate,
  });
}

export function usePublishPolicyVersion() {
  const invalidate = useInvalidateCommunications();
  return useApiMutation<Policy, PublishVersionPayload & { policy: Policy }>({
    mutationFn: ({ policy, ...payload }) =>
      communicationsService.publishVersion(policy.id, payload),
    successMessage: (policy) => `${policy.title} v${policy.version} published`,
    errorTitle: 'Could not publish the new version',
    onSuccess: invalidate,
  });
}

export function useRemindPolicy() {
  return useApiMutation<PolicyRemindResult, Policy>({
    mutationFn: (policy) => communicationsService.remind(policy.id),
    successMessage: ({ reminded }, policy) =>
      `Reminder sent to ${reminded} ${reminded === 1 ? 'person' : 'people'} to acknowledge ${policy.title}`,
    errorTitle: 'Could not send the reminder',
  });
}
