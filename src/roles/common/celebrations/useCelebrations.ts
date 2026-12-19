import { useQuery, useQueryClient } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';
import { useApiMutation } from '@/hooks/api/useApiMutation';
import { dashboardApi, dashboardKeys } from '@/services/hrms/dashboard';

import type { CelebrationItem, SendCelebrationWishPayload } from './celebrationTypes';

const empty: { today: CelebrationItem[]; upcoming: CelebrationItem[] } = { today: [], upcoming: [] };

export function useCelebrations(organizationId?: string) {
  return useQuery({
    queryKey: dashboardKeys.celebrations(organizationId),
    queryFn: () => dashboardApi.celebrations(organizationId, 90),
    staleTime: APP_CONFIG.query.staleTime.dashboard,
    select: (data) => ({
      today: data.today ?? [],
      upcoming: data.upcoming ?? [],
      todayCount: data.todayCount ?? data.today?.length ?? 0,
      upcomingCount: data.upcomingCount ?? data.upcoming?.length ?? 0,
      items: [...(data.today ?? []), ...(data.upcoming ?? [])],
    }),
    placeholderData: {
      today: empty.today,
      upcoming: empty.upcoming,
      todayCount: 0,
      upcomingCount: 0,
    },
  });
}

export function useCelebrationNoticeCount() {
  const query = useCelebrations();
  return query.data?.todayCount ?? 0;
}

export function useSendCelebrationWish(organizationId?: string) {
  const queryClient = useQueryClient();
  return useApiMutation<{ eventId: string; employeeId: string; wished: boolean }, SendCelebrationWishPayload>({
    mutationFn: dashboardApi.sendCelebrationWish,
    successMessage: (_, variables) =>
      variables.kind === 'WorkAnniversary'
        ? 'Work anniversary wishes sent'
        : 'Birthday wishes sent',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: dashboardKeys.celebrations(organizationId) }),
  });
}
