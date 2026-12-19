import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { dashboardKeys, dashboardQueries } from '../queries/dashboard.queries';
import { dashboardService } from '../services/dashboard.service';
import type {
  BirthdayWishPayload,
  LeaveDecisionPayload,
  MyAttendance,
  MyDay,
} from '../types/dashboard.types';

export function useOrganisationOverview() {
  return useQuery(dashboardQueries.organisation());
}

export function useMyDay() {
  return useQuery(dashboardQueries.myDay());
}

export function usePunch() {
  const queryClient = useQueryClient();
  return useApiMutation({
    mutationFn: dashboardService.punch,
    successMessage: (attendance: MyAttendance) =>
      attendance.clockedInAt ? 'Clocked in' : 'Clocked out',
    onSuccess: (attendance) =>
      queryClient.setQueryData<MyDay>(dashboardKeys.myDay(), (day) =>
        day ? { ...day, attendance } : day,
      ),
  });
}

export function useLeaveDecision() {
  const queryClient = useQueryClient();
  return useApiMutation<undefined, LeaveDecisionPayload>({
    mutationFn: dashboardService.decideLeave,
    successMessage: (_, { decision }) =>
      decision === 'APPROVED' ? 'Leave approved' : 'Leave rejected',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: dashboardKeys.organisation() }),
  });
}

export function useBirthdayWish() {
  const queryClient = useQueryClient();
  return useApiMutation<undefined, BirthdayWishPayload>({
    mutationFn: dashboardService.sendBirthdayWish,
    successMessage: (_, { fullName }) => `Birthday wishes sent to ${fullName}`,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: dashboardKeys.organisation() }),
  });
}
