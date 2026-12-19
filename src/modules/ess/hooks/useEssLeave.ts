import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { leaveApi, leaveKeys, type SaveLeaveRequest } from '@/services/hrms/leave';
import { notify } from '@/services/notification/toast.service';

export function useEssLeaveSummary(year: number) {
  return useQuery({
    queryKey: leaveKeys.summary(year),
    queryFn: () => leaveApi.summary(year),
  });
}

export function useEssLeaveRequests(year: number) {
  return useQuery({
    queryKey: leaveKeys.requests(year),
    queryFn: () => leaveApi.requests(year),
  });
}

export function useEssLeaveLookups() {
  return useQuery({
    queryKey: leaveKeys.lookups,
    queryFn: leaveApi.lookups,
  });
}

export function useEssSaveLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: SaveLeaveRequest) => leaveApi.save(dto),
    onSuccess: async () => {
      notify.success('Leave request submitted');
      await queryClient.invalidateQueries({ queryKey: leaveKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not submit leave'),
  });
}

export function useEssCancelLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => leaveApi.cancel(id),
    onSuccess: async () => {
      notify.success('Leave request cancelled');
      await queryClient.invalidateQueries({ queryKey: leaveKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not cancel leave'),
  });
}
