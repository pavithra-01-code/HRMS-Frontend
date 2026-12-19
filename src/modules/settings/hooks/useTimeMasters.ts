import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { settingsKeys, settingsQueries } from '../queries/settings.queries';
import { settingsService } from '../services/settings.service';
import type {
  AttendanceRules,
  AttendanceRulesPayload,
  LeaveType,
  LeaveTypePayload,
  Shift,
  ShiftPayload,
  WeeklyOffPayload,
  WeeklyOffSettings,
} from '../types/time.types';

export function useTimeMasters() {
  return useQuery(settingsQueries.time());
}

function useInvalidateTime() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: settingsKeys.time() });
}

export function useSaveLeaveType() {
  const invalidate = useInvalidateTime();
  return useApiMutation<LeaveType, LeaveTypePayload & { leaveTypeId?: string }>({
    mutationFn: ({ leaveTypeId, ...payload }) =>
      leaveTypeId
        ? settingsService.updateLeaveType(leaveTypeId, payload)
        : settingsService.createLeaveType(payload),
    successMessage: (leave, { leaveTypeId }) =>
      leaveTypeId ? `${leave.name} updated` : `${leave.name} added`,
    errorTitle: 'Could not save the leave type',
    onSuccess: invalidate,
  });
}

export function useSaveAttendanceRules() {
  const invalidate = useInvalidateTime();
  return useApiMutation<AttendanceRules, AttendanceRulesPayload>({
    mutationFn: settingsService.updateAttendance,
    successMessage: 'Attendance rules saved; they apply from tomorrow',
    errorTitle: 'Could not save the attendance rules',
    onSuccess: invalidate,
  });
}

export function useSaveShift() {
  const invalidate = useInvalidateTime();
  return useApiMutation<Shift, ShiftPayload & { shiftId?: string }>({
    mutationFn: ({ shiftId, ...payload }) =>
      shiftId
        ? settingsService.updateShift(shiftId, payload)
        : settingsService.createShift(payload),
    successMessage: (shift, { shiftId }) =>
      shiftId ? `${shift.name} shift updated` : `${shift.name} shift added`,
    errorTitle: 'Could not save the shift',
    onSuccess: invalidate,
  });
}

export function useSaveWeeklyOff() {
  const invalidate = useInvalidateTime();
  return useApiMutation<WeeklyOffSettings, WeeklyOffPayload>({
    mutationFn: settingsService.updateWeeklyOff,
    successMessage: 'Weekly-off and holiday policies saved',
    errorTitle: 'Could not save the policies',
    onSuccess: invalidate,
  });
}
