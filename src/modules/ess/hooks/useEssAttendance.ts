import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  attendanceApi,
  attendanceKeys,
  type DailyPunchAction,
  type SubmitAttendanceRequest,
} from '@/services/hrms/attendance';
import { notify } from '@/services/notification/toast.service';

import { isoDate, monthStart } from '../utils/dates';

export function useEssDailyBoard(anchor: Date) {
  const monthKey = isoDate(monthStart(anchor));
  return useQuery({
    queryKey: attendanceKeys.daily(monthKey),
    queryFn: () => attendanceApi.daily(monthKey),
    refetchOnWindowFocus: true,
    staleTime: 20_000,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data?.isCheckedIn || data?.canCheckOut) return 30_000;
      if (data?.canWebPunch || data?.webPunchMessage) return 45_000;
      return false;
    },
  });
}

export function useEssAttendanceRequests() {
  return useQuery({
    queryKey: attendanceKeys.requests,
    queryFn: attendanceApi.requests,
  });
}

export function useEssAttendanceReasons(enabled = true) {
  return useQuery({
    queryKey: attendanceKeys.reasons,
    queryFn: attendanceApi.reasons,
    enabled,
  });
}

export function useEssPunch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      action,
      payload,
    }: {
      action: 'in' | 'out';
      payload: DailyPunchAction;
    }) => (action === 'in' ? attendanceApi.checkIn(payload) : attendanceApi.checkOut(payload)),
    onSuccess: async (board, variables) => {
      notify.success(variables.action === 'in' ? 'Checked in' : 'Checked out');
      queryClient.setQueriesData({ queryKey: [...attendanceKeys.all, 'daily'] }, board);
      await queryClient.invalidateQueries({ queryKey: attendanceKeys.all });
    },
    onError: (error) => notify.error(error, 'Punch failed'),
  });
}

export function useEssSubmitAttendanceRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: SubmitAttendanceRequest) => attendanceApi.submit(dto),
    onSuccess: async () => {
      notify.success('Request submitted');
      await queryClient.invalidateQueries({ queryKey: attendanceKeys.requests });
      await queryClient.invalidateQueries({ queryKey: attendanceKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not submit request'),
  });
}
